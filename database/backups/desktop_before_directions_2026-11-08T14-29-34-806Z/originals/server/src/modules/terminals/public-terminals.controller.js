const { query } = require('../../config/db');
const { ApiError, asyncHandler, ok, paginate, pageMeta, likeTerm } = require('../../shared/utils/http');
const routeService = require('../routes/route.service');
const availability = require('../vehicles/availability.service');

const TYPES = ['tricycle', 'jeepney', 'bus'];
const typeParam = (req) => (TYPES.includes(req.query.type) ? req.query.type : undefined);

exports.listTerminals = asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = paginate(req, 24);
  const where = ["t.status = 'active'"];
  const params = [];
  if (req.query.q) {
    where.push('(t.name LIKE ? OR t.address LIKE ? OR t.barangay LIKE ?)');
    const l = likeTerm(req.query.q); params.push(l, l, l);
  }
  const type = typeParam(req);
  if (type) {
    where.push('EXISTS (SELECT 1 FROM terminal_vehicle_types x JOIN vehicle_types y ON y.id = x.vehicle_type_id WHERE x.terminal_id = t.id AND y.code = ?)');
    params.push(type);
  }
  const sorts = { name: 't.name ASC', updated: 't.updated_at DESC', routes: 'route_count DESC, t.name ASC', verified: 't.verified_at DESC, t.name ASC' };
  const order = sorts[req.query.sort] || sorts.name;
  const whereSql = where.join(' AND ');
  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM terminals t WHERE ${whereSql}`, params);
  const rows = await query(
    `SELECT t.id, t.name, t.address, t.barangay, t.latitude, t.longitude, t.operating_hours,
            t.verification_status, t.verified_at, t.is_demo, t.updated_at,
            (SELECT GROUP_CONCAT(vt.code ORDER BY vt.id) FROM terminal_vehicle_types tvt
               JOIN vehicle_types vt ON vt.id = tvt.vehicle_type_id WHERE tvt.terminal_id = t.id) AS vehicle_types,
            (SELECT COUNT(DISTINCT r.id) FROM routes r
               WHERE r.status = 'active' AND (EXISTS (SELECT 1 FROM route_terminals rt WHERE rt.route_id = r.id AND rt.terminal_id = t.id)
                  OR EXISTS (SELECT 1 FROM route_stops rs WHERE rs.route_id = r.id AND rs.terminal_id = t.id))) AS route_count
       FROM terminals t WHERE ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );
  ok(res, rows.map((t) => ({ ...t, is_demo: Boolean(t.is_demo), vehicle_types: t.vehicle_types ? t.vehicle_types.split(',') : [] })),
    pageMeta(page, pageSize, total));
});

exports.getTerminal = asyncHandler(async (req, res) => {
  const [t] = await query(
    `SELECT id, name, address, barangay, latitude, longitude, description, operating_hours, status,
            verification_status, verified_at, is_demo, updated_at
       FROM terminals WHERE id = ? AND status = 'active'`, [req.params.id]);
  if (!t) throw ApiError.notFound('Terminal not found.');
  const types = await query(
    'SELECT vt.code, vt.name FROM terminal_vehicle_types tvt JOIN vehicle_types vt ON vt.id = tvt.vehicle_type_id WHERE tvt.terminal_id = ? ORDER BY vt.id',
    [t.id]);
  const routes = await routeService.loadRoutes({ terminalId: t.id });
  const avail = await availability.byRoutes(routes.map((r) => r.id));
  const destinations = [...new Set(routes.map((r) => r.destination))];
  const obstructions = await routeService.activeObstructions(routes.map((r) => r.id));
  ok(res, {
    ...t,
    is_demo: Boolean(t.is_demo),
    vehicle_types: types,
    routes: routes.map((r) => ({ ...r, availability: avail.get(r.id) })),
    destinations,
    availability: await availability.byTerminal(t.id),
    obstructions,
  });
});

/* -------------------------------- Routes -------------------------------- */
