import { PlaceInput } from './PlaceInput';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flag, Search } from 'lucide-react';

import { VEHICLE_TYPES } from '@/shared/utils/format';

export function RouteSearchForm({ initial = {}, compact = false, onSearch }) {
  const navigate = useNavigate();
  const [from, setFrom] = useState(initial.from || '');
  const [to, setTo] = useState(initial.to || '');
  const [type, setType] = useState(initial.type || '');
  useEffect(() => { setFrom(initial.from || ''); setTo(initial.to || ''); setType(initial.type || ''); }, [initial.from, initial.to, initial.type]);

  const submit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (from.trim()) params.set('from', from.trim());
    if (to.trim()) params.set('to', to.trim());
    if (type) params.set('type', type);
    if (onSearch) onSearch(Object.fromEntries(params));
    else navigate(`/routes?${params.toString()}`);
  };

  return (
    <form onSubmit={submit} className={`grid gap-3 ${compact ? 'md:grid-cols-[1fr_1fr_170px_auto]' : 'sm:grid-cols-2 lg:grid-cols-[1fr_1fr_180px_auto]'} items-end`} role="search">
      <PlaceInput label="Starting point" value={from} onChange={setFrom} placeholder="e.g. Town Proper" />
      <PlaceInput label="Destination" value={to} onChange={setTo} placeholder="e.g. Coastal Barangay" icon={Flag} />
      <div>
        <label htmlFor="type-select" className="label">Transportation</label>
        <select id="type-select" className="input" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          {VEHICLE_TYPES.map((v) => <option key={v.code} value={v.code}>{v.name}</option>)}
        </select>
      </div>
      <button type="submit" className="btn-primary h-[42px] px-6"><Search className="h-4 w-4" aria-hidden /> Search</button>
    </form>
  );
}
