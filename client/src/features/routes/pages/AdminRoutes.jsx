import ResearchAutofill from '@/features/terminals/components/ResearchAutofill';
import RoutePathEditor from '../components/RoutePathEditor';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import api, { parseError } from '@/shared/services/api';
import { useApi } from '@/shared/hooks/useApi';
import { useForm } from '@/shared/hooks/useForm';
import { useToast } from '@/shared/context/ToastContext';
import ResourceManager, { FormFields } from '@/shared/components/admin/ResourceManager';
import { StatusChanger } from '@/shared/components/admin/StatusChanger';
import { Alert } from '@/shared/components/ui/Alert';
import { Loading } from '@/shared/components/ui/Loading';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { Modal } from '@/shared/components/ui/Modal';
import { Spinner } from '@/shared/components/ui/Spinner';
import { StatusBadge } from '@/shared/components/ui/StatusBadge';
import { VehicleTypeChip } from '@/shared/components/ui/VehicleTypeChip';
import { VerificationBadge } from '@/shared/components/ui/VerificationBadge';
import { formatDate } from '@/shared/utils/format';

const blankStop = () => ({ name: '', terminal_id: '', latitude: '', longitude: '', is_boarding: true, is_dropoff: true });

function RouteEditor({ routeId, options, onClose, onSaved }) {
  const toast = useToast();
  const existing = useApi(routeId ? `/admin/routes/${routeId}` : null, undefined, { skip: !routeId });
  if (routeId && existing.loading) return <Modal open onClose={onClose} title="Edit route"><Loading rows={3} /></Modal>;
  if (routeId && existing.error) return <Modal open onClose={onClose} title="Edit route"><ErrorState error={existing.error} onRetry={existing.reload}/></Modal>;
  const r = existing.data;
  const initial = r ? {
    code: r.code, name: r.name, origin: r.origin, destination: r.destination, vehicle_type_id: r.vehicle_type_id, distance_km: r.distance_km ?? '',
    operator_id: r.operator_id ?? '', operating_hours: r.operating_hours || '', source_reference: r.source_reference || '', destination_scope: r.destination_scope || 'needs_review',
    description: r.description || '', requires_transfer: r.requires_transfer, transfer_notes: r.transfer_notes || '', status: r.status,
    verification_status: r.verification_status, verified_at: r.verified_at || '',
    stops: (r.stops.length >= 2 ? r.stops : [{ name:r.origin }, { name:r.destination }]).map((s) => ({ name: s.name, terminal_id: s.terminal_id || '', latitude: s.latitude ?? '', longitude: s.longitude ?? '', is_boarding: s.is_boarding ?? true, is_dropoff: s.is_dropoff ?? true, notes: s.notes || '' })),
    terminals: r.terminals.map((t) => ({ terminal_id: t.id, role: t.role })),
    alternative_route_ids: r.alternative_route_ids, path:r.path || {segments:[],evidence_reference:''},
  } : {
    code: '', name: '', origin: '', destination: '', vehicle_type_id: '', distance_km: '', description: '', requires_transfer: false, transfer_notes: '',
    operator_id: '', operating_hours: '', source_reference: '', destination_scope: 'needs_review',
    path:{segments:[],evidence_reference:''}, status: 'inactive', verification_status: 'unverified', verified_at: '', stops: [blankStop(), blankStop()], terminals: [], alternative_route_ids: [],
  };
  return <RouteForm initial={initial} routeId={routeId} options={options} onClose={onClose} onSaved={onSaved} toast={toast} />;
}

