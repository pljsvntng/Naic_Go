const { query, transaction } = require('../../config/db');
const { ApiError, asyncHandler, ok, created, paginate, pageMeta, likeTerm, sortClause } = require('../../shared/utils/http');
const { audit } = require('../../shared/utils/audit');

const { pick, getOr404 } = require('../../shared/utils/records');

/* =============================== Terminals =============================== */

const TERMINAL_FIELDS = ['name', 'address', 'barangay', 'latitude', 'longitude', 'description', 'operating_hours',
  'status', 'verification_status', 'verified_at'];

exports.listTerminals = asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = paginate(req, 20);
  const where = ['1=1'];
  const params = [];
  if (req.query.q) { const l = likeTerm(req.query.q); where.push('(t.name LIKE ? OR t.address LIKE ? OR t.barangay LIKE ?)'); params.push(l, l, l); }
  if (req.query.status) { where.push('t.status = ?'); params.push(req.query.status); }
  if (req.query.verification) { where.push('t.verification_status = ?'); params.push(req.query.verification); }
  const order = sortClause(req, { name: 't.name', updated: 't.updated_at', status: 't.status' }, 'name');
  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM terminals t WHERE ${where.join(' AND ')}`, params);
  const rows = await query(
    `SELECT t.*, (SELECT GROUP_CONCAT(tvt.vehicle_type_id) FROM terminal_vehicle_types tvt WHERE tvt.terminal_id = t.id) AS vehicle_type_ids,
            (SELECT COUNT(*) FROM route_terminals rt WHERE rt.terminal_id = t.id) AS route_count
       FROM terminals t WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`, [...params, pageSize, offset]);
  ok(res, rows.map((t) => ({ ...t, is_demo: Boolean(t.is_demo), vehicle_type_ids: t.vehicle_type_ids ? t.vehicle_type_ids.split(',').map(Number) : [] })),
    pageMeta(page, pageSize, total));
});

exports.createTerminal = asyncHandler(async (req, res) => {
  const b = req.body;
  if (b.verification_status === 'verified' && (b.latitude == null || b.longitude == null)) {
    throw ApiError.badRequest('A terminal can only be marked verified when verified coordinates are provided.');
  }
  const id = await transaction(async (conn) => {
    const { cols, vals } = pick(b, TERMINAL_FIELDS);
    const r = await query(`INSERT INTO terminals SET ${cols.join(', ')}`, vals, conn);
    for (const vt of b.vehicle_type_ids || []) await query('INSERT INTO terminal_vehicle_types VALUES (?, ?)', [r.insertId, vt], conn);
    return r.insertId;
  });
  await audit(req, 'terminal.created', 'terminal', id, { name: b.name });
  created(res, { id });
});

exports.updateTerminal = asyncHandler(async (req, res) => {
  const before = await getOr404('terminals', req.params.id, 'Terminal');
  const b = req.body;
  const lat = b.latitude !== undefined ? b.latitude : before.latitude;
  const lng = b.longitude !== undefined ? b.longitude : before.longitude;
  if ((b.verification_status || before.verification_status) === 'verified' && (lat == null || lng == null)) {
    throw ApiError.badRequest('A terminal can only be marked verified when verified coordinates are provided.');
  }
  await transaction(async (conn) => {
    const { cols, vals } = pick(b, TERMINAL_FIELDS);
    if (b.verification_status === 'verified' || b.verification_status === 'unverified') cols.push('is_demo = 0');
    if (cols.length) await query(`UPDATE terminals SET ${cols.join(', ')} WHERE id = ?`, [...vals, before.id], conn);
    if (Array.isArray(b.vehicle_type_ids)) {
      await query('DELETE FROM terminal_vehicle_types WHERE terminal_id = ?', [before.id], conn);
      for (const vt of b.vehicle_type_ids) await query('INSERT INTO terminal_vehicle_types VALUES (?, ?)', [before.id, vt], conn);
    }
  });
  await audit(req, 'terminal.updated', 'terminal', before.id, { before: { name: before.name, status: before.status, latitude: before.latitude, longitude: before.longitude }, changes: b });
  ok(res, { id: before.id });
});

exports.setTerminalStatus = asyncHandler(async (req, res) => {
  const t = await getOr404('terminals', req.params.id, 'Terminal');
  const status = req.body.status;
  if (!['active', 'inactive', 'archived'].includes(status)) throw ApiError.badRequest('Invalid status.');
  await query('UPDATE terminals SET status = ? WHERE id = ?', [status, t.id]);
  await audit(req, `terminal.${status === 'active' ? 'activated' : status === 'archived' ? 'archived' : 'deactivated'}`, 'terminal', t.id, { from: t.status, to: status });
  ok(res, { id: t.id, status });
});
