import { useState } from 'react';
import api, { parseError } from '@/shared/services/api';
import { useApi } from '@/shared/hooks/useApi';
import ResourceManager, { cleanPayload } from '@/shared/components/admin/ResourceManager';
import { Alert } from '@/shared/components/ui/Alert';
import { Badge } from '@/shared/components/ui/Badge';
import { VerificationBadge } from '@/shared/components/ui/VerificationBadge';
import { FARE_TYPES, PASSENGER_CATEGORIES, formatDate } from '@/shared/utils/format';

function FareResearch({ form, vehicleType }) {
  const [source, setSource] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { values, setValues } = form;
  const lookup = async () => {
    setBusy(true);
    setError('');
    setSource(null);
    try {
      const response = await api.get('/admin/research/completeness');
      const key = vehicleType === 'tricycle' ? 'naic-ordinance-19-2025' : 'ltfrb-current-matrices';
      const { sources, routes } = response.data.data;
      setSource({ document: sources.find((entry) => entry.source_key === key),
        route: routes.find((entry) => String(entry.id) === String(values.route_id)) });
    } catch (failure) {
      setError(parseError(failure).message);
    } finally {
      setBusy(false);
    }
  };
  if (!values.route_id) return null;
  return <section className="mt-5 space-y-3 rounded-xl border p-3 text-sm">
    <button type="button" className="btn-secondary" disabled={busy} onClick={lookup}>{busy ? 'Checking fare evidence…' : 'Research & Autofill'}</button>
    {error && <Alert tone="danger">{error}</Alert>}
    {source && <>
      {source.document && <p><a className="link" href={source.document.document_url} target="_blank" rel="noreferrer">{source.document.document_title}</a></p>}
      {source.route?.fare != null ? <p>Existing fare evidence: ₱{source.route.fare}. Review its source and applicable fare rule before making a new fare entry.</p> : <>
        <p>Route-specific fare amount and effective date need verification.</p>
        {values.verification_status !== 'verified' && <button type="button" className="btn-secondary"
          onClick={() => setValues((previous) => ({ ...previous, fare_type:'requires_confirmation', amount_min:'', amount_max:'',
            source:previous.source || source.document?.document_url || '', effective_date:'', verified_at:'', verification_status:'unverified', is_current:false }))}>
          Apply requires confirmation
        </button>}
      </>}
    </>}
  </section>;
}

