const { query } = require('../../config/db');
const availability = require('../vehicles/availability.service');
const { publicTerminalSql } = require('../terminals/terminal-policy');

/**
 * Route data access + search.
 * The dataset for one municipality is small (tens to hundreds of routes), so routes and their
 * stops are loaded once per request and matched in JavaScript, which keeps the matching rules
 * (direction, stop order, transfers) readable and easy to verify for the research team.
 */

const norm = (s) => String(s || '')
  .toLowerCase()
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\(demo[^)]*\)/g, ' ')
  .replace(/\bdemo\b/g, ' ')
  .replace(/[^a-z0-9ñ ]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

/** True if user text matches a place label (either contains the other, or all query words appear). */
function placeMatches(queryText, ...labels) {
  const q = norm(queryText);
  if (!q) return false;
  const words = q.split(' ').filter((w) => w.length > 1);
  return labels.some((label) => {
    const l = norm(label);
    if (!l) return false;
    if (l.includes(q) || (q.length >= 4 && q.includes(l))) return true;
    return words.length > 0 && words.every((w) => l.includes(w));
  });
}

const { publicFareSql } = require('../fares/fare-publication');

function publicRouteSql(alias = 'r') {
  if (!/^[a-z_]+$/.test(alias)) throw new Error('Invalid SQL alias');
  return `${alias}.status = 'active' AND ${alias}.is_demo = 0
    AND EXISTS (SELECT 1 FROM vehicle_types active_type WHERE active_type.id=${alias}.vehicle_type_id AND active_type.is_active=1)
    AND EXISTS (SELECT 1 FROM route_stops boarding JOIN terminals boarding_terminal ON boarding_terminal.id=boarding.terminal_id
      JOIN terminal_vehicle_types boarding_type ON boarding_type.terminal_id=boarding_terminal.id AND boarding_type.vehicle_type_id=${alias}.vehicle_type_id
      WHERE boarding.route_id=${alias}.id AND boarding.stop_order=(SELECT MIN(first_stop.stop_order) FROM route_stops first_stop WHERE first_stop.route_id=${alias}.id)
        AND boarding.is_boarding=1 AND ${publicTerminalSql('boarding_terminal')})
    AND EXISTS (SELECT 1 FROM route_stops dropoff WHERE dropoff.route_id=${alias}.id AND dropoff.is_dropoff=1
      AND dropoff.stop_order>1 AND dropoff.stop_order=(SELECT MAX(last_stop.stop_order) FROM route_stops last_stop WHERE last_stop.route_id=${alias}.id)
      AND dropoff.latitude BETWEEN -90 AND 90 AND dropoff.longitude BETWEEN -180 AND 180)`;
}

function fareLabel(f) {
  if (!f || f.fare_type === 'requires_confirmation') return 'Fare information unavailable.';
  if (f.fare_type !== 'range') return `₱${Number(f.amount_min).toFixed(2)}${f.fare_type === 'minimum' ? ' minimum' : f.fare_type === 'distance' ? ' · full route' : f.fare_type === 'stop_to_stop' ? ' · selected stops' : ''}`;
  return `₱${Number(f.amount_min).toFixed(2)} – ₱${Number(f.amount_max).toFixed(2)}`;
}

/** Load active routes (optionally filtered) with stops, terminals and current fares. */
async function loadRoutes({ type, terminalId, ids, includeInactive = false } = {}) {
  const where = [];
  const params = [];
  if (!includeInactive) where.push(publicRouteSql());
  if (type) { where.push('vt.code = ?'); params.push(type); }
  if (ids) { where.push('r.id IN (?)'); params.push(ids.length ? ids : [0]); }
  if (terminalId) {
    if (!includeInactive) {
      where.push(`EXISTS (SELECT 1 FROM terminals pt WHERE pt.id=? AND ${publicTerminalSql('pt')})`);
      params.push(terminalId);
    }
    where.push(`(EXISTS (SELECT 1 FROM route_terminals rt WHERE rt.route_id = r.id AND rt.terminal_id = ?)
               OR EXISTS (SELECT 1 FROM route_stops rs WHERE rs.route_id = r.id AND rs.terminal_id = ?))`);
    params.push(terminalId, terminalId);
  }
  const routes = await query(
    `SELECT r.id, r.code, r.name, r.origin, r.destination, r.distance_km, r.description, r.requires_transfer,
            r.transfer_notes, o.id AS operator_id, r.operating_hours, r.source_reference, r.destination_scope,
            o.name AS operator_name, o.acronym AS operator_acronym, o.verification_status AS operator_verification, r.status, r.verification_status, r.verified_at, r.is_demo, r.updated_at,
            vt.id AS vehicle_type_id, vt.code AS vehicle_type, vt.name AS vehicle_type_name
       FROM routes r JOIN vehicle_types vt ON vt.id = r.vehicle_type_id LEFT JOIN transport_operators o ON o.id=r.operator_id ${includeInactive ? '' : "AND o.status='active' AND o.verification_status='verified'"}
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY r.code`,
    params
  );
  if (!routes.length) return [];
  const routeIds = routes.map((r) => r.id);

  const [stops, terms, fares] = await Promise.all([
    query(
      `SELECT s.id, s.route_id, s.stop_order, s.name, ${includeInactive ? 's.terminal_id' : 't.id AS terminal_id'}, s.latitude, s.longitude, s.is_boarding, s.is_dropoff, s.notes,
              t.name AS terminal_name, t.address AS terminal_address, t.barangay AS terminal_barangay, p.landmark AS terminal_landmark,t.latitude AS terminal_latitude,t.longitude AS terminal_longitude,
              t.verification_status AS terminal_verification_status,p.coordinate_status AS terminal_coordinate_status,
              CASE WHEN ${includeInactive ? publicTerminalSql('t') : 't.id IS NOT NULL'} THEN 1 ELSE 0 END AS terminal_published
         FROM route_stops s LEFT JOIN terminals t ON t.id = s.terminal_id ${includeInactive ? '' : `AND ${publicTerminalSql('t')}`} LEFT JOIN terminal_research_profiles p ON p.terminal_id=t.id
        WHERE s.route_id IN (?) ORDER BY s.route_id, s.stop_order`, [routeIds]),
    query(
      `SELECT rt.route_id, rt.role, t.id, t.name, t.barangay, t.latitude, t.longitude, t.status, t.verification_status, t.is_demo
         FROM route_terminals rt JOIN terminals t ON t.id = rt.terminal_id
        WHERE rt.route_id IN (?) ${includeInactive ? '' : `AND ${publicTerminalSql('t')}`} ORDER BY FIELD(rt.role,'origin','intermediate','destination'), t.name`, [routeIds]),
    query(
      `SELECT f.id, f.route_id, f.passenger_category, f.service_type, f.fare_type, f.amount_min, f.amount_max, f.effective_date, f.source,
              f.verification_status, f.verified_at, f.notes, f.updated_at
         FROM fares f JOIN routes r ON r.id=f.route_id WHERE f.route_id IN (?) AND ${includeInactive ? 'f.is_current = 1' : publicFareSql()}
        ORDER BY FIELD(passenger_category,'regular','student','senior_pwd')`, [routeIds]),
  ]);

  const paths=await query('SELECT * FROM route_paths WHERE route_id IN (?)',[routeIds]);
  const byRoute = (rows) => rows.reduce((m, r) => ((m[r.route_id] ||= []).push(r), m), {});
  const s = byRoute(stops), t = byRoute(terms), f = byRoute(fares);
  return routes.map((r) => {
    const routeFares = (f[r.id] || []).map((x) => ({ ...x, label: fareLabel(x) }));
    const regular = routeFares.find((x) => x.passenger_category === 'regular' && x.service_type !== 'special') || null;
    const lastUpdate = [r.updated_at, ...routeFares.map((x) => x.updated_at)].filter(Boolean).sort().pop();
    return {
      ...r,
      path: (()=>{const p=paths.find((p)=>p.route_id===r.id); if(!p) return null;
        const segments=typeof p.segments==='string'?JSON.parse(p.segments):p.segments;
        if (includeInactive) return { ...p, segments, approved: Boolean(p.approved) };
        if (p.needs_recalculation) return { needs_recalculation:true,segments:[],approved:false };
        if (!segments.length || !segments.every(s=>s.geometry)) return null;
        const timed=segments.length>0 && segments.every(s=>typeof s.duration_seconds==='number' && Number.isFinite(s.duration_seconds) && s.duration_seconds>=0 && s.duration_basis==='routing_estimate');
        return { approved: Boolean(p.approved), generated: !p.approved, distance_km: p.distance_km,duration_seconds:timed?segments.reduce((sum,s)=>sum+s.duration_seconds,0):null,duration_basis:timed?'routing_estimate':null,segments: segments.map(({ type, geometry, road_reviewed, transfer_terminal_id, transfer_terminal_name }) => (
          { type, geometry, road_reviewed, transfer_terminal_id, transfer_terminal_name }
        )) };})(),
      requires_transfer: Boolean(r.requires_transfer),
      is_demo: Boolean(r.is_demo),
      stops: s[r.id] || [],
      terminals: t[r.id] || [],
      fares: routeFares,
      fare: regular,
      fare_label: fareLabel(regular),
      last_updated: lastUpdate,
    };
  });
}

/** Index of the first stop matching `from` and last stop matching `to`. Origin/destination text also count. */
function locate(route, text, mode) {
  const stops = route.stops;
  if (mode === 'from') {
    if (placeMatches(text, route.origin) && (!stops[0] || stops[0].is_boarding)) return { order: stops[0]?.stop_order ?? 0, stop: stops[0] || { name: route.origin } };
    if (placeMatches(text,route.name)) return {order:stops[0]?.stop_order ?? 0,stop:stops[0] || {name:route.origin}};
    const st = stops.find((x) => x.is_boarding && placeMatches(text, x.name, x.terminal_name, x.terminal_address, x.terminal_barangay, x.terminal_landmark));
    return st ? { order: st.stop_order, stop: st } : null;
  }
  if (placeMatches(text, route.destination) && (!stops.length || stops.at(-1).is_dropoff)) {
    const last = stops[stops.length - 1];
    return { order: last?.stop_order ?? 1e6, stop: last || { name: route.destination } };
  }
  const st = [...stops].reverse().find((x) => x.is_dropoff && placeMatches(text, x.name, x.terminal_name, x.terminal_address, x.terminal_barangay, x.terminal_landmark));
  return st ? { order: st.stop_order, stop: st } : null;
}

const stopKey = (s) => (s.terminal_id ? `t:${s.terminal_id}` : `n:${norm(s.name)}`);

/**
 * Search documented routes.
 * - Direct routes: `from` occurs before `to` along the documented stop order.
 * - Connections: two documented routes that share a documented stop/terminal (only when both
 *   inputs are given). These are labelled as connections that require a transfer.
 */
async function search({ from, to, type, terminalId, maxFare, availableOnly }) {
  const routes = await loadRoutes({ type, terminalId });
  const direct = [];
  for (const r of routes) {
    if (!from && to && placeMatches(to,r.name)) {direct.push({...r,match:{kind:r.requires_transfer?'documented_transfer':'direct',boarding:r.origin,dropoff:r.destination}});continue;}
    const a = from ? locate(r, from, 'from') : null;
    const b = to ? locate(r, to, 'to') : null;
    if (from && !a) continue;
    if (to && !b) continue;
    if (a && b && !(a.order < b.order)) continue;
    direct.push({
      ...r,
      match: { kind: r.requires_transfer ? 'documented_transfer' : 'direct',
        boarding: a?.stop?.name || r.origin, dropoff: b?.stop?.name || r.destination },
    });
  }

  let connections = [];
  if (from && to) {
    const all = type || terminalId ? await loadRoutes({}) : routes;
    const firstLegs = all.map((r) => ({ r, a: locate(r, from, 'from') })).filter((x) => x.a);
    const secondLegs = all.map((r) => ({ r, b: locate(r, to, 'to') })).filter((x) => x.b);
    const directIds = new Set(direct.map((d) => d.id));
    for (const { r: r1, a } of firstLegs) {
      for (const { r: r2, b } of secondLegs) {
        if (r1.id === r2.id || directIds.has(r1.id) || directIds.has(r2.id)) continue;
        if (type && r1.vehicle_type !== type && r2.vehicle_type !== type) continue;
        const after = r1.stops.filter((s) => s.is_dropoff && s.stop_order > a.order);
        const before = new Map(r2.stops.filter((s) => s.is_boarding && s.stop_order < b.order).map((s) => [stopKey(s), s]));
        const shared = after.find((s) => before.has(stopKey(s)));
        if (!shared) continue;
        connections.push({
          kind: 'connection',
          transfer_at: shared.terminal_name || shared.name,
          legs: [
            { ...r1, match: { boarding: a.stop.name, dropoff: shared.name } },
            { ...r2, match: { boarding: before.get(stopKey(shared)).name, dropoff: b.stop.name } },
          ],
        });
        if (connections.length >= 6) break;
      }
      if (connections.length >= 6) break;
    }
  }

  // Attach driver-reported availability.
  const ids = [...new Set([...direct.map((r) => r.id), ...connections.flatMap((c) => c.legs.map((l) => l.id))])];
  const avail = await availability.byRoutes(ids);
  const withAvail = (r) => ({ ...r, availability: avail.get(r.id) });
  let results = direct.map(withAvail);
  connections = connections.map((c) => ({ ...c, legs: c.legs.map(withAvail) }));

  if (maxFare) {
    results = results.filter((r) => r.fare && r.fare.fare_type !== 'requires_confirmation' && Number(r.fare.amount_min) <= maxFare);
  }
  if (availableOnly) {
    results = results.filter((r) => r.availability && r.availability.available > 0);
  }
  results.sort((x, y) => (x.match.kind === 'direct' ? 0 : 1) - (y.match.kind === 'direct' ? 0 : 1)
    || (Number(x.fare?.amount_min) || 9999) - (Number(y.fare?.amount_min) || 9999));

  return { results, connections };
}

/** Published, verified, unresolved, and non-expired obstruction notices affecting the given routes. */
async function activeObstructions(routeIds) {
  if (!routeIds.length) return [];
  return query(
    `SELECT id, title, location_description, latitude, longitude, description, affected_route_id,
            category, reported_at, starts_at, expires_at,
            verification_status, resolution_status, is_demo, updated_at
       FROM road_obstruction_reports
      WHERE is_published = 1 AND is_demo = 0 AND verification_status = 'verified' AND resolution_status = 'active'
        AND (starts_at IS NULL OR starts_at <= NOW())
        AND (expires_at IS NULL OR expires_at > NOW())
        AND affected_route_id IN (?)
      ORDER BY reported_at DESC`,
    [routeIds]
  );
}

/** Documented alternatives for a route. */
async function alternatives(routeId) {
  const rows = await query('SELECT alternative_route_id, notes FROM route_alternatives WHERE route_id = ?', [routeId]);
  if (!rows.length) return [];
  const alts = await loadRoutes({ ids: rows.map((r) => r.alternative_route_id) });
  const avail = await availability.byRoutes(alts.map((a) => a.id));
  const obstr = await activeObstructions(alts.map((a) => a.id));
  return alts.map((a) => ({
    ...a,
    alternative_notes: rows.find((r) => r.alternative_route_id === a.id)?.notes || null,
    availability: avail.get(a.id),
    obstructions: obstr.filter((o) => o.affected_route_id === a.id),
  }));
}

module.exports = { loadRoutes, search, alternatives, activeObstructions, fareLabel, placeMatches, norm, publicRouteSql };
