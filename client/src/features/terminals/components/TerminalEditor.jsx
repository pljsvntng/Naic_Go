import { useCallback, useId, useState } from 'react';
import { useApi } from '@/shared/hooks/useApi';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { useForm } from '@/shared/hooks/useForm';
import { parseError } from '@/shared/services/api';
import { Modal } from '@/shared/components/ui/Modal';
import { Alert } from '@/shared/components/ui/Alert';
import { Input } from '@/shared/components/ui/Input';
import { Select } from '@/shared/components/ui/Select';
import { Textarea } from '@/shared/components/ui/Textarea';
import { Spinner } from '@/shared/components/ui/Spinner';
import { OPERATING_DAYS, hasCoordinates } from '../utils/terminalForm';
import TerminalLocationPicker from './TerminalLocationPicker';
import ResearchAutofill from './ResearchAutofill';
import TerminalResearchFields from './TerminalResearchFields';

export default function TerminalEditor({ initial, record, vehicleTypes, barangays, operators = [], onClose, onSubmit }) {
  const { values, setValues, errors, setErrors } = useForm(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [addressSearch,setAddressSearch]=useState('');
  const searchedAddress=useDebounce(addressSearch,300);
  const addressResults=useApi('/admin/terminals',{q:searchedAddress},{skip:searchedAddress.length<3});
  const formId = useId();
  const barangaysId = useId();
  const queryKey = JSON.stringify({ name: values.name.trim(),
    ...(hasCoordinates(values.latitude, values.longitude) ? { latitude: values.latitude, longitude: values.longitude } : {}),
    ...(record ? { exclude_id: record.id } : {}),
  });
  const debouncedKey = useDebounce(queryKey, 350);
  const canCheck = values.name.trim().length >= 3 || hasCoordinates(values.latitude, values.longitude);
  const duplicates = useApi('/admin/terminals/duplicates', JSON.parse(debouncedKey), { skip: !canCheck });
  const checking = canCheck && (queryKey !== debouncedKey || duplicates.loading);
  const matches = duplicates.data?.matches || [];
  const outsideNaic = !checking && duplicates.data?.inside_naic === false;
  const exactDuplicate = matches.some((match) => match.exact_name);

  const change = (name, value) => {
    setValues((previous) => {
      const next = { ...previous, [name]: value };
      if (['name', 'latitude', 'longitude'].includes(name)) next.duplicates_confirmed = false;
      if (['latitude','longitude','address','name','barangay'].includes(name) && value !== previous[name]) {
        next.research = { ...previous.research, ...(previous.research.coordinate_status === 'field_confirmed' && ['latitude','longitude'].includes(name) ? { coordinate_status:'map_supported' } : {}) };
      }
      if (['latitude', 'longitude', 'address', 'name', 'barangay'].includes(name) && value !== previous[name] && previous.verification_status === 'verified') {
        next.verification_status = 'unverified'; next.verified_at = '';
      }
      return next;
    });
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };
  const field = (name) => ({ value: values[name], error: errors[name], onChange: (event) => change(name, event.target.value), disabled: busy });
  const selectLocation = useCallback((latitude, longitude) => {
    setValues((previous) => ({ ...previous, latitude, longitude, duplicates_confirmed: false,
      research: { ...previous.research, coordinate_status: previous.research.coordinate_status === 'field_confirmed' ? 'map_supported' : previous.research.coordinate_status },
      ...(previous.verification_status === 'verified' ? { verification_status: 'unverified', verified_at: '' } : {}),
    }));
    setErrors((previous) => ({ ...previous, latitude: undefined, longitude: undefined }));
  }, [setValues, setErrors]);
  const toggle = (name, value, checked) => change(name, checked ? [...values[name], value] : values[name].filter((item) => item !== value));
  const submit = async (event) => {
    event.preventDefault();
    if (checking || busy || exactDuplicate || outsideNaic || (canCheck && duplicates.error)) return;
    if (matches.length && !values.duplicates_confirmed) { setErrors({ duplicates_confirmed: 'Review the possible duplicates before saving.' }); return; }
    if (values.verification_status === 'verified' && (!hasCoordinates(values.latitude, values.longitude) || !values.verified_at || values.verification_source.trim().length < 3)) {
      setError('Verified terminals need coordinates, a verification date, and a verification source.'); return;
    }
    setBusy(true); setError(null);
    try { await onSubmit(values); }
    catch (failure) {
      const parsed = parseError(failure); setErrors(parsed.fieldErrors); setError(parsed.message);
      if (parsed.status === 409) duplicates.reload();
    } finally { setBusy(false); }
  };
  const close = useCallback(() => { if (!busy) onClose(); }, [busy, onClose]);
  const blocked = busy || checking || exactDuplicate || outsideNaic || (canCheck && Boolean(duplicates.error));

  return (
    <Modal open onClose={close} title={record ? 'Edit terminal' : 'Add terminal'} size="xl" footer={<>
      <button type="button" className="btn-ghost" onClick={close} disabled={busy}>Cancel</button>
      <button type="submit" className="btn-primary" form={formId} disabled={blocked}>
        {busy && <Spinner className="h-4 w-4 text-white" />}
        {checking ? 'Checking duplicates…' : values.verification_status === 'unverified' ? 'Save as unverified' : 'Save terminal'}
      </button>
    </>}>
      <form id={formId} onSubmit={submit} className="space-y-6">
        {error && <Alert tone="danger">{error}</Alert>}
        <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-base font-bold">Terminal details</legend>
          <Input label="Terminal name" className="sm:col-span-2" required maxLength={150} minLength={3} {...field('name')} />
          <Input label="Address / documented location" className="sm:col-span-2" required maxLength={255} minLength={3} {...field('address')} />
          <Input label="Barangay" list={barangaysId} maxLength={100} hint="Choose a recorded barangay or enter a new one. Suggestions are not an official barangay list." {...field('barangay')} />
          <datalist id={barangaysId}>{barangays.map((name) => <option key={name} value={name} />)}</datalist>
          <Select label="Status" {...field('status')}><option value="active">Active</option><option value="inactive">Inactive</option><option value="unknown">Unknown</option><option value="archived">Archived</option></Select>
          <fieldset className="sm:col-span-2">
            <legend className="label">Supported vehicle types</legend>
            <div className="flex flex-wrap gap-4">{vehicleTypes.map((type) => <label key={type.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="rounded text-brand" checked={values.vehicle_type_ids.includes(type.id)} onChange={(event) => toggle('vehicle_type_ids', type.id, event.target.checked)} />{type.name}
            </label>)}</div>
            {errors.vehicle_type_ids && <p className="mt-1 text-xs text-accent" role="alert">{errors.vehicle_type_ids}</p>}
          </fieldset>
        </fieldset>

        <section><Input label="Search documented terminal addresses" value={addressSearch} onChange={e=>setAddressSearch(e.target.value)} hint="Search saved names, addresses and landmarks. New addresses still need a confirmed map pin; this does not geocode an approximate boarding location."/>
          {searchedAddress.length>=3 && <ul>{(addressResults.data||[]).map(t=><li key={t.id}><button type="button" className="btn-secondary my-1 text-left" disabled={t.latitude==null||t.longitude==null} onClick={()=>selectLocation(t.latitude,t.longitude)}>{t.name} · {t.address}{t.latitude==null?' · Location unknown':''}</button></li>)}</ul>}</section>
        <ResearchAutofill values={values} setValues={setValues} record={record}/>
        <TerminalLocationPicker latitude={values.latitude} longitude={values.longitude} onChange={selectLocation} disabled={busy} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Latitude" type="number" min={-90} max={90} step="any" placeholder="e.g. 14.3186" {...field('latitude')} />
          <Input label="Longitude" type="number" min={-180} max={180} step="any" placeholder="e.g. 120.7660" {...field('longitude')} />
        </div>

        {outsideNaic && <Alert tone="danger">The pin is outside the mapped Naic municipal boundary.</Alert>}
        {hasCoordinates(values.latitude, values.longitude) && <p className="text-xs text-muted">Coordinates are stored to seven decimal places. Actual accuracy depends on the source and field evidence.</p>}
        <div aria-live="polite">
          {duplicates.error && canCheck && <Alert tone="danger" title="Duplicate check unavailable">{duplicates.error.message} <button type="button" className="link" onClick={duplicates.reload}>Retry</button></Alert>}
          {!checking && matches.length > 0 && <Alert tone={exactDuplicate ? 'danger' : 'warning'} title={exactDuplicate ? 'This terminal name already exists' : 'Review similar or nearby terminals'}>
            <ul className="mt-2 space-y-2">{matches.map((match) => <li key={match.id}>
              <strong>{match.name}</strong> <span className="text-xs">(#{match.id}, {match.status})</span>
              <p className="text-xs">{match.address} · {match.reasons.join('; ')}{match.distance_metres !== null ? ` (${match.distance_metres} m)` : ''}</p>
            </li>)}</ul>
            {exactDuplicate ? <p className="mt-3">Edit the existing record instead of adding it again.</p> : <label className="mt-3 flex items-start gap-2">
              <input type="checkbox" className="mt-1 rounded text-brand" checked={values.duplicates_confirmed} disabled={busy} onChange={(event) => change('duplicates_confirmed', event.target.checked)} />
              I reviewed these records and this is a separate terminal.
            </label>}
          </Alert>}
          {errors.duplicates_confirmed && <p className="mt-1 text-xs text-accent" role="alert">{errors.duplicates_confirmed}</p>}
        </div>

        <fieldset disabled={busy} className="space-y-3 border-t border-black/10 pt-5">
          <legend className="text-base font-bold">Operating hours</legend>
          <Select label="How should hours be recorded?" {...field('hours_mode')}>
            <option value="unknown">Not documented yet</option><option value="schedule">Set operating days and times</option><option value="text">Custom / existing description</option>
          </Select>
          {values.hours_mode === 'schedule' && <>
            <fieldset><legend className="label">Operating days</legend><div className="flex flex-wrap gap-3">{OPERATING_DAYS.map(([day, label]) => <label key={day} className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" className="rounded text-brand" checked={values.days.includes(day)} onChange={(event) => toggle('days', day, event.target.checked)} />{label}
            </label>)}</div></fieldset>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="rounded text-brand" checked={values.is_24_hours} onChange={(event) => change('is_24_hours', event.target.checked)} />Open 24 hours on selected days</label>
            {!values.is_24_hours && <div className="grid gap-4 sm:grid-cols-2"><Input label="Opening time" type="time" required {...field('opens')} /><Input label="Closing time" type="time" required {...field('closes')} /></div>}
            <p className="text-xs text-muted">Times are local to Naic. A closing time before opening means the following day.</p>
          </>}
          {values.hours_mode === 'text' && <Input label="Operating hours description" maxLength={120} {...field('operating_hours')} />}
          {errors.operating_schedule && <p className="text-xs text-accent" role="alert">{errors.operating_schedule}</p>}
        </fieldset>

        <fieldset disabled={busy} className="grid gap-4 border-t border-black/10 pt-5 sm:grid-cols-2">
          <legend className="text-base font-bold">Verification</legend>
          <p className="text-xs text-muted sm:col-span-2">Save incomplete records as unverified. Placing or moving a pin does not verify it; editing location details resets verification for review.</p>
          <Select label="Verification status" {...field('verification_status')}><option value="unverified">Unverified</option><option value="needs_review">Needs Review</option><option value="verified">Verified by administrator</option><option value="demo">Demonstration data</option></Select>
          {values.verification_status === 'verified' && <Input label="Verification date" type="date" required {...field('verified_at')} />}
          <Textarea label="Verification source / evidence reference" className="sm:col-span-2" maxLength={500} required={values.verification_status === 'verified'} hint="For example: on-site survey notes, an official terminal record, or a documented source URL." {...field('verification_source')} />
          <p className="text-xs text-muted sm:col-span-2">{record?.verified_by_name ? `Last verified by ${record.verified_by_name}. ` : ''}When marked verified, the signed-in administrator is recorded as reviewer automatically.</p>
        </fieldset>
        <Input label="Public contact information" maxLength={500} {...field('contact_info')} />
        <Textarea label="Description / notes" maxLength={3000} {...field('description')} />
        <TerminalResearchFields research={values.research} links={values.operator_links} operators={operators} errors={errors} disabled={busy} entries={record?.research_entries || []}
          onResearch={(name, value) => setValues((previous) => ({ ...previous, research: { ...previous.research, [name]:value,
            ...(['category','jurisdiction_status','road_access','coordinate_status','road_name','landmark','identity_status'].includes(name) ? { publication_status:'draft' } : {}) } }))}
          onLinks={(links) => change('operator_links', links)} />
      </form>
    </Modal>
  );
}
