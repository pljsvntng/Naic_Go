const { query } = require('../../config/db');
const { ApiError, asyncHandler, ok } = require('../../shared/utils/http');
const { walkingDirections } = require('./directions.service');
const { publicTerminalSql } = require('./terminal-policy');

exports.getWalkingDirections = asyncHandler(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const [terminal] = await query(
    `SELECT t.id,t.name,t.latitude,t.longitude,t.verification_status,t.is_demo,p.coordinate_status FROM terminals t JOIN terminal_research_profiles p ON p.terminal_id=t.id WHERE t.id = ? AND ${publicTerminalSql('t')}`, [req.params.id]);
  if (!terminal) throw ApiError.notFound('Terminal not found.');
  if (terminal.coordinate_status !== 'field_confirmed') throw ApiError.badRequest('Exact boarding location pending confirmation. Walking directions require a field-confirmed boarding pin.');
  // The starting point is sent only to the routing provider; it is not saved or audit-logged.
  const route = await walkingDirections(req.body, terminal);
  ok(res, route);
});
