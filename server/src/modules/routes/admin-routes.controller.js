const { query, transaction } = require('../../config/db');
const { ApiError, asyncHandler, ok, created, paginate, pageMeta, likeTerm, sortClause } = require('../../shared/utils/http');
const { audit } = require('../../shared/utils/audit');
const routeService = require('./route.service');

const { pick, getOr404 } = require('../../shared/utils/records');

/* ================================= Routes ================================ */

const ROUTE_FIELDS = ['code', 'name', 'origin', 'destination', 'vehicle_type_id', 'distance_km', 'description',
  'requires_transfer', 'transfer_notes', 'status', 'verification_status', 'verified_at'];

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

async function writeRouteChildren(conn, routeId, b) {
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
  const b = req.body;
  const id = await transaction(async (conn) => {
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
  const b = req.body;
  await transaction(async (conn) => {
    const { cols, vals } = pick(b, ROUTE_FIELDS);
    if (b.verification_status === 'verified' || b.verification_status === 'unverified') cols.push('is_demo = 0');
    if (cols.length) await query(`UPDATE routes SET ${cols.join(', ')} WHERE id = ?`, [...vals, before.id], conn);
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
  await query('UPDATE routes SET status = ? WHERE id = ?', [status, r.id]);
  await audit(req, 'route.status_changed', 'route', r.id, { from: r.status, to: status });
  ok(res, { id: r.id, status });
});
