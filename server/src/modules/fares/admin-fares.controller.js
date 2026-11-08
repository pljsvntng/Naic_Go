const { query, transaction } = require('../../config/db');
const { asyncHandler, ok, created, paginate, pageMeta, likeTerm } = require('../../shared/utils/http');
const { audit } = require('../../shared/utils/audit');
const routeService = require('../routes/route.service');

const { pick, getOr404 } = require('../../shared/utils/records');

/* ================================= Fares ================================= */

const FARE_FIELDS = ['route_id', 'passenger_category', 'fare_type', 'amount_min', 'amount_max', 'effective_date',
  'source', 'verification_status', 'verified_at', 'is_current', 'notes'];

function normalizeFare(b) {
  const out = { ...b };
  if (out.fare_type === 'fixed') out.amount_max = out.amount_min;
  if (out.fare_type === 'requires_confirmation') { out.amount_min = null; out.amount_max = null; }
  return out;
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
      ORDER BY r.code, f.passenger_category, f.is_current DESC, f.effective_date DESC LIMIT ? OFFSET ?`, [...params, pageSize, offset]);
  ok(res, rows.map((f) => ({ ...f, is_current: Boolean(f.is_current), needs_reverification: Boolean(f.needs_reverification), label: routeService.fareLabel(f) })),
    pageMeta(page, pageSize, total));
});

exports.createFare = asyncHandler(async (req, res) => {
  const b = normalizeFare({ passenger_category: 'regular', is_current: true, ...req.body });
  await getOr404('routes', b.route_id, 'Route');
  const id = await transaction(async (conn) => {
    if (b.is_current) {
      // Preserve history: previous current fare for the same route/category becomes historical.
      await query('UPDATE fares SET is_current = 0 WHERE route_id = ? AND passenger_category = ? AND is_current = 1',
        [b.route_id, b.passenger_category], conn);
    }
    const { cols, vals } = pick(b, FARE_FIELDS);
    cols.push('created_by = ?'); vals.push(req.user.id);
    const r = await query(`INSERT INTO fares SET ${cols.join(', ')}`, vals, conn);
    return r.insertId;
  });
  await audit(req, 'fare.created', 'fare', id, { route_id: b.route_id, category: b.passenger_category, type: b.fare_type, min: b.amount_min, max: b.amount_max });
  created(res, { id });
});

exports.updateFare = asyncHandler(async (req, res) => {
  const before = await getOr404('fares', req.params.id, 'Fare');
  const b = normalizeFare({ ...req.body, fare_type: req.body.fare_type || before.fare_type });
  await transaction(async (conn) => {
    if (b.is_current === true) {
      await query('UPDATE fares SET is_current = 0 WHERE route_id = ? AND passenger_category = ? AND id <> ?',
        [before.route_id, b.passenger_category || before.passenger_category, before.id], conn);
    }
    const { cols, vals } = pick(b, FARE_FIELDS.filter((f) => f !== 'route_id'));
    if (cols.length) await query(`UPDATE fares SET ${cols.join(', ')} WHERE id = ?`, [...vals, before.id], conn);
  });
  await audit(req, 'fare.updated', 'fare', before.id, {
    before: { type: before.fare_type, min: before.amount_min, max: before.amount_max, is_current: before.is_current },
    after: { type: b.fare_type, min: b.amount_min, max: b.amount_max, is_current: b.is_current },
  });
  ok(res, { id: before.id });
});
