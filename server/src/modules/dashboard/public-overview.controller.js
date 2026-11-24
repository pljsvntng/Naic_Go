const { publicRouteSql } = require('../routes/route.service');
const { query } = require('../../config/db');
const { asyncHandler, ok } = require('../../shared/utils/http');
const { publicTerminalSql } = require('../terminals/terminal-policy');

exports.overview = asyncHandler(async (req, res) => {
  const [[counts], featured, destinations, demo] = await Promise.all([
    query(`SELECT
        (SELECT COUNT(*) FROM terminals t WHERE ${publicTerminalSql('t')}) AS terminals,
        (SELECT COUNT(*) FROM routes r WHERE ${publicRouteSql()}) AS routes,
        (SELECT COUNT(*) FROM vehicle_types) AS vehicle_types,
        (SELECT COUNT(*) FROM road_obstruction_reports WHERE is_published = 1 AND verification_status='verified' AND resolution_status='active') AS active_notices`),
    query(`SELECT t.id, t.name, t.barangay, t.verification_status, t.is_demo,
              (SELECT GROUP_CONCAT(vt.code ORDER BY vt.id) FROM terminal_vehicle_types tvt JOIN vehicle_types vt ON vt.id = tvt.vehicle_type_id WHERE tvt.terminal_id = t.id) AS vehicle_types,
              (SELECT COUNT(*) FROM route_terminals rt WHERE rt.terminal_id = t.id) AS route_count
         FROM terminals t WHERE ${publicTerminalSql('t')} ORDER BY (t.verification_status = 'verified') DESC, route_count DESC, t.name LIMIT 6`),
    query(`SELECT r.destination AS name, COUNT(*) AS route_count, MAX(r.is_demo) AS is_demo,
              MAX(r.verification_status = 'verified') AS has_verified
         FROM routes r WHERE ${publicRouteSql()} GROUP BY r.destination ORDER BY has_verified DESC, route_count DESC, name LIMIT 8`),
    query(`SELECT (SELECT COUNT(*) FROM terminals WHERE is_demo = 1) + (SELECT COUNT(*) FROM routes WHERE is_demo = 1) AS n`),
  ]);
  ok(res, {
    counts,
    featured_terminals: featured.map((t) => ({ ...t, is_demo: Boolean(t.is_demo), vehicle_types: t.vehicle_types ? t.vehicle_types.split(',') : [] })),
    popular_destinations: destinations.map((d) => ({ ...d, is_demo: Boolean(d.is_demo), has_verified: Boolean(d.has_verified) })),
    contains_demo_data: demo[0].n > 0,
  });
});

/** Autocomplete for the search boxes: documented stop names, terminals, origins and destinations. */
