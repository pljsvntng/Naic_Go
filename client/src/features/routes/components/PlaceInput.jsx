import { useEffect, useId, useState } from 'react';

import { MapPin } from 'lucide-react';
import api from '@/shared/services/api';

import { useDebounce } from '@/shared/hooks/useDebounce';

export function PlaceInput({ label, value, onChange, placeholder, icon: Icon = MapPin, dark = false }) {
  const id = useId();
  const listId = `${id}-list`;
  const q = useDebounce(value, 250);
  const [options, setOptions] = useState([]);
  useEffect(() => {
    let alive = true;
    api.get('/places', { params: { q } }).then((r) => alive && setOptions(r.data.data)).catch(() => alive && setOptions([]));
    return () => { alive = false; };
  }, [q]);
  return (
    <div>
      <label htmlFor={id} className={`label ${dark ? 'text-white/90' : ''}`}>{label}</label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
        <input id={id} list={listId} className="input pl-9" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete="off" />
        <datalist id={listId}>{options.map((o) => <option key={o.name} value={o.name} />)}</datalist>
      </div>
    </div>
  );
}
