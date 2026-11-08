const { query } = require('../../config/db');
const { asyncHandler, ok } = require('../../shared/utils/http');

/* ================================ Options ================================ */

exports.options = asyncHandler(async (req, res) => {
  const [vehicleTypes, terminals, routes, vehicles, drivers, admins] = await Promise.all([
    query('SELECT id, code, name FROM vehicle_types ORDER BY id'),
    query("SELECT id, name, status FROM terminals WHERE status <> 'archived' ORDER BY name"),
    query("SELECT r.id, r.code, r.name, r.status, vt.code AS vehicle_type FROM routes r JOIN vehicle_types vt ON vt.id = r.vehicle_type_id WHERE r.status <> 'archived' ORDER BY r.code"),
    query("SELECT v.id, v.identifier, v.status, vt.code AS vehicle_type FROM vehicles v JOIN vehicle_types vt ON vt.id = v.vehicle_type_id WHERE v.status <> 'archived' ORDER BY v.identifier"),
    query(`SELECT u.id, u.full_name, u.username, vt.code AS vehicle_type FROM users u JOIN driver_profiles dp ON dp.user_id = u.id
            JOIN vehicle_types vt ON vt.id = dp.vehicle_type_id WHERE u.role = 'driver' AND u.status = 'active' AND dp.approval_status = 'approved' ORDER BY u.full_name`),
    query("SELECT id, full_name FROM users WHERE role = 'admin' AND status = 'active' ORDER BY full_name"),
  ]);
  ok(res, { vehicleTypes, terminals, routes, vehicles, drivers, admins });
});
