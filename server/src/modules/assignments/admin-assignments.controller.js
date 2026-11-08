const { query } = require('../../config/db');
const { ApiError, asyncHandler, ok, created, paginate, pageMeta, likeTerm } = require('../../shared/utils/http');
const { audit } = require('../../shared/utils/audit');

const { notifyUser } = require('../../shared/utils/notify');

const { getOr404 } = require('../../shared/utils/records');

/* =============================== Assignments ============================= */

exports.listAssignments = asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = paginate(req, 25);
  const where = ['1=1'];
  const params = [];
  if (req.query.active === 'true') where.push('va.is_active = 1');
  if (req.query.active === 'false') where.push('va.is_active = 0');
  if (req.query.driver_id) { where.push('va.driver_id = ?'); params.push(parseInt(req.query.driver_id, 10) || 0); }
  if (req.query.vehicle_id) { where.push('va.vehicle_id = ?'); params.push(parseInt(req.query.vehicle_id, 10) || 0); }
  if (req.query.q) { const l = likeTerm(req.query.q); where.push('(u.full_name LIKE ? OR v.identifier LIKE ? OR r.code LIKE ?)'); params.push(l, l, l); }
  const base = `FROM vehicle_assignments va JOIN users u ON u.id = va.driver_id JOIN vehicles v ON v.id = va.vehicle_id
                LEFT JOIN routes r ON r.id = va.route_id LEFT JOIN terminals t ON t.id = va.terminal_id
                LEFT JOIN users a ON a.id = va.assigned_by WHERE ${where.join(' AND ')}`;
  const [{ total }] = await query(`SELECT COUNT(*) AS total ${base}`, params);
  const rows = await query(
    `SELECT va.*, u.full_name AS driver_name, v.identifier AS vehicle_identifier, r.code AS route_code, r.name AS route_name,
            t.name AS terminal_name, a.full_name AS assigned_by_name
       ${base} ORDER BY va.is_active DESC, va.start_date DESC LIMIT ? OFFSET ?`, [...params, pageSize, offset]);
  ok(res, rows.map((r) => ({ ...r, is_active: Boolean(r.is_active) })), pageMeta(page, pageSize, total));
});

exports.createAssignment = asyncHandler(async (req, res) => {
  const { driver_id, vehicle_id, route_id, terminal_id, start_date, end_date, notes } = req.body;
  const [driver] = await query(
    `SELECT u.id, u.full_name FROM users u JOIN driver_profiles dp ON dp.user_id = u.id
      WHERE u.id = ? AND u.role = 'driver' AND u.status = 'active' AND dp.approval_status = 'approved'`, [driver_id]);
  if (!driver) throw ApiError.badRequest('Assignments can only be made to approved, active drivers.');
  const vehicle = await getOr404('vehicles', vehicle_id, 'Vehicle');
  if (vehicle.status !== 'active') throw ApiError.badRequest('Only active vehicles can be assigned.');
  if (route_id) {
    const route = await getOr404('routes', route_id, 'Route');
    if (route.vehicle_type_id !== vehicle.vehicle_type_id) throw ApiError.badRequest("The vehicle type does not match the route's transportation type.");
  }
  if (terminal_id) await getOr404('terminals', terminal_id, 'Terminal');
  const dup = await query('SELECT id FROM vehicle_assignments WHERE driver_id = ? AND vehicle_id = ? AND is_active = 1', [driver_id, vehicle_id]);
  if (dup.length) throw ApiError.conflict('This driver already has an active assignment for this vehicle. End it before creating a new one.');
  const r = await query(
    `INSERT INTO vehicle_assignments (driver_id, vehicle_id, route_id, terminal_id, start_date, end_date, is_active, assigned_by, notes)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    [driver_id, vehicle_id, route_id || null, terminal_id || null, start_date, end_date || null, req.user.id, notes || null]);
  await audit(req, 'assignment.created', 'vehicle_assignment', r.insertId, { driver_id, vehicle_id, route_id, terminal_id });
  await notifyUser(driver_id, 'assignment', 'New assignment', `You were assigned to vehicle ${vehicle.identifier}.`, '/driver/assignments');
  created(res, { id: r.insertId });
});

exports.endAssignment = asyncHandler(async (req, res) => {
  const a = await getOr404('vehicle_assignments', req.params.id, 'Assignment');
  if (!a.is_active) throw ApiError.badRequest('This assignment has already ended.');
  await query('UPDATE vehicle_assignments SET is_active = 0, end_date = COALESCE(end_date, CURDATE()) WHERE id = ?', [a.id]);
  await audit(req, 'assignment.ended', 'vehicle_assignment', a.id, { driver_id: a.driver_id, vehicle_id: a.vehicle_id });
  ok(res, { id: a.id });
});
