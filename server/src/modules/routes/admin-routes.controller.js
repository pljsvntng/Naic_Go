const { query, transaction } = require('../../config/db');
const { ApiError, asyncHandler, ok, created, paginate, pageMeta, likeTerm, sortClause } = require('../../shared/utils/http');
const { audit } = require('../../shared/utils/audit');
const { publicTerminalSql, inNaicArea } = require('../terminals/terminal-policy');
const { normalizeName } = require('../terminals/terminal.service');
const routeService = require('./route.service');

const { pick, getOr404 } = require('../../shared/utils/records');

/* ================================= Routes ================================ */

const { validatePath } = require('./route-path.service');
const ROUTE_FIELDS = ['code', 'name', 'origin', 'destination', 'vehicle_type_id', 'distance_km', 'description',
  'requires_transfer', 'transfer_notes', 'status', 'verification_status', 'verified_at', 'operator_id', 'operating_hours', 'source_reference', 'destination_scope', 'is_demo'];

exports.listRoutes = asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = paginate(req, 20);
  const where = ['1=1'];
  const params = [];
  if (req.query.q) { const l = likeTerm(req.query.q); where.push('(r.code LIKE ? OR r.name LIKE ? OR r.origin LIKE ? OR r.destination LIKE ?)'); params.push(l, l, l, l); }
  if (req.query.status) { where.push('r.status = ?'); params.push(req.query.status); }
  if (req.query.type) { where.push('vt.code = ?'); params.push(req.query.type); }
  const order = sortClause(req, { code: 'r.code', name: 'r.name', updated: 'r.updated_at' }, 'code');
  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM routes r JOIN vehicle_types vt ON vt.id = r.vehicle_type_id WHERE ${where.join(' AND ')}`, params);
  const rows = await query(
    `SELECT r.*, vt.code AS vehicle_type,
            (SELECT COUNT(*) FROM route_stops s WHERE s.route_id = r.id) AS stop_count,
            (SELECT COUNT(*) FROM fares f WHERE f.route_id = r.id AND f.is_current = 1) AS current_fares
       FROM routes r JOIN vehicle_types vt ON vt.id = r.vehicle_type_id
      WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`, [...params, pageSize, offset]);
  ok(res, rows.map((r) => ({ ...r, is_demo: Boolean(r.is_demo), requires_transfer: Boolean(r.requires_transfer) })), pageMeta(page, pageSize, total));
});

exports.getRoute = asyncHandler(async (req, res) => {
  const [route] = await routeService.loadRoutes({ ids: [req.params.id], includeInactive: true });
  if (!route) throw ApiError.notFound('Route not found.');
  const alts = await query('SELECT alternative_route_id FROM route_alternatives WHERE route_id = ?', [route.id]);
  ok(res, { ...route, alternative_route_ids: alts.map((a) => a.alternative_route_id) });
});

async function prepareRoute(body, before, conn) {
  const b={...body,verification_status:body.verification_status||'unverified'};
  const [vehicle] = await query('SELECT code FROM vehicle_types WHERE id=?', [b.vehicle_type_id], conn);
  const prefix = { bus:'BUS', jeepney:'JEEP', tricycle:'TRI' }[vehicle?.code];
  if (!prefix) throw ApiError.badRequest('Select a valid transportation type.');
  b.code = b.code || before?.code || prefix + '-' + require('node:crypto').randomUUID().slice(0,18).toUpperCase();
  b.is_demo = b.verification_status === 'demo' ? 1 : 0;
  const stops = b.stops || [];
  if (!before && b.verification_status !== 'demo' && !stops[0]?.terminal_id) throw new ApiError(422, 'Select an existing Naic origin terminal.');
  for (const stop of stops) {
    if ((stop.latitude == null) !== (stop.longitude == null)) throw new ApiError(422, 'Enter both coordinates for a stop or leave both blank.');
    if (stop.terminal_id && !(await query('SELECT id FROM terminals WHERE id=?', [stop.terminal_id], conn)).length) throw ApiError.badRequest('Select an existing terminal for the stop.');
  }
  const first = stops[0], last = stops.at(-1);
  if (first?.terminal_id) {
    const [origin] = await query('SELECT id,name FROM terminals WHERE id=? FOR UPDATE', [first.terminal_id], conn);
    if (normalizeName(origin.name) !== normalizeName(b.origin)) throw new ApiError(422, 'The first stop must match the selected origin terminal.');
    const rows = await query(`SELECT r.id,r.destination,r.operator_id FROM routes r JOIN route_terminals rt ON rt.route_id=r.id
      WHERE rt.terminal_id=? AND rt.role='origin' AND r.vehicle_type_id=? AND r.id<>? AND r.status<>'archived' FOR UPDATE`, [first.terminal_id, b.vehicle_type_id, before?.id || 0], conn);
    if (rows.some((row) => normalizeName(row.destination) === normalizeName(b.destination) && (!row.operator_id || !b.operator_id || row.operator_id === b.operator_id))) {
      throw new ApiError(409, 'A route with this origin, destination and transportation type already exists. Review the existing route.');
    }
  }
  if (last?.latitude != null && last?.longitude != null) b.destination_scope = inNaicArea(last) ? 'within_naic' : 'outside_naic';
  if (b.destination_scope === 'outside_naic' && last?.terminal_id) throw new ApiError(422, 'An external destination must be saved as an endpoint without a Naic terminal link.');
  if (b.operator_id != null) {
    const [operator] = await query('SELECT id,organization_type FROM transport_operators WHERE id=?', [b.operator_id], conn);
    if (!operator || (operator.organization_type === 'toda' && vehicle.code !== 'tricycle')) throw ApiError.badRequest('Select an operator or association that matches the route type.');
  }
  b.source_reference = b.source_reference || b.path?.evidence_reference || before?.source_reference || null;
  if (b.status === 'active' && !['verified','demo'].includes(b.verification_status)) throw new ApiError(422, 'Review and verify the route before activating it.');
  const verified=b.verification_status==='verified';
  if(verified && (!b.verified_at || b.verified_at>new Date().toISOString().slice(0,10))) throw ApiError.badRequest('Explicit verification needs a valid review date.');
  if(!verified) b.verified_at=null;
  b.path=validatePath(b.path || {segments:[]},verified);
  if(verified) {
    const {point,lineDistance}=require('./route-path.service');
    const segments=b.path.segments;
    if(stops.length<2 || !point([first.longitude,first.latitude]) || !point([last.longitude,last.latitude])) throw ApiError.badRequest('Verified routes need confirmed origin and destination coordinates.');
    if(!first.terminal_id) throw ApiError.badRequest('Select the existing Naic origin terminal.');
    const [origin]=await query('SELECT t.id,t.latitude,t.longitude FROM terminals t JOIN terminal_vehicle_types tvt ON tvt.terminal_id=t.id WHERE t.id=? AND tvt.vehicle_type_id=? AND '+publicTerminalSql('t'),[first.terminal_id,b.vehicle_type_id],conn);
    if(!origin) throw ApiError.badRequest('Select a published Naic origin terminal that supports the route vehicle type.');
    if (first.is_boarding === false || last.is_dropoff === false || lineDistance([[origin.longitude,origin.latitude],[first.longitude,first.latitude]]) > .25) {
      throw new ApiError(422, 'The route must start at the linked terminal boarding area and end at a drop-off point.');
    }
    if(lineDistance([[first.longitude,first.latitude],segments[0].geometry.coordinates[0]])>.25 || lineDistance([[last.longitude,last.latitude],segments.at(-1).geometry.coordinates.at(-1)])>.25) throw ApiError.badRequest('Road trace endpoints must match the saved boarding and drop-off coordinates.');
    if(segments.length>1 && !b.requires_transfer) throw ApiError.badRequest('Mark the journey as requiring a transfer when using multiple segments.');
  }
  b.distance_km=b.path.approved ? b.path.distance_km : null;
  if(b.requires_transfer && verified && b.path.segments.length<2) throw ApiError.badRequest('Transfer routes require at least two reviewed segments.');
  for(const segment of b.path.segments) if(segment.transfer_terminal_id) {
    const [terminal]=await query('SELECT id,name,latitude,longitude,verification_status FROM terminals WHERE id=?',[segment.transfer_terminal_id]);
    if(!terminal) throw ApiError.badRequest('Transfer terminal does not exist.');
    segment.transfer_terminal_name=terminal.name;
    if(verified && (terminal.verification_status!=='verified' || terminal.latitude==null || terminal.longitude==null)) throw ApiError.badRequest('Transfer terminals need verified boarding coordinates.');
    if(verified && require('./route-path.service').lineDistance([[terminal.longitude,terminal.latitude],segment.geometry.coordinates[0]])>.25) throw ApiError.badRequest('The segment must start at its selected transfer terminal.');
  }
  return b;
}
async function writeRouteChildren(conn, routeId, b) {
  await query('INSERT INTO route_paths (route_id,segments,evidence_reference,approved,distance_km,reviewed_by) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE segments=VALUES(segments),evidence_reference=VALUES(evidence_reference),approved=VALUES(approved),distance_km=VALUES(distance_km),reviewed_by=VALUES(reviewed_by)',[routeId,JSON.stringify(b.path.segments),b.path.evidence_reference,b.path.approved?1:0,b.path.distance_km,b.path.approved?b.path.reviewed_by:null],conn);

  if (Array.isArray(b.stops)) {
    await query('DELETE FROM route_stops WHERE route_id = ?', [routeId], conn);
    let order = 1;
    for (const s of b.stops) {
      await query(
        `INSERT INTO route_stops (route_id, stop_order, name, terminal_id, latitude, longitude, is_boarding, is_dropoff, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [routeId, order++, s.name, s.terminal_id || null, s.latitude ?? null, s.longitude ?? null,
         s.is_boarding === false ? 0 : 1, s.is_dropoff === false ? 0 : 1, s.notes || null], conn);
    }
  }
  if (Array.isArray(b.terminals)) {
    await query('DELETE FROM route_terminals WHERE route_id = ?', [routeId], conn);
    const seen = new Set();
    for (const t of b.terminals) {
      if (seen.has(t.terminal_id)) continue;
      seen.add(t.terminal_id);
      await query('INSERT INTO route_terminals (route_id, terminal_id, role) VALUES (?, ?, ?)', [routeId, t.terminal_id, t.role], conn);
    }
  }
  if (Array.isArray(b.alternative_route_ids)) {
    await query('DELETE FROM route_alternatives WHERE route_id = ?', [routeId], conn);
    for (const alt of new Set(b.alternative_route_ids)) {
      if (Number(alt) === Number(routeId)) continue;
      await query('INSERT INTO route_alternatives (route_id, alternative_route_id) VALUES (?, ?)', [routeId, alt], conn);
    }
  }
}

