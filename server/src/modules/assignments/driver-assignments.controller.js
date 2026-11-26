const { query } = require('../../config/db');
const { asyncHandler, ok } = require('../../shared/utils/http');

const { ASSIGNMENT_SQL } = require('./assignment-access');

exports.assignments = asyncHandler(async (req, res) => {
  const rows = await query(`${ASSIGNMENT_SQL} ORDER BY va.is_active DESC, va.start_date DESC`, [req.user.id]);
  ok(res, rows.map((r) => ({ ...r, is_active: Boolean(r.is_active) })));
});
