const { query } = require('../../config/db');
const { ApiError, asyncHandler, ok, created, paginate, pageMeta, likeTerm } = require('../../shared/utils/http');
const { audit } = require('../../shared/utils/audit');

/* ============================ Road obstructions ========================== */

const OBSTRUCTION_FIELDS = ['title', 'location_description', 'latitude', 'longitude', 'description', 'affected_route_id',
  'reported_at', 'verification_status', 'resolution_status', 'is_published', 'admin_notes'];

function pickFields(b, keys) {
  const cols = []; const vals = [];
  for (const k of keys) if (b[k] !== undefined) { cols.push(`${k} = ?`); vals.push(typeof b[k] === 'boolean' ? (b[k] ? 1 : 0) : (b[k] === '' ? null : b[k])); }
  return { cols, vals };
}

exports.listObstructions = asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = paginate(req, 20);
  const where = ['1=1'];
  const params = [];
  if (req.query.verification) { where.push('o.verification_status = ?'); params.push(req.query.verification); }
  if (req.query.resolution) { where.push('o.resolution_status = ?'); params.push(req.query.resolution); }
  if (req.query.q) { const l = likeTerm(req.query.q); where.push('(o.title LIKE ? OR o.location_description LIKE ?)'); params.push(l, l); }
  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM road_obstruction_reports o WHERE ${where.join(' AND ')}`, params);
  const rows = await query(
    `SELECT o.*, r.code AS route_code, r.name AS route_name, u.full_name AS reviewed_by_name,
            (SELECT COUNT(*) FROM route_alternatives ra WHERE ra.route_id = o.affected_route_id) AS documented_alternatives
       FROM road_obstruction_reports o LEFT JOIN routes r ON r.id = o.affected_route_id LEFT JOIN users u ON u.id = o.reviewed_by
      WHERE ${where.join(' AND ')} ORDER BY FIELD(o.verification_status,'pending','verified','rejected'), o.reported_at DESC LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]);
  ok(res, rows.map((o) => ({ ...o, is_published: Boolean(o.is_published), is_demo: Boolean(o.is_demo) })), pageMeta(page, pageSize, total));
});

function checkPublishable(b, current = {}) {
  const verification = b.verification_status ?? current.verification_status ?? 'pending';
  const published = b.is_published ?? Boolean(current.is_published);
  if (published && verification !== 'verified') throw ApiError.badRequest('Only verified obstruction reports can be published.');
}

exports.createObstruction = asyncHandler(async (req, res) => {
  const b = { ...req.body };
  if (!b.reported_at) delete b.reported_at; // column default handled below
  if (b.reported_at && b.reported_at.includes('T')) b.reported_at = b.reported_at.slice(0, 19).replace('T', ' ');
  checkPublishable(b);
  const { cols, vals } = pickFields(b, OBSTRUCTION_FIELDS);
  if (!b.reported_at) cols.push('reported_at = NOW()');
  cols.push('reported_by = ?', 'reviewed_by = ?'); vals.push(req.user.id, req.user.id);
  const r = await query(`INSERT INTO road_obstruction_reports SET ${cols.join(', ')}`, vals);
  await audit(req, 'obstruction.created', 'road_obstruction', r.insertId, { title: b.title, published: b.is_published });
  created(res, { id: r.insertId });
});

exports.updateObstruction = asyncHandler(async (req, res) => {
  const [o] = await query('SELECT * FROM road_obstruction_reports WHERE id = ?', [req.params.id]);
  if (!o) throw ApiError.notFound('Obstruction report not found.');
  const b = { ...req.body };
  if (!b.reported_at) delete b.reported_at;
  if (b.reported_at && b.reported_at.includes('T')) b.reported_at = b.reported_at.slice(0, 19).replace('T', ' ');
  if (b.verification_status === 'rejected') b.is_published = false;
  checkPublishable(b, o);
  const { cols, vals } = pickFields(b, OBSTRUCTION_FIELDS);
  cols.push('reviewed_by = ?'); vals.push(req.user.id);
  await query(`UPDATE road_obstruction_reports SET ${cols.join(', ')} WHERE id = ?`, [...vals, o.id]);
  await audit(req, 'obstruction.updated', 'road_obstruction', o.id,
    { before: { verification: o.verification_status, resolution: o.resolution_status, published: o.is_published }, changes: b });
  ok(res, { id: o.id });
});
