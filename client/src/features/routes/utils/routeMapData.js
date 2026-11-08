export function routeMapData(route) {
  const stops = route?.stops || [];
  const markers = stops.filter((s) => s.latitude != null).map((s, i, arr) => ({
    lat: s.latitude, lng: s.longitude, title: s.name,
    kind: i === 0 ? 'origin' : i === arr.length - 1 ? 'destination' : s.terminal_id ? 'terminal' : 'stop',
    subtitle: `Stop ${s.stop_order}${s.terminal_name ? ' · Terminal' : ''}`,
    href: s.terminal_id ? `/terminals/${s.terminal_id}` : undefined,
  }));
  const path = stops.filter((s) => s.latitude != null).map((s) => ({ lat: s.latitude, lng: s.longitude }));
  return { markers, path };
}
