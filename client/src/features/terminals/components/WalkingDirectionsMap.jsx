import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { NAIC_CENTER } from '@/shared/components/maps/mapsLoader';
import { validLocation } from '../utils/directions';

export default function WalkingDirectionsMap({ destination, start, path = [], onChooseStart }) {
  const container = useRef(null);
  const map = useRef(null);
  const overlays = useRef(null);
  const choose = useRef(onChooseStart);
  choose.current = onChooseStart;

  useEffect(() => {
    const instance = L.map(container.current, { scrollWheelZoom: false }).setView(NAIC_CENTER, 14);
    map.current = instance;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(instance);
    overlays.current = L.featureGroup().addTo(instance);
    instance.on('click', (event) => choose.current?.({ lat: event.latlng.lat.toFixed(7), lng: event.latlng.lng.toFixed(7) }));
    const resize = new ResizeObserver(() => instance.invalidateSize());
    resize.observe(container.current);
    return () => { resize.disconnect(); instance.remove(); map.current = null; overlays.current = null; };
  }, []);

  useEffect(() => {
    const group = overlays.current;
    if (!group || !map.current) return;
    group.clearLayers();
    if (validLocation(destination)) L.circleMarker([Number(destination.lat), Number(destination.lng)], { radius: 10, color: '#fff', weight: 3, fillColor: '#641c2b', fillOpacity: 1 })
      .bindTooltip('Terminal entrance', { permanent: true, direction: 'top' }).addTo(group);
    if (validLocation(start)) L.circleMarker([Number(start.lat), Number(start.lng)], { radius: 9, color: '#fff', weight: 3, fillColor: '#25845a', fillOpacity: 1 })
      .bindTooltip('Starting point', { permanent: true, direction: 'bottom' }).addTo(group);
    if (path.length > 1) L.polyline(path.map((point) => [point.lat, point.lng]), { color: '#25845a', weight: 5, opacity: 0.9 }).addTo(group);
    if (group.getLayers().length > 1) map.current.fitBounds(group.getBounds(), { padding: [45, 45], maxZoom: 17 });
    else if (validLocation(destination)) map.current.setView([Number(destination.lat), Number(destination.lng)], 16);
  }, [destination.lat, destination.lng, start.lat, start.lng, path]);

  return <div ref={container} className="h-80 w-full rounded-xl border border-black/10" role="region" aria-label="Walking directions map: click to choose your starting point. You can also enter starting coordinates below." />;
}
