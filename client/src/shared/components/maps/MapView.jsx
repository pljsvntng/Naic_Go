import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import { ExternalLink, Info } from 'lucide-react';
import { formatDate } from '@/shared/utils/format';
import { GOOGLE_MAP_ID, NAIC_CENTER, googleMapsDirectionsUrl, hasGoogleMaps, loadGoogleMaps } from './mapsLoader';

/**
 * Map with Google Maps when configured, otherwise an OpenStreetMap (Leaflet) fallback.
 *
 * markers: [{ lat, lng, kind: 'terminal'|'stop'|'origin'|'destination'|'obstruction', title, subtitle, href }]
 * path:    [{ lat, lng }] documented stop sequence (drawn as a dashed line — NOT a road path)
 * directions: true to request Google road directions between the first and last path points.
 */
const TRANSPORT_COLORS={bus:'#800020',jeepney:'#2563eb',tricycle:'#c65d10'};
const COLORS = { terminal: '#800020', stop: '#64748B', origin: '#25845A', destination: '#5C1025', obstruction: '#8A5E0F' };
const LABELS = { terminal: 'Terminal', stop: 'Documented stop', origin: 'Boarding point', destination: 'Drop-off point', obstruction: 'Road obstruction notice' };

const valid = (p) => p && p.lat != null && p.lng != null && p.lat !== '' && p.lng !== '' && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)) && Math.abs(Number(p.lat)) <= 90 && Math.abs(Number(p.lng)) <= 180;
const toLL = (p) => ({ lat: Number(p.lat), lng: Number(p.lng) });

function vehicleGlyph(type) {
  const shapes = {
    bus: '<rect x="6" y="3" width="12" height="16" rx="3"/><path d="M6 11h12M9 3v8M6 19v2m12-2v2"/><path d="M9 15h.01M15 15h.01"/>',
    jeepney: '<path d="m5 10 2-5h10l2 5v8H5zM5 10h14M8 18v3m8-3v3M8 14h.01M16 14h.01"/>',
    tricycle: '<circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><path d="m5 17 5-9 5 9h4l-3-12h-4M10 8H6M11 3h7"/>',
  };
  return shapes[type] ? `<svg x="5" y="5" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${shapes[type]}</svg>` : '<circle cx="15" cy="15" r="5" fill="#fff"/>';
}

function pinMarkup(color, type, marker = {}) {
  const approximate = marker.coordinateStatus === 'approximate';
  const fill = type === 'combined' ? 'url(#transport)' : color;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="40" viewBox="0 0 30 40"><defs><linearGradient id="transport"><stop stop-color="#800020" offset="0%"/><stop stop-color="#2563eb" offset="50%"/><stop stop-color="#c65d10" offset="100%"/></linearGradient></defs><path d="M15 1C7.3 1 1 7.2 1 14.9 1 25.4 15 39 15 39s14-13.6 14-24.1C29 7.2 22.7 1 15 1z" fill="${fill}" stroke="${marker.verificationStatus === 'verified' ? '#fff' : '#fbbf24'}" stroke-width="2" ${approximate ? 'stroke-dasharray="3 2"' : ''}/>${vehicleGlyph(type)}${approximate ? '<circle cx="24" cy="6" r="5" fill="white"/><text x="24" y="10" text-anchor="middle" font-size="12" fill="#800020">~</text>' : ''}</svg>`;
}

function svgPin(color, type, marker) {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
    pinMarkup(color, type, marker)
  )}`;
}

