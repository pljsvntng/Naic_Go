const { query, transaction } = require('../../config/db');
const { ApiError, asyncHandler, ok, created, paginate, pageMeta, likeTerm } = require('../../shared/utils/http');
const { audit } = require('../../shared/utils/audit');
const routeService = require('../routes/route.service');

const { pick } = require('../../shared/utils/records');

/* ================================= Fares ================================= */

const FARE_FIELDS = ['route_id', 'passenger_category', 'service_type', 'fare_type', 'amount_min', 'amount_max', 'effective_date',
  'source', 'verification_status', 'verified_at', 'is_current', 'notes'];

function normalizeFare(b) {
  const out = { ...b };
  if (out.fare_type === 'fixed') out.amount_max = out.amount_min;
  if (out.fare_type === 'requires_confirmation') {
    Object.assign(out, { amount_min: null, amount_max: null, is_current: false, verification_status: 'unverified' });
  }
  if (out.verification_status !== 'verified') out.verified_at = null;
  return out;
}

async function lockRoute(conn, id) {
  const [route] = await query('SELECT r.id,r.is_demo,vt.code FROM routes r JOIN vehicle_types vt ON vt.id=r.vehicle_type_id WHERE r.id=? FOR UPDATE', [id], conn);
  if (!route) throw ApiError.notFound('Route not found.');
  return route;
}

async function applyPublication(conn, route, fare, excludeId = 0) {
  if (fare.service_type !== 'standard' && route.code !== 'tricycle') throw ApiError.badRequest('Shared and special fares apply to tricycle routes.');
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', dateStyle: 'short' }).format(new Date());
  if (fare.verification_status === 'verified' && (!fare.source?.trim() || !fare.verified_at || fare.verified_at > today || !fare.effective_date)) {
    throw new ApiError(422, 'Verified fares require a source, an effective date, and a valid verification date.');
  }
  if (!fare.is_current) return;
  if (!(route.is_demo && fare.verification_status === 'demo')
    && (route.is_demo || fare.verification_status !== 'verified' || fare.effective_date > today)) {
    throw new ApiError(422, 'Only verified fares already in effect can be published.');
  }
  await query('UPDATE fares SET is_current = 0 WHERE route_id = ? AND passenger_category = ? AND service_type = ? AND is_current = 1 AND id <> ?',
    [route.id, fare.passenger_category, fare.service_type, excludeId], conn);
}

exports.listFares = asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = paginate(req, 25);
  const where = ['1=1'];
  const params = [];
  if (req.query.route_id) { where.push('f.route_id = ?'); params.push(parseInt(req.query.route_id, 10) || 0); }
  if (req.query.current === 'true') where.push('f.is_current = 1');
  if (req.query.current === 'false') where.push('f.is_current = 0');
  if (req.query.verification) { where.push('f.verification_status = ?'); params.push(req.query.verification); }
  if (req.query.q) { const l = likeTerm(req.query.q); where.push('(r.code LIKE ? OR r.name LIKE ?)'); params.push(l, l); }
  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM fares f JOIN routes r ON r.id = f.route_id WHERE ${where.join(' AND ')}`, params);
  const rows = await query(
    `SELECT f.*, r.code AS route_code, r.name AS route_name, vt.code AS vehicle_type, u.full_name AS created_by_name,
            (f.verified_at IS NULL OR f.verified_at < DATE_SUB(CURDATE(), INTERVAL 6 MONTH)) AS needs_reverification
       FROM fares f JOIN routes r ON r.id = f.route_id JOIN vehicle_types vt ON vt.id = r.vehicle_type_id
       LEFT JOIN users u ON u.id = f.created_by
      WHERE ${where.join(' AND ')}
      ORDER BY r.code, f.passenger_category, f.service_type, f.is_current DESC, f.effective_date DESC LIMIT ? OFFSET ?`, [...params, pageSize, offset]);
  ok(res, rows.map((f) => ({ ...f, is_current: Boolean(f.is_current), needs_reverification: Boolean(f.needs_reverification), label: routeService.fareLabel(f) })),
    pageMeta(page, pageSize, total));
});

exports.createFare = asyncHandler(async (req, res) => {
  const b = normalizeFare({ passenger_category: 'regular', service_type: 'standard', verification_status: 'unverified', is_current: false, ...req.body });
  const id = await transaction(async (conn) => {
    const route = await lockRoute(conn, b.route_id);
    await applyPublication(conn, route, b);
    const { cols, vals } = pick(b, FARE_FIELDS);
    cols.push('created_by = ?'); vals.push(req.user.id);
    const r = await query(`INSERT INTO fares SET ${cols.join(', ')}`, vals, conn);
    return r.insertId;
  });
  await audit(req, 'fare.created', 'fare', id, { route_id: b.route_id, category: b.passenger_category, type: b.fare_type, min: b.amount_min, max: b.amount_max });
  created(res, { id });
});

exports.updateFare = asyncHandler(async (req, res) => {
  const { before, b } = await transaction(async (conn) => {
    const [record] = await query('SELECT route_id FROM fares WHERE id=?', [req.params.id], conn);
    if (!record) throw ApiError.notFound('Fare not found.');
    if (record.route_id !== req.body.route_id) throw new ApiError(422, 'The route of an existing fare cannot be changed.');
    const route = await lockRoute(conn, record.route_id);
    const [before] = await query('SELECT * FROM fares WHERE id=? FOR UPDATE', [req.params.id], conn);
    const b = normalizeFare({ ...before, ...req.body });
    await applyPublication(conn, route, b, before.id);
    const { cols, vals } = pick(b, FARE_FIELDS.filter((field) => field !== 'route_id'));
    await query(`UPDATE fares SET ${cols.join(', ')} WHERE id = ?`, [...vals, before.id], conn);
    return { before, b };
  });
  await audit(req, 'fare.updated', 'fare', before.id, {
    before: { type: before.fare_type, min: before.amount_min, max: before.amount_max, is_current: before.is_current },
    after: { type: b.fare_type, min: b.amount_min, max: b.amount_max, is_current: b.is_current },
  });
  ok(res, { id: before.id });
});