function RouteForm({ initial, routeId, options, onClose, onSaved, toast }) {
  const form = useForm(initial);
  const { values, setValues } = form;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const terminalOpts = options.terminals.map((t) => ({ value: t.id, label: t.name }));

  const needsReview = (route) => ({
    ...route, verification_status: 'unverified', verified_at: '',
    status: route.status === 'active' ? 'inactive' : route.status,
    path: { ...route.path, approved: false, distance_km: null,
      segments: route.path.segments.map((segment) => ({ ...segment, road_reviewed: false })) },
  });
  const setStop = (i, k, v) => setValues((x) => needsReview({ ...x, stops: x.stops.map((s, j) => (j === i ? { ...s, [k]: v } : s)) }));
  const changeEndpoint = (key, label) => {
    const terminal = options.terminals.find((item) => item.name === label);
    setValues((previous) => {
      const stops = [...previous.stops];
      const index = key === 'origin' ? 0 : stops.length - 1;
      stops[index] = { ...stops[index], name: label, terminal_id: terminal?.id ?? '',
        latitude: terminal?.latitude ?? '', longitude: terminal?.longitude ?? '' };
      const next = { ...previous, [key]: label, stops, path: { ...previous.path, segments: [] } };
      const previousDefault = previous.origin + ' → ' + previous.destination;
      if (!previous.name || previous.name === previousDefault) {
        next.name = next.origin && next.destination ? next.origin + ' → ' + next.destination : '';
      }
      return needsReview(next);
    });
  };
  const moveStop = (i, d) => setValues((x) => {
    const stops = [...x.stops]; const j = i + d; if (j < 1 || j >= stops.length - 1) return x;
    [stops[i], stops[j]] = [stops[j], stops[i]]; return needsReview({ ...x, stops });
  });
  const pickTerminalForStop = (i, id) => {
    const t = options.terminals.find((x) => String(x.id) === String(id));
    setValues((x) => needsReview({ ...x, stops: x.stops.map((s, j) => (j === i ? { ...s, terminal_id: id, name: t?.name || s.name, latitude:t?.latitude ?? '', longitude:t?.longitude ?? '' } : s)) }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(null);
    const num = (v) => (v === '' || v == null ? null : Number(v));
    // Derive route_terminals from stops linked to terminals (first = origin, last = destination).
    const stops = values.stops.filter((s) => s.name.trim());
    if (stops.length < 2 || (!routeId && !stops[0].terminal_id)) {
      setError('Choose a Naic origin terminal and provide a destination.'); setBusy(false); return;
    }
    const linked = stops.map((s, i) => ({ ...s, i })).filter((s) => s.terminal_id);
    const terminals = linked.map((s) => ({
      terminal_id: Number(s.terminal_id),
      role: s.i === 0 ? 'origin' : s.i === stops.length - 1 ? 'destination' : 'intermediate',
    }));
    const payload = {
      ...values, origin: stops[0].name.trim(), destination: stops.at(-1).name.trim(),
      vehicle_type_id: num(values.vehicle_type_id), operator_id: num(values.operator_id),
      operating_hours: values.operating_hours.trim() || null, source_reference: values.source_reference.trim() || null, distance_km: num(values.distance_km), verified_at: values.verified_at || null,
      description: values.description || null, transfer_notes: values.transfer_notes || null,
      stops: stops.map((s) => ({ ...s, name: s.name.trim(), terminal_id: num(s.terminal_id), latitude: num(s.latitude), longitude: num(s.longitude) })),
      terminals,
      alternative_route_ids: values.alternative_route_ids.map(Number),
    };
    try {
      if (routeId) await api.put(`/admin/routes/${routeId}`, payload); else await api.post('/admin/routes', payload);
      toast.success('Route saved.'); onSaved();
    } catch (err) { const p = parseError(err); form.setErrors(p.fieldErrors || {}); setError(p.message); } finally { setBusy(false); }
  };

  return (
    <Modal open onClose={busy ? undefined : onClose} title={routeId ? 'Edit route' : 'Add route'} size="xl"
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" form="route-form" disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />} Save route</button></>}>
      <form id="route-form" onSubmit={submit} className="space-y-6" noValidate>
        {error && <Alert tone="danger">{error}</Alert>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="label">Search origin terminal
            <input className="input" maxLength={150} list="origin-terminals" placeholder="Type an existing Naic terminal"
              value={values.stops[0]?.name ?? values.origin} onChange={(event) => changeEndpoint('origin', event.target.value)} />
          </label>
          <label className="label">Destination terminal / documented endpoint
            <input className="input" maxLength={150} list="origin-terminals" placeholder="Terminal, landmark or endpoint"
              value={values.stops.at(-1)?.name ?? values.destination} onChange={(event) => changeEndpoint('destination', event.target.value)} />
          </label>
          <datalist id="origin-terminals">{options.terminals.map((terminal) => <option key={terminal.id} value={terminal.name} />)}</datalist>
        </div>
        <p className="text-sm text-muted">Road distance (km): {values.path?.approved ? values.path.distance_km : 'Unknown / awaiting geometry review'}. Outside-Naic route destinations are allowed; terminal inventory remains Naic-only.</p>
        <ResearchAutofill route values={{ ...values, origin: values.stops[0]?.name, destination: values.stops.at(-1)?.name }} setValues={setValues} record={routeId ? {id:routeId,verification_status:initial.verification_status}:null}/>
        <FormFields form={form} fields={[
          { name: 'code', label: 'Route code', maxLength: 30, hint: 'Leave empty for a unique application identifier; not an official LTFRB code.' },
          { name: 'vehicle_type_id', label: 'Transportation type', type: 'select', required: true, options: options.vehicleTypes.map((v) => ({ value: v.id, label: v.name })) },
          { name: 'name', label: 'Route name', required: true, span: 2, maxLength: 150 },
          { name: 'destination_scope', label: 'Destination scope', type: 'select', placeholder: false, options: [{ value:'needs_review', label:'Needs review' },{ value:'within_naic', label:'Within Naic' },{ value:'outside_naic', label:'Outside Naic' }] },
          { name: 'operator_id', label: 'Operator / TODA', type: 'select', placeholder:'Awaiting confirmation', options: options.operators.map((o) => ({ value:o.id,label:o.name })) },
          { name: 'operating_hours', label: 'Operating days and hours', maxLength: 500 },
          { name: 'source_reference', label: 'Source documents', type:'textarea', span:2, maxLength:1000 },

          { name: 'status', label: 'Status', type: 'select', placeholder: false, options: ['active', 'inactive', 'suspended', 'archived'].map((s) => ({ value: s, label: s })) },
          { name: 'verification_status', label: 'Verification', type: 'select', placeholder: false, options: [{ value: 'unverified', label: 'Unverified' }, { value: 'verified', label: 'Verified' }, { value: 'demo', label: 'Demo' }] },
          { name: 'verified_at', label: 'Verification date', type: 'date' },
          { name: 'requires_transfer', label: 'This route requires a transfer', type: 'checkbox' },
          { name: 'transfer_notes', label: 'Transfer notes', maxLength: 255, hidden: (v) => !v.requires_transfer },
          { name: 'description', label: 'Description', type: 'textarea', span: 2, maxLength: 3000 },
        ]} />

        <fieldset>
          <legend className="text-base font-bold">Ordered stops</legend>
          <p className="mb-3 text-xs text-muted">List stops in travel order. Link a stop to a terminal when it is one; terminals linked here become the route&apos;s associated terminals. Coordinates are optional and should only be entered when verified.</p>
          <div className="space-y-2">
            {values.stops.map((s, i) => (
              <div key={i} className="grid items-end gap-2 rounded-xl border border-black/10 bg-warm p-3 md:grid-cols-[28px_1.4fr_1.2fr_0.8fr_0.8fr_auto]">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-maroon text-xs font-bold text-white">{i + 1}</span>
                <div><label className="label text-xs" htmlFor={`stop-name-${i}`}>Stop name</label><input id={`stop-name-${i}`} className="input py-2" value={s.name} onChange={(e) => setStop(i, 'name', e.target.value)} maxLength={150} /></div>
                <div><label className="label text-xs" htmlFor={`stop-term-${i}`}>Terminal (optional)</label>
                  <select id={`stop-term-${i}`} className="input py-2" value={s.terminal_id} onChange={(e) => pickTerminalForStop(i, e.target.value)}>
                    <option value="">— none —</option>{terminalOpts.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select></div>
                <div><label className="label text-xs" htmlFor={`stop-lat-${i}`}>Lat</label><input id={`stop-lat-${i}`} type="number" step="any" className="input py-2" value={s.latitude} onChange={(e) => setStop(i, 'latitude', e.target.value)} /></div>
                <div><label className="label text-xs" htmlFor={`stop-lng-${i}`}>Lng</label><input id={`stop-lng-${i}`} type="number" step="any" className="input py-2" value={s.longitude} onChange={(e) => setStop(i, 'longitude', e.target.value)} /></div>
                <div className="flex gap-1">
                  <button type="button" className="btn-ghost btn-sm" onClick={() => moveStop(i, -1)} aria-label="Move stop up" disabled={i <= 1 || i === values.stops.length - 1}><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => moveStop(i, 1)} aria-label="Move stop down" disabled={i === 0 || i >= values.stops.length - 2}><ArrowDown className="h-4 w-4" /></button>
                  <button type="button" className="btn-ghost btn-sm text-accent" disabled={i === 0 || i === values.stops.length - 1} onClick={() => setValues((x) => needsReview({ ...x, stops: x.stops.filter((_, j) => j !== i) }))} aria-label="Remove stop"><Trash2 className="h-4 w-4" /></button>
                </div>
                <div className="flex gap-4 text-xs md:col-span-6 md:pl-9">
                  <label className="flex items-center gap-1.5"><input type="checkbox" className="rounded text-brand" checked={s.is_boarding} onChange={(e) => setStop(i, 'is_boarding', e.target.checked)} /> Boarding point</label>
                  <label className="flex items-center gap-1.5"><input type="checkbox" className="rounded text-brand" checked={s.is_dropoff} onChange={(e) => setStop(i, 'is_dropoff', e.target.checked)} /> Drop-off point</label>
                </div>
                <label className="text-xs text-muted md:col-span-6 md:pl-9">
                  Stop evidence / notes
                  <input className="input mt-1 py-2" aria-label={`Evidence for stop ${i + 1}`} value={s.notes || ''} maxLength={255}
                    onChange={(event) => setStop(i, 'notes', event.target.value)} />
                </label>
              </div>
            ))}
          </div>
          <button type="button" className="btn-secondary btn-sm mt-3" onClick={() => setValues((x) => needsReview({ ...x, stops: [...x.stops.slice(0,-1), blankStop(), x.stops.at(-1)] }))}><Plus className="h-4 w-4" /> Add stop</button>
        </fieldset>

        <label className="label">Distance (km) — approved road trace<input className="input" readOnly value={values.path?.approved ? values.path.distance_km ?? '' : ''} placeholder="Unknown until geometry approval" /></label>
        <RoutePathEditor value={values.path} onChange={path=>setValues(v=>({...v,path:{...path,approved:false,distance_km:null},status:v.status === 'active' ? 'inactive' : v.status,verification_status:'unverified',verified_at:''}))} terminals={options.terminals} transport={options.vehicleTypes.find(t=>String(t.id)===String(values.vehicle_type_id))?.code||'bus'} requiresTransfer={values.requires_transfer} stops={values.stops}/>
        <fieldset>
          <legend className="text-base font-bold">Documented alternative routes</legend>
          <p className="mb-2 text-xs text-muted">Shown to commuters when this route is affected by a verified obstruction.</p>
          <div className="grid max-h-48 gap-1.5 overflow-y-auto rounded-xl border border-black/10 p-3 sm:grid-cols-2">
            {options.routes.filter((x) => x.id !== routeId).map((x) => (
              <label key={x.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="rounded text-brand" checked={values.alternative_route_ids.map(Number).includes(x.id)}
                  onChange={(e) => setValues((v) => ({ ...v, alternative_route_ids: e.target.checked ? [...v.alternative_route_ids, x.id] : v.alternative_route_ids.filter((id) => Number(id) !== x.id) }))} />
                {x.code} — {x.name}
              </label>
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}

export default function AdminRoutes() {
  const opts = useApi('/admin/options');
  const [editing, setEditing] = useState(null);
  const [version, setVersion] = useState(0);
  return (
    <>
      {opts.data?.incompleteRouteCandidates?.length>0 && <details className="card mb-4 p-4"><summary className="cursor-pointer font-semibold">Route research awaiting confirmation ({opts.data.incompleteRouteCandidates.length})</summary><ul className="mt-3 space-y-2 text-sm">{opts.data.incompleteRouteCandidates.map(c=><li key={c.research_key}><strong>{c.origin_name}</strong>: {c.destination_name || 'Destination unknown'}. {c.evidence_reference}</li>)}</ul></details>}
      <ResourceManager key={version}
        title="Routes" subtitle="Documented routes with ordered stops, terminals, alternatives and verification."
        endpoint="/admin/routes" entityName="route" canCreate={false} canEdit={false} searchPlaceholder="Search code, name, origin, destination"
        notice={<div className="mb-4 flex justify-end"><button className="btn-primary" onClick={() => setEditing('new')} disabled={!opts.data}><Plus className="h-4 w-4" /> Add route</button></div>}
        filters={[
          { name: 'type', label: 'Type', options: [{ value: 'tricycle', label: 'Tricycle' }, { value: 'jeepney', label: 'Jeepney' }, { value: 'bus', label: 'Bus' }] },
          { name: 'status', label: 'Status', options: ['active', 'inactive', 'suspended', 'archived'].map((s) => ({ value: s, label: s })) },
        ]}
        columns={[
          { key: 'code', label: 'Route', render: (r) => <div><Link to={`/routes/${r.id}`} className="font-semibold hover:text-brand">{r.code}</Link><p className="text-xs text-muted">{r.name}</p></div> },
          { key: 'vehicle_type', label: 'Type', render: (r) => <VehicleTypeChip type={r.vehicle_type} /> },
          { key: 'od', label: 'Origin → Destination', render: (r) => <div className="text-xs">{r.origin} → {r.destination}{r.destination_scope === 'outside_naic' && <p className="text-muted">Outside Naic</p>}</div> },
          { key: 'stop_count', label: 'Stops' },
          { key: 'current_fares', label: 'Fares', render: (r) => r.current_fares || <span className="text-xs text-warning-700">None</span> },
          { key: 'verification_status', label: 'Verification', render: (r) => <div><VerificationBadge status={r.verification_status} /><p className="text-xs text-muted">{formatDate(r.verified_at)}</p></div> },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
        rowActions={(row, reload) => <>
          <StatusChanger row={row} endpoint="/admin/routes" options={['active', 'inactive', 'suspended', 'archived']} onDone={reload} />
          <button className="btn-secondary btn-sm" onClick={() => setEditing(row.id)} disabled={!opts.data}>Edit</button>
        </>}
      />
      {editing && opts.data && (
        <RouteEditor routeId={editing === 'new' ? null : editing} options={opts.data} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); setVersion((v) => v + 1); opts.reload(); }} />
      )}
    </>
  );
}
