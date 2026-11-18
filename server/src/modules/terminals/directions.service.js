const env = require('../../config/env');
const { ApiError } = require('../../shared/utils/http');

const ROUTING_URL = 'https://api.openrouteservice.org/v2/directions/foot-walking/geojson';
const validPoint = (latitude, longitude) => latitude !== null && longitude !== null && latitude !== '' && longitude !== ''
  && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude))
  && Math.abs(Number(latitude)) <= 90 && Math.abs(Number(longitude)) <= 180;
const nonnegative = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0;

async function walkingDirections(start, terminal, { apiKey = env.routing.apiKey, fetchRoute = fetch } = {}) {
  if (!validPoint(start.latitude, start.longitude)) throw ApiError.badRequest('Select a valid starting location.');
  if (!validPoint(terminal.latitude, terminal.longitude) || terminal.verification_status !== 'verified' || Boolean(terminal.is_demo)) {
    throw ApiError.badRequest('Walking directions need a verified terminal location.');
  }
  if (!apiKey) throw new ApiError(503, 'Walking directions are not enabled yet. You can open Google Maps instead.');
  let response;
  try {
    response = await fetchRoute(ROUTING_URL, {
      method: 'POST', headers: { Authorization: apiKey, 'Content-Type': 'application/json', Accept: 'application/geo+json' },
      body: JSON.stringify({ coordinates: [[Number(start.longitude), Number(start.latitude)], [Number(terminal.longitude), Number(terminal.latitude)]],
        instructions: true, instructions_format: 'text', language: 'en', units: 'm' }),
      signal: AbortSignal.timeout(12000),
    });
  } catch (error) {
    throw new ApiError(error.name === 'TimeoutError' || error.name === 'AbortError' ? 504 : 503,
      'The walking-route service could not respond. Try again or open Google Maps.');
  }
  if (!response.ok) {
    if ([400, 404, 413, 422].includes(response.status)) throw new ApiError(422, 'No walking route was found for these locations. Try a nearby street or open Google Maps.');
    if (response.status === 429) throw new ApiError(503, 'Walking directions have reached their usage limit. Please try later or open Google Maps.');
    throw new ApiError(503, 'Walking directions are temporarily unavailable. You can open Google Maps instead.');
  }
  let feature;
  try { feature = (await response.json()).features?.[0]; } catch { /* Handled below without exposing provider details. */ }
  const coordinates = feature?.geometry?.coordinates;
  const summary = feature?.properties?.summary;
  if (feature?.geometry?.type !== 'LineString' || !Array.isArray(coordinates) || coordinates.length < 2
    || !coordinates.every((point) => Array.isArray(point) && typeof point[0] === 'number' && typeof point[1] === 'number' && validPoint(point[1], point[0]))
    || !nonnegative(summary?.distance) || !nonnegative(summary?.duration)) {
    throw new ApiError(502, 'The walking-route service returned an invalid route. Please try again.');
  }
  const segments = Array.isArray(feature.properties.segments) ? feature.properties.segments : [];
  const steps = segments.flatMap((segment) => Array.isArray(segment?.steps) ? segment.steps : [])
    .filter((step) => typeof step.instruction === 'string' && nonnegative(step.distance) && nonnegative(step.duration))
    .map((step) => ({ instruction: step.instruction.slice(0, 500), distance_metres: step.distance, duration_seconds: step.duration }));
  return {
    profile: 'walking', distance_metres: summary.distance, duration_seconds: summary.duration,
    path: coordinates.map(([longitude, latitude]) => ({ lat: Number(latitude), lng: Number(longitude) })), steps,
    attribution: '© openrouteservice | © OpenStreetMap contributors',
    destination: { id: terminal.id, name: terminal.name, lat: Number(terminal.latitude), lng: Number(terminal.longitude) },
  };
}

module.exports = { walkingDirections };
