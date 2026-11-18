export function routeMapData(route) {
  const stops = route?.stops || [];
  const markers = stops.filter((s) => s.latitude != null).map((s, i, arr) => ({
    lat: s.terminal_latitude ?? s.latitude, lng: s.terminal_longitude ?? s.longitude, title: s.name,
    verificationStatus:s.terminal_verification_status,coordinateStatus:s.terminal_coordinate_status,
    vehicleType: s.terminal_id ? route?.vehicle_type : undefined,
    kind: i === 0 ? 'origin' : i === arr.length - 1 ? 'destination' : s.terminal_id ? 'terminal' : 'stop',
    subtitle: `Stop ${s.stop_order}${s.terminal_name ? ' · Terminal' : ''}`,
    href: s.terminal_id && s.terminal_published ? `/terminals/${s.terminal_id}` : undefined,
  }));
  const path = stops.filter((s) => s.latitude != null).map((s) => ({ lat: s.latitude, lng: s.longitude }));
  if(route?.path?.approved) route.path.segments.slice(1).forEach(s=>{const p=s.geometry?.coordinates[0];if(p)markers.push({lat:p[1],lng:p[0],kind:'terminal',vehicleType:s.type,title:'Transfer: '+(s.transfer_terminal_name||s.transfer_terminal_id),href:'/terminals/'+s.transfer_terminal_id});});
  return { markers, path: route?.path?.approved ? [] : path, roadSegments:route?.path?.approved ? route.path.segments : [] };
}