exports.createRoute = asyncHandler(async (req, res) => {
  let b;
  const id = await transaction(async (conn) => {
    b = await prepareRoute(req.body, null, conn);
    b.path.reviewed_by=req.user.id;
    const { cols, vals } = pick(b, ROUTE_FIELDS);
    const r = await query(`INSERT INTO routes SET ${cols.join(', ')}`, vals, conn);
    await writeRouteChildren(conn, r.insertId, b);
    return r.insertId;
  });
  await audit(req, 'route.created', 'route', id, { code: b.code, name: b.name, stops: (b.stops || []).length });
  created(res, { id });
});

exports.updateRoute = asyncHandler(async (req, res) => {
  const before = await getOr404('routes', req.params.id, 'Route');
  let b;
  await transaction(async (conn) => {
    b = await prepareRoute(req.body, before, conn);
    b.path.reviewed_by=req.user.id;
    const { cols, vals } = pick(b, ROUTE_FIELDS);
    if (cols.length) await query(`UPDATE routes SET ${cols.join(', ')} WHERE id = ?`, [...vals, before.id], conn);
    await query(`UPDATE route_fare_rules SET approved_by=NULL${Array.isArray(b.stops) ? ', origin_stop_id=NULL, destination_stop_id=NULL' : ''} WHERE route_id=?`, [before.id], conn);
    await writeRouteChildren(conn, before.id, b);
  });
  await audit(req, 'route.updated', 'route', before.id, {
    before: { code: before.code, name: before.name, origin: before.origin, destination: before.destination, status: before.status },
    changes: { ...b, stops: b.stops ? `${b.stops.length} stops` : undefined },
  });
  ok(res, { id: before.id });
});

exports.setRouteStatus = asyncHandler(async (req, res) => {
  const r = await getOr404('routes', req.params.id, 'Route');
  const status = req.body.status;
  if (!['active', 'inactive', 'suspended', 'archived'].includes(status)) throw ApiError.badRequest('Invalid status.');
  if (status === 'active' && !['verified','demo'].includes(r.verification_status)) throw new ApiError(422, 'Review and verify the route before activating it.');
  await query('UPDATE routes SET status = ? WHERE id = ?', [status, r.id]);
  await audit(req, 'route.status_changed', 'route', r.id, { from: r.status, to: status });
  ok(res, { id: r.id, status });
});
