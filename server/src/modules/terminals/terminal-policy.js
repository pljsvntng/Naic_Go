const { ApiError } = require('../../shared/utils/http');

const ROAD_ACCESS = ['direct_main_road', 'accessible_main_road'];
const usableCoordinates = (t) => t.latitude != null && t.longitude != null && t.latitude !== '' && t.longitude !== ''
  && Number.isFinite(Number(t.latitude)) && Number.isFinite(Number(t.longitude))
  && Math.abs(Number(t.latitude)) <= 90 && Math.abs(Number(t.longitude)) <= 180;
// Coarse typo/swapped-coordinate guard, NOT evidence of municipal jurisdiction.
const inNaicArea = (t) => usableCoordinates(t) && Number(t.latitude) >= 14.15 && Number(t.latitude) <= 14.45
  && Number(t.longitude) >= 120.60 && Number(t.longitude) <= 120.95;
const publicationStatus = (value) => ({ review: 'draft', approved: 'published', withheld: 'unpublished' }[value] || value);

function publicationIssues(terminal, profile) {
  const issues = [];
  if (terminal.is_demo || terminal.verification_status === 'demo') issues.push('Demonstration data');
  if (['inactive', 'archived'].includes(terminal.status)) issues.push('Operational status is inactive or archived');
  if (!inNaicArea(terminal)) issues.push('Missing, invalid or outside-area coordinates');
  if (profile?.municipality !== 'Naic' || profile?.jurisdiction_status !== 'documented_naic') issues.push('Naic jurisdiction evidence needs review');
  if (!ROAD_ACCESS.includes(profile?.road_access)) issues.push('Main-road access needs review');
  if (!['map_supported', 'field_confirmed', 'approximate'].includes(profile?.coordinate_status)) issues.push('Coordinate source needs review');
  if (!['terminal_facility', 'loading_point'].includes(profile?.category)) issues.push('Terminal or loading-point classification needs review');
  if (!profile?.scope_evidence || profile.scope_evidence.trim().length < 10) issues.push('Scope evidence is missing');
  if (!profile?.source_url && !terminal.verification_source) issues.push('Location evidence reference is missing');
  if (profile?.identity_status === 'needs_review') issues.push('Possible duplicate or physical identity needs review');
  return issues;
}

function publicTerminalSql(alias = 't') {
  // Alias is supplied only by source code, never by an HTTP parameter.
  if (!/^[a-z]+$/.test(alias)) throw Error('Invalid SQL alias');
  return `${alias}.status IN ('active','unknown') AND ${alias}.verification_status <> 'demo' AND ${alias}.is_demo = 0
    AND EXISTS (SELECT 1 FROM terminal_research_profiles pub WHERE pub.terminal_id = ${alias}.id
      AND pub.municipality = 'Naic' AND pub.jurisdiction_status = 'documented_naic'
      AND pub.road_access IN ('direct_main_road','accessible_main_road')
      AND pub.publication_status = 'published' AND pub.coordinate_status IN ('map_supported','field_confirmed','approximate')
      AND pub.identity_status = 'distinct' AND (NULLIF(TRIM(pub.source_url),'') IS NOT NULL OR NULLIF(TRIM(${alias}.verification_source),'') IS NOT NULL)
      AND pub.category IN ('terminal_facility','loading_point') AND CHAR_LENGTH(TRIM(pub.scope_evidence)) >= 10)
    AND ${alias}.latitude BETWEEN 14.15 AND 14.45 AND ${alias}.longitude BETWEEN 120.60 AND 120.95
    AND EXISTS (SELECT 1 FROM terminal_vehicle_types public_types JOIN vehicle_types public_vt ON public_vt.id = public_types.vehicle_type_id
      WHERE public_types.terminal_id = ${alias}.id AND public_vt.code IN ('tricycle','jeepney','bus'))`;
}

function canPublish(terminal, profile) {
  return publicationIssues(terminal, profile).length === 0;
}

function assertPublication(terminal, profile) {
  if (publicationStatus(profile.publication_status) === 'published' && !canPublish(terminal, profile)) {
    throw new ApiError(422, 'Review Naic jurisdiction, main-road access, category, location and evidence before approving publication.',
      [{ field: 'research.publication_status', message: publicationIssues(terminal, profile).join('; ') }]);
  }
}

module.exports = { publicTerminalSql, usableCoordinates, inNaicArea, publicationStatus, publicationIssues, canPublish, assertPublication };