export default function AdminFares() {
  const opts = useApi('/admin/options');
  const routes = (opts.data?.routes || []).map((r) => ({ value: r.id, label: `${r.code} — ${r.name}`, vehicleType: r.vehicle_type }));
  return (
    <ResourceManager
      title="Fares" subtitle="Fare amounts and ranges with effective dates, sources and verification. History is preserved."
      endpoint="/admin/fares" entityName="fare" createLabel="Add fare" searchPlaceholder="Search route code or name"
      notice={<Alert tone="info" className="mb-4">Adding a new <strong>current</strong> fare automatically moves the previous current fare for the same route and passenger category into history. Use <em>Edit</em> only to correct mistakes.</Alert>}
      renderFormDetails={(form) => <FareResearch key={form.values.route_id} form={form} vehicleType={routes.find((route) => String(route.value) === String(form.values.route_id))?.vehicleType} />}
      filters={[
        { name: 'route_id', label: 'Route', options: routes },
        { name: 'current', label: 'State', options: [{ value: 'true', label: 'Current' }, { value: 'false', label: 'Historical' }] },
        { name: 'verification', label: 'Verification', options: ['verified', 'unverified', 'demo'].map((s) => ({ value: s, label: s })) },
      ]}
      columns={[
        { key: 'route', label: 'Route', render: (f) => <div><p className="font-semibold">{f.route_code}</p><p className="text-xs text-muted">{f.route_name}</p></div> },
        { key: 'passenger_category', label: 'Passenger', render: (f) => `${PASSENGER_CATEGORIES[f.passenger_category]}${f.service_type === 'shared' ? ' · Shared' : f.service_type === 'special' ? ' · Special/private' : ''}` },
        { key: 'fare', label: 'Fare', render: (f) => <div><p className="font-bold text-maroon">{f.label}</p><p className="text-xs text-muted">{FARE_TYPES[f.fare_type]}</p></div> },
        { key: 'effective_date', label: 'Effective', render: (f) => formatDate(f.effective_date) },
        { key: 'verification', label: 'Verification', render: (f) => <div className="space-y-1"><VerificationBadge status={f.verification_status} />{f.needs_reverification && f.is_current && <Badge tone="warning">Re-verify</Badge>}<p className="text-xs text-muted">{formatDate(f.verified_at)}</p></div> },
        { key: 'is_current', label: 'State', render: (f) => <Badge tone={f.is_current ? 'success' : 'neutral'}>{f.is_current ? 'Current' : f.verification_status === 'unverified' ? 'Needs verification' : 'Historical'}</Badge> },
        { key: 'source', label: 'Source', render: (f) => <span className="text-xs">{f.source || '—'}</span> },
      ]}
      fields={(v) => [
        { name: 'route_id', label: 'Route', type: 'select', required: true, disabled: Boolean(v.id), options: routes, span: 2 },
        { name: 'passenger_category', label: 'Passenger category', type: 'select', placeholder: false, options: Object.entries(PASSENGER_CATEGORIES).map(([value, label]) => ({ value, label })) },
        { name: 'service_type', label: 'Tricycle service', type: 'select', placeholder: false, options: [{ value: 'standard', label: 'Unspecified' }, { value: 'shared', label: 'Shared' }, { value: 'special', label: 'Special/private' }], hidden: (x) => routes.find((route) => String(route.value) === String(x.route_id))?.vehicleType !== 'tricycle' },
        { name: 'fare_type', label: 'Fare type', type: 'select', required: true, options: Object.entries(FARE_TYPES).map(([value, label]) => ({ value, label })) },
        { name: 'amount_min', label: v.fare_type === 'range' ? 'Minimum amount (₱)' : 'Amount (₱)', type: 'number', step: '0.01', min: 0, hidden: (x) => x.fare_type === 'requires_confirmation' || !x.fare_type },
        { name: 'amount_max', label: 'Maximum amount (₱)', type: 'number', step: '0.01', min: 0, hidden: (x) => x.fare_type !== 'range' },
        { name: 'effective_date', label: 'Effective date', type: 'date' },
        { name: 'source', label: 'Source', maxLength: 255, hint: 'e.g. LTFRB fare matrix, terminal posting, interview' },
        { name: 'verification_status', label: 'Verification', type: 'select', placeholder: false, options: [{ value: 'unverified', label: 'Unverified' }, { value: 'verified', label: 'Verified' }, { value: 'demo', label: 'Demo' }] },
        { name: 'verified_at', label: 'Verification date', type: 'date' },
        { name: 'is_current', label: 'Publish as the current fare', type: 'checkbox', hidden: (x) => x.verification_status === 'unverified' || x.fare_type === 'requires_confirmation' },
        { name: 'notes', label: 'Notes', maxLength: 255, span: 2 },
      ]}
      emptyForm={{ route_id: '', service_type: 'standard', passenger_category: 'regular', fare_type: '', amount_min: '', amount_max: '', effective_date: '', source: '', verification_status: 'unverified', verified_at: '', is_current: false, notes: '' }}
      toForm={(f) => ({ id: f.id, route_id: f.route_id, service_type: f.service_type || 'standard', passenger_category: f.passenger_category, fare_type: f.fare_type, amount_min: f.amount_min ?? '', amount_max: f.amount_max ?? '',
        effective_date: f.effective_date || '', source: f.source || '', verification_status: f.verification_status, verified_at: f.verified_at || '', is_current: f.is_current, notes: f.notes || '' })}
      toPayload={({ id, ...v }) => cleanPayload({ ...v,
        service_type: routes.find((route) => String(route.value) === String(v.route_id))?.vehicleType === 'tricycle' ? v.service_type : 'standard',
        is_current: v.verification_status !== 'unverified' && v.fare_type !== 'requires_confirmation' && v.is_current,
      }, ['route_id', 'amount_min', 'amount_max'])}
    />
  );
}