function infoNode(m) {
  // Built with DOM APIs (textContent) so record text can never inject HTML.
  const div = document.createElement('div');
  div.style.cssText = 'font-family:inherit;max-width:220px;padding:2px';
  const t = document.createElement('strong'); t.textContent = m.title || LABELS[m.kind]; div.appendChild(t);
  if (m.subtitle) { const s = document.createElement('div'); s.textContent = m.subtitle; s.style.cssText = 'font-size:13px;color:#64748B;margin-top:4px'; div.appendChild(s); }
  for (const value of [m.address, `Barangay: ${m.barangay || 'Not documented yet'}`, m.landmark && `Landmark: ${m.landmark}`,
    m.kind === 'terminal' && valid(m) && `Coordinates: ${Number(m.lat).toFixed(5)}, ${Number(m.lng).toFixed(5)}`,
    m.associations?.length && `Verified TODA: ${m.associations.join(' · ')}`, m.status && `Operational status: ${m.status}`, m.publicationStatus && `Publication: ${m.publicationStatus}`,m.operatingHours,
    m.coordinateStatus === 'approximate' ? 'Approximate location — Plus Code center. Exact boarding location pending confirmation.' : m.kind === 'terminal' && m.coordinateStatus !== 'field_confirmed' ? 'Exact boarding location pending confirmation' : null,
    m.kind === 'terminal' && (m.fareText || 'Official fare not yet available.')].filter(Boolean)) {
    const item = document.createElement('div'); item.textContent = value; div.appendChild(item);
  }
  const k = document.createElement('div'); k.textContent = LABELS[m.kind] || ''; k.style.cssText = 'font-size:11px;color:#641C2B;margin-top:4px;font-weight:600'; div.appendChild(k);
  if (m.vehicleType) { const type = document.createElement('div'); type.textContent = m.vehicleType; type.style.cssText = 'text-transform:capitalize;font-size:12px;margin-top:4px'; div.appendChild(type); }
  if (m.vehicleTypes?.length > 1) { const types = document.createElement('div'); types.textContent = `Transportation: ${m.vehicleTypes.join(', ')}`; div.appendChild(types); }
  if (m.verificationStatus) { const status = document.createElement('div'); status.textContent = m.verificationStatus === 'verified' ? `Verified terminal information${m.verifiedAt ? ' · ' + formatDate(m.verifiedAt) : ''}` : 'Unverified terminal information'; div.appendChild(status); }
  if (m.routesText) { const routes = document.createElement('div'); routes.textContent = `Documented routes: ${m.routesText}`; div.appendChild(routes); }
  else if (m.kind === 'terminal') { const routes = document.createElement('div'); routes.textContent = 'Known routes: Not documented yet'; div.appendChild(routes); }
  if (m.destinations?.length) { const destinations = document.createElement('div'); destinations.textContent = `Destinations: ${m.destinations.join(', ')}`; div.appendChild(destinations); }
  if (m.href) { const a = document.createElement('a'); a.href = m.href; a.textContent = 'View details →'; a.style.cssText = 'display:flex;align-items:center;min-height:44px;margin-top:6px;font-size:13px;color:#800020;font-weight:600'; div.appendChild(a); }
  return div;
}

function markerDetails(marker, markers) {
  const nearby = markers.filter((other) => Math.abs(Number(other.lat) - Number(marker.lat)) < 0.0001 && Math.abs(Number(other.lng) - Number(marker.lng)) < 0.0001);
  if (nearby.length < 2) return infoNode(marker);
  const root = document.createElement('div');
  const label = document.createElement('p'); label.textContent = 'Nearby / overlapping terminals: select one'; root.appendChild(label);
  const detail = document.createElement('div');
  for (const candidate of nearby) {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = candidate.title;
    button.style.cssText = 'display:block;min-height:44px;color:#800020;font-weight:600';
    button.onclick = () => detail.replaceChildren(infoNode(candidate)); root.appendChild(button);
  }
  detail.appendChild(infoNode(marker)); root.appendChild(detail); return root;
}

