import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, Footprints, LocateFixed, Navigation } from 'lucide-react';
import api, { parseError } from '@/shared/services/api';
import { googleMapsDirectionsUrl } from '@/shared/components/maps/mapsLoader';
import { Alert } from '@/shared/components/ui/Alert';
import { Input } from '@/shared/components/ui/Input';
import { Spinner } from '@/shared/components/ui/Spinner';
import { validLocation, walkingDistance, walkingTime } from '../utils/directions';
import WalkingDirectionsMap from './WalkingDirectionsMap';
import MapView from '@/shared/components/maps/MapView';
import { terminalMarker } from '../utils/terminalMarkers';

export default function TerminalDirections({ terminal }) {
  const destination = { lat: terminal.latitude, lng: terminal.longitude };
  const verified = terminal.verification_status === 'verified' && terminal.coordinate_status === 'field_confirmed' && !terminal.is_demo && validLocation(destination);
  const [start, setStart] = useState({ lat: '', lng: '' });
  const [route, setRoute] = useState(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const pending = useRef(null);
  const sequence = useRef(0);
  const alive = useRef(false);
  const locationSequence = useRef(0);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; pending.current?.abort(); locationSequence.current++; };
  }, []);

  const clearRoute = useCallback(() => {
    sequence.current++; pending.current?.abort(); setBusy(false); setRoute(null); setError('');
  }, []);
  const chooseStart = useCallback((point) => {
    locationSequence.current++; setLocating(false);
    clearRoute(); setStart(point); setMessage('Starting point selected. Choose Show walking route to calculate directions.');
  }, [clearRoute]);
  const clearStart = () => {
    clearRoute(); locationSequence.current++; setLocating(false); setStart({ lat: '', lng: '' }); setConsent(false); setMessage('');
  };
  const locate = () => {
    if (!navigator.geolocation) { setError('Location sharing is unavailable in this browser. Choose a point on the map instead.'); return; }
    setLocating(true); setError('');
    const id = ++locationSequence.current;
    navigator.geolocation.getCurrentPosition((position) => {
      if (!alive.current || id !== locationSequence.current) return;
      setLocating(false);
      chooseStart({ lat: position.coords.latitude.toFixed(7), lng: position.coords.longitude.toFixed(7) });
      setMessage(`Device location selected (approximately ±${Math.round(position.coords.accuracy)} m). Check the starting point before requesting directions.`);
    }, (failure) => {
      if (!alive.current || id !== locationSequence.current) return;
      setLocating(false);
      setError(failure.code === 1 ? 'Location permission was denied. You can choose a starting point on the map or enter coordinates instead.' : 'Your location could not be found. Choose a starting point on the map or enter coordinates.');
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
  };
  const calculate = async () => {
    if (!verified || !validLocation(start) || !consent || busy || !terminal.walking_directions_available) return;
    clearRoute(); const id = ++sequence.current;
    const controller = new AbortController(); pending.current = controller;
    setBusy(true);
    try {
      const response = await api.post(`/terminals/${terminal.id}/directions`, {
        latitude: Number(start.lat), longitude: Number(start.lng), routing_consent: true,
      }, { signal: controller.signal });
      if (alive.current && id === sequence.current) setRoute(response.data.data);
    } catch (failure) {
      if (alive.current && id === sequence.current && !controller.signal.aborted) setError(parseError(failure).message);
    } finally { if (alive.current && id === sequence.current) setBusy(false); }
  };
  const origin = validLocation(start) ? start : null;
  const googleUrl = verified ? googleMapsDirectionsUrl(origin, destination, 'walking') : null;

  return (
    <section id="terminal-directions" className="card scroll-mt-6 space-y-4 p-4 sm:p-5" aria-labelledby="walking-directions-title">
      <div><h2 id="walking-directions-title" className="flex items-center gap-2 text-xl"><Footprints className="h-5 w-5 text-brand" /> Get directions to this terminal</h2>
        <p className="mt-1 text-sm text-muted">Choose where you will start to see a walking route to the terminal entrance.</p></div>
      {verified ? <WalkingDirectionsMap destination={destination} start={start} path={route?.path || []} onChooseStart={chooseStart} /> : <MapView markers={[terminalMarker({ ...terminal,vehicle_types:terminal.vehicle_types.map((type) => type.code) })]} />}
      {!verified ? <Alert tone="warning">Directions will be available once this terminal has a verified, non-demo location. Check the address with terminal staff in the meantime.</Alert> : <>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-secondary" onClick={locate} disabled={locating}><LocateFixed className="h-4 w-4" /> {locating ? 'Finding your location…' : 'Use my current location'}</button>
          <span className="text-xs text-muted">or click the map to choose a starting point.</span>
          {origin && <button type="button" className="btn-ghost btn-sm" onClick={clearStart}>Clear starting point</button>}
        </div>
        <details><summary className="cursor-pointer text-sm font-semibold text-brand">Enter starting coordinates manually</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Input label="Starting latitude" type="number" step="any" min={-90} max={90} value={start.lat} onChange={(event) => chooseStart({ ...start, lat: event.target.value })} />
            <Input label="Starting longitude" type="number" step="any" min={-180} max={180} value={start.lng} onChange={(event) => chooseStart({ ...start, lng: event.target.value })} />
          </div>
        </details>
        {message && <p role="status" className="text-xs text-muted">{message}</p>}
        {terminal.walking_directions_available ? <>
          <label className="flex items-start gap-2 text-xs text-muted">
            <input type="checkbox" className="mt-0.5 rounded text-brand" checked={consent} onChange={(event) => { setConsent(event.target.checked); if (!event.target.checked) clearRoute(); }} />
            Share my selected starting point with openrouteservice to calculate this walking route. NaicGo does not save this location.
          </label>
          <button type="button" className="btn-primary" disabled={!origin || !consent || busy || locating} onClick={calculate}>
            {busy ? <Spinner className="h-4 w-4 text-white" /> : <Navigation className="h-4 w-4" />}{busy ? 'Finding a walking route…' : 'Show walking route'}
          </button>
        </> : <Alert tone="info">In-app walking routes are not enabled yet. You can use Open in Google Maps below for navigation.</Alert>}
        {error && <Alert tone="danger">{error}</Alert>}
        {route && <div className="space-y-3 rounded-xl bg-success-50 p-4" aria-live="polite">
          <h3 className="text-base">{walkingDistance(route.distance_metres)} · About {walkingTime(route.duration_seconds)} walking</h3>
          <p className="text-xs text-muted">Estimated walking time, without live traffic or guaranteed arrival times. Check street access and conditions as you go.</p>
          {route.steps.length > 0 && <ol className="list-decimal space-y-2 pl-5 text-sm">{route.steps.map((step, index) => <li key={index}>{step.instruction} <span className="text-xs text-muted">({walkingDistance(step.distance_metres)})</span></li>)}</ol>}
          <p className="text-xs text-muted">Route: <a className="link" href="https://openrouteservice.org/" target="_blank" rel="noopener noreferrer">© openrouteservice</a> · <a className="link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></p>
        </div>}
        <a className="btn-secondary inline-flex" href={googleUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" /> Open in Google Maps</a>
        <p className="text-xs text-muted">Google Maps opens separately. If no starting point is selected, it asks for one. This is a walking route to the terminal, not a jeepney, bus, or tricycle service route.</p>
      </>}
    </section>
  );
}
