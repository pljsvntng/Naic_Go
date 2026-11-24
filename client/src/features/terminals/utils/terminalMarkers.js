export function terminalMarker(t, vehicleTypes = []) {
  const types = (t.vehicle_types || t.vehicle_type_ids?.map((id) => vehicleTypes.find((type) => type.id === id)?.code) || []).filter(Boolean);
  const profile = t.research || t;
  return { id: t.id, lat: t.latitude, lng: t.longitude, kind: 'terminal', title: t.name,
    vehicleType: types.length === 1 ? types[0] : types.length > 1 ? 'combined' : undefined, vehicleTypes: types,
    verificationStatus: t.verification_status, verifiedAt: t.verified_at, coordinateStatus: profile.coordinate_status,
    associations: t.associations?.map(({ name, acronym }) => acronym ? `${name} (${acronym})` : name),
    status: t.status, publicationStatus: profile.publication_status,
    address: t.address, barangay: t.barangay, landmark: profile.landmark,
    operatingHours:t.operating_hours || 'Operating hours not documented.',
    routesText: t.documented_routes?.map((r) => `${r.code}${r.verification_status !== 'verified' ? ' (unverified)' : ''}`).join(', '), destinations: t.destinations,
    fareText: t.published_fares?.length ? t.published_fares.map((fare) => `${fare.code}: ${fare.label}. Source: ${fare.source}${fare.effective_date ? `. Effective: ${fare.effective_date}` : ''}`).join('; ') : t.official_fare_label || 'Official fare not yet available.',
    href: profile.publication_status === 'published' && !['inactive','archived'].includes(t.status) ? `/terminals/${t.id}` : undefined };
}