export default function MapView({ markers = [], path = [], directions = false, height = 380, zoom = 14, className = '', showLegend = true, roadSegments = [], cluster = false, focusMarker = null, leafletOnly = false, emptyMessage }) {
  const el = useRef(null);
  const leafletMap = useRef(null);
  const leafletLayers = useRef(null);
  const leafletPins = useRef(new Map());
  const [mode, setMode] = useState(() => !leafletOnly && hasGoogleMaps() ? 'loading' : 'fallback');
  const [notice, setNotice] = useState(() => !leafletOnly && hasGoogleMaps() ? null : 'Map provided by OpenStreetMap.');
  const [dirStatus, setDirStatus] = useState(null);
  const pts = markers.filter(valid);
  const line = path.filter(valid).map(toLL);
  const key = JSON.stringify([pts, line, directions, zoom, roadSegments]);
  const routeColor={bus:'#800020',jeepney:'#2563eb',tricycle:'#c65d10'};

  // ---------------- Google Maps ----------------
  useEffect(() => {
    if (mode === 'fallback') return undefined;
    let cancelled = false;
    let overlays = [];
    let observer;
    setDirStatus(null);
    loadGoogleMaps().then((g) => {
      if (cancelled || !el.current) return;
      setMode('google');
      const map = new g.Map(el.current, {
        center: pts[0] ? toLL(pts[0]) : NAIC_CENTER, zoom, mapId: GOOGLE_MAP_ID || undefined,
        streetViewControl: false, mapTypeControl: false, fullscreenControl: true,
      });
      const info = new g.InfoWindow();
      observer = new ResizeObserver(() => g.event.trigger(map, 'resize'));
      observer.observe(el.current);
      const bounds = new g.LatLngBounds();
      pts.forEach((m) => {
        const marker = new g.Marker({
          map, position: toLL(m), title: m.title,
          icon: { url: svgPin(TRANSPORT_COLORS[m.vehicleType] || COLORS[m.kind] || COLORS.terminal, m.vehicleType, m), scaledSize: new g.Size(30, 40), anchor: new g.Point(15, 39) },
        });
        marker.addListener('click', () => { info.setContent(markerDetails(m, pts)); info.open({ map, anchor: marker }); });
        overlays.push(marker);
        bounds.extend(toLL(m));
      });
      roadSegments.forEach(segment=>{const points=segment.geometry.coordinates.map(([lng,lat])=>({lat,lng}));overlays.push(new g.Polyline({map,path:points,strokeColor:routeColor[segment.type],strokeWeight:5}));points.forEach(p=>bounds.extend(p));});
      if(roadSegments.length) map.fitBounds(bounds,48);
      if (line.length > 1) {
        overlays.push(new g.Polyline({
          map, path: line, strokeOpacity: 0, strokeColor: '#641C2B',
          icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 0.9, scale: 3 }, offset: '0', repeat: '14px' }],
        }));
        line.forEach((p) => bounds.extend(p));
      }
      if (pts.length + line.length > 1) map.fitBounds(bounds, 48);

      if (directions && line.length > 1) {
        setDirStatus('loading');
        const svc = new g.DirectionsService();
        const renderer = new g.DirectionsRenderer({ map, suppressMarkers: true, preserveViewport: true,
          polylineOptions: { strokeColor: '#A52A3A', strokeOpacity: 0.55, strokeWeight: 5 } });
        overlays.push(renderer);
        svc.route({
          origin: line[0], destination: line[line.length - 1],
          waypoints: line.slice(1, -1).slice(0, 23).map((p) => ({ location: p, stopover: false })),
          travelMode: g.TravelMode.DRIVING,
        }).then((r) => { if (!cancelled) { renderer.setDirections(r); setDirStatus('ok'); } })
          .catch((e) => { if (!cancelled) setDirStatus(`Road directions unavailable: ${e?.code || e?.message || 'request failed'}. Check that the Directions API is enabled for your key.`); });
      }
    }).catch((err) => {
      if (cancelled) return;
      setMode('fallback');
      setNotice('Google Maps could not load. You can continue exploring with OpenStreetMap.');
    });
    return () => { cancelled = true; observer?.disconnect(); overlays.forEach((o) => o.setMap?.(null)); overlays = []; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode === 'fallback', key]);

  // ---------------- Leaflet fallback ----------------
  useEffect(() => {
    if (mode !== 'fallback' || !el.current) return undefined;
    const map = L.map(el.current, { maxZoom: 19, scrollWheelZoom: false, zoomAnimation:false, markerZoomAnimation:false, fadeAnimation:false }).setView(NAIC_CENTER, zoom);
    leafletMap.current = map;
    const layers = cluster ? L.markerClusterGroup({ animate: false, showCoverageOnHover: false, maxClusterRadius: 58, disableClusteringAtZoom: 19,
      iconCreateFunction: (group) => L.divIcon({ className: 'transport-map-cluster', html: String(group.getChildCount()), iconSize: [38, 38] }),
    }) : L.featureGroup();
    leafletLayers.current = layers.addTo(map);
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    observer.observe(el.current);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    return () => { observer.disconnect(); map.stop(); map.remove(); leafletMap.current = null; leafletLayers.current = null; leafletPins.current.clear(); };
    // Map lifecycle is independent of terminal collection changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, cluster]);

  useEffect(() => {
    const map = leafletMap.current, collection = leafletLayers.current;
    if (mode !== 'fallback' || !map || !collection) return;
    map.stop(); map.closePopup(); collection.clearLayers(); leafletPins.current.clear();
    const layers = [];
    pts.forEach((m) => {
      const type = ['bus', 'jeepney', 'tricycle','combined'].includes(m.vehicleType) ? m.vehicleType : null;
      const cm = L.marker(toLL(m), {
        icon: L.divIcon({ className: 'transport-map-pin', html: pinMarkup(TRANSPORT_COLORS[m.vehicleType] || COLORS[m.kind] || COLORS.terminal, type, m), iconSize: [30, 40], iconAnchor: [15, 39], popupAnchor: [0, -36] }),
        title: `${m.title || LABELS[m.kind]}${type ? ` (${type})` : ''}`,
        alt: m.title || LABELS[m.kind],
        keyboard: true,
      }).bindPopup(() => markerDetails(m, pts));
      const tooltip = document.createElement('span');
      tooltip.textContent = m.title || '';
      cm.bindTooltip(tooltip, { direction: 'top' });
      if (m.id != null) leafletPins.current.set(m.id, cm);
      layers.push(cm);
    });
    roadSegments.forEach(segment=>layers.push(L.polyline(segment.geometry.coordinates.map(([lng,lat])=>[lat,lng]),{color:routeColor[segment.type],weight:5})));
    if (line.length > 1) layers.push(L.polyline(line, { color: '#641C2B', weight: 3, dashArray: '6 8' }));
    if (cluster) collection.addLayers(layers);
    else layers.forEach((layer) => collection.addLayer(layer));
    if (layers.length > 1) map.fitBounds(collection.getBounds(), { padding: [32, 32], animate: false, ...(cluster ? { maxZoom: zoom + 2 } : {}) });
    else if (pts[0]) map.setView(toLL(pts[0]),zoom,{animate:false});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, key, cluster]);

  useEffect(() => {
    if (!focusMarker || mode !== 'fallback') return;
    const map = leafletMap.current;
    const collection = leafletLayers.current;
    const marker = leafletPins.current.get(focusMarker.id);
    if (!map || !collection || !marker) return;
    const targetZoom = cluster ? map.getMaxZoom() : Math.max(map.getZoom(), 16);
    map.setView(marker.getLatLng(), targetZoom, { animate: false });
    marker.openPopup();
  }, [mode, key, cluster, focusMarker]);

  const extUrl = line.length > 1 ? googleMapsDirectionsUrl(line[0], line[line.length - 1]) : pts.length === 1 ? googleMapsDirectionsUrl(null, toLL(pts[0])) : null;

  return (
    <div className={className}>
      <div className="relative isolate overflow-hidden rounded-2xl border border-black/5 bg-maroon-50">
        <div ref={el} style={{ height }} className="w-full" role="region" aria-label="Interactive transportation map of Naic" />
        {mode === 'loading' && <div className="absolute inset-0 grid place-items-center text-sm text-muted">Loading map…</div>}
        {pts.length === 0 && line.length === 0 && mode !== 'loading' && (
          <div className="pointer-events-none absolute right-3 top-3 max-w-[calc(100%-5rem)] rounded-lg bg-white/95 px-3 py-2 text-xs text-muted shadow">
            {emptyMessage || 'No eligible coordinates are recorded for these items yet.'}
          </div>
        )}
      </div>
      <div className="mt-2 space-y-1.5 text-xs text-muted">
        {notice && <p className="flex items-start gap-1.5"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />{notice}</p>}
        {pts.some((m) => m.kind === 'terminal') && <p>Maroon: bus · Blue: jeepney · Orange: tricycle · Multicolor: combined transport. White border: verified information; amber border: unverified information. Dashed border / ~: approximate location. Select overlapping pins to choose a terminal.</p>}
        {roadSegments.length > 0 && <p>Staff-approved service geometry. Orange: tricycle; blue: jeepney; maroon: bus.</p>}
        {line.length > 1 && <p>Dashed line = documented stop sequence (straight segments, not the exact road path).</p>}
        {dirStatus === 'ok' && <p>Shaded red line = Google road directions between the first and last stop. Road directions are not necessarily the path the public vehicle follows.</p>}
        {dirStatus && dirStatus !== 'ok' && dirStatus !== 'loading' && <p className="text-warning-700">{dirStatus}</p>}
        {showLegend && pts.length > 0 && (
          <div className="flex flex-wrap gap-3 pt-1">
            {[...new Set(pts.map((m) => m.kind))].map((k) => (
              <span key={k} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[k] }} />{LABELS[k]}</span>
            ))}
            {[...new Set(pts.map((m) => m.vehicleType).filter(Boolean))].map((type) => <span key={type} className="inline-flex items-center gap-1.5 capitalize"><img src={svgPin(TRANSPORT_COLORS[type] || COLORS.terminal, type)} width="18" height="24" alt="" />{type}</span>)}
          </div>
        )}
        {extUrl && (
          <a href={extUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
            Open in Google Maps <ExternalLink className="h-3 w-3" aria-hidden />
          </a>
        )}
      </div>
    </div>
  );
}
