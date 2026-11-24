const { query, transaction } = require('../../config/db');
const { ApiError, asyncHandler, ok, created, paginate, pageMeta, likeTerm, sortClause } = require('../../shared/utils/http');
const { audit } = require('../../shared/utils/audit');

const { pick, getOr404 } = require('../../shared/utils/records');
const { findDuplicates, assertDuplicateReview, terminalChanges, NEARBY_METRES } = require('./terminal.service');
const { saveProfile, saveOperatorLinks, enrichTerminals, assertVehicleTypes } = require('./terminal-research.service');
const { publicationStatus, canPublish, usableCoordinates, inNaicArea } = require('./terminal-policy');

/* =============================== Terminals =============================== */

const TERMINAL_FIELDS = ['name', 'address', 'barangay', 'latitude', 'longitude', 'description', 'operating_hours', 'contact_info',
  'status', 'verification_status', 'verified_at', 'operating_schedule', 'verification_source', 'verified_by', 'is_demo'];

exports.checkDuplicates = asyncHandler(async (req, res) => {
  const matches = await findDuplicates(req.query, req.query.exclude_id);
  ok(res, { matches, nearby_metres: NEARBY_METRES, inside_naic: usableCoordinates(req.query) ? inNaicArea(req.query) : null });
});

exports.listTerminals = asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = paginate(req, 20);
  const where = ['1=1'];
  const params = [];
  if (req.query.q) {
    const l = likeTerm(req.query.q);
    where.push(`(t.name LIKE ? OR t.address LIKE ? OR t.barangay LIKE ? OR EXISTS
      (SELECT 1 FROM terminal_research_profiles search_profile WHERE search_profile.terminal_id=t.id AND
       (search_profile.landmark LIKE ? OR search_profile.road_name LIKE ? OR search_profile.route_claim LIKE ?)) OR EXISTS
      (SELECT 1 FROM terminal_operators search_link JOIN transport_operators search_operator ON search_operator.id=search_link.operator_id
       WHERE search_link.terminal_id=t.id AND search_operator.name LIKE ?) OR EXISTS
      (SELECT 1 FROM terminal_research_entries search_entry WHERE search_entry.terminal_id=t.id AND search_entry.claimed_name LIKE ?))`);
    params.push(...Array(8).fill(l));
  }
  if (req.query.status) { where.push('t.status = ?'); params.push(req.query.status); }
  if (req.query.verification) { where.push('t.verification_status = ?'); params.push(req.query.verification); }
  if (['bus', 'jeepney', 'tricycle'].includes(req.query.type)) {
    where.push('EXISTS (SELECT 1 FROM terminal_vehicle_types filter_types JOIN vehicle_types filter_vt ON filter_vt.id=filter_types.vehicle_type_id WHERE filter_types.terminal_id=t.id AND filter_vt.code=?)'); params.push(req.query.type);
  }
  if (req.query.location === 'missing') where.push('(t.latitude IS NULL OR t.longitude IS NULL)');
  if (['draft', 'published', 'unpublished'].includes(publicationStatus(req.query.publication))) {
    where.push('EXISTS (SELECT 1 FROM terminal_research_profiles filter_profile WHERE filter_profile.terminal_id=t.id AND filter_profile.publication_status=?)'); params.push(publicationStatus(req.query.publication));
  }
  const order = sortClause(req, { name: 't.name', updated: 't.updated_at', status: 't.status' }, 'name');
  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM terminals t WHERE ${where.join(' AND ')}`, params);
  const rows = await query(
    `SELECT t.*, reviewer.full_name AS verified_by_name,
            (SELECT GROUP_CONCAT(tvt.vehicle_type_id) FROM terminal_vehicle_types tvt WHERE tvt.terminal_id = t.id) AS vehicle_type_ids,
            (SELECT COUNT(*) FROM route_terminals rt WHERE rt.terminal_id = t.id) AS route_count
       FROM terminals t LEFT JOIN users reviewer ON reviewer.id = t.verified_by
       WHERE ${where.join(' AND ')} ORDER BY ${order}${req.query.map === '1' ? '' : ' LIMIT ? OFFSET ?'}`, req.query.map === '1' ? params : [...params, pageSize, offset]);
  ok(res, await enrichTerminals(rows.map((t) => ({ ...t, is_demo: Boolean(t.is_demo), vehicle_type_ids: t.vehicle_type_ids ? t.vehicle_type_ids.split(',').map(Number) : [] }))),
    pageMeta(page, pageSize, total));
});

function assertNaicLocation(terminal) {
  if (usableCoordinates(terminal) && !inNaicArea(terminal)) {
    throw new ApiError(422, 'Choose a terminal location inside Naic.', [
      { field: 'latitude', message: 'This point is outside the mapped Naic municipal boundary.' },
    ]);
  }
}

exports.createTerminal = asyncHandler(async (req, res) => {
  const b = terminalChanges(req.body, null, req.user.id);
  assertNaicLocation(b);
  await assertDuplicateReview(req.body);
  await assertVehicleTypes(b.vehicle_type_ids);
  const id = await transaction(async (conn) => {
    const { cols, vals } = pick(b, TERMINAL_FIELDS);
    const r = await query(`INSERT INTO terminals SET ${cols.join(', ')}`, vals, conn);
    for (const vt of new Set(b.vehicle_type_ids || [])) await query('INSERT INTO terminal_vehicle_types VALUES (?, ?)', [r.insertId, vt], conn);
    await saveProfile(r.insertId, b.research || {}, { status: 'active', ...b }, req.user.id, conn);
    if (b.operator_links) await saveOperatorLinks(r.insertId, b.operator_links, conn);
    return r.insertId;
  });
  await audit(req, 'terminal.created', 'terminal', id, { name: b.name });
  created(res, { id });
});

exports.updateTerminal = asyncHandler(async (req, res) => {
  const before = await getOr404('terminals', req.params.id, 'Terminal');
  const b = terminalChanges(req.body, before, req.user.id);
  if (['latitude','longitude'].some((key) => b[key] !== undefined && String(b[key]) !== String(before[key]))) assertNaicLocation({ ...before, ...b });
  await assertDuplicateReview({ ...before, ...req.body }, before.id);
  await assertVehicleTypes(b.vehicle_type_ids);
  await transaction(async (conn) => {
    const { cols, vals } = pick(b, TERMINAL_FIELDS);
    if (cols.length) await query(`UPDATE terminals SET ${cols.join(', ')} WHERE id = ?`, [...vals, before.id], conn);
    if (Array.isArray(b.vehicle_type_ids)) {
      await query('DELETE FROM terminal_vehicle_types WHERE terminal_id = ?', [before.id], conn);
      for (const vt of new Set(b.vehicle_type_ids)) await query('INSERT INTO terminal_vehicle_types VALUES (?, ?)', [before.id, vt], conn);
    }
    const coordinateChanged = ['latitude', 'longitude'].some((key) => b[key] !== undefined && Number(b[key]) !== Number(before[key]));
    if (b.research) await saveProfile(before.id, b.research, { ...before, ...b }, req.user.id, conn);
    else if (coordinateChanged) {
      const [profile] = await query('SELECT * FROM terminal_research_profiles WHERE terminal_id = ?', [before.id], conn);
      if (profile) {
        if (profile.coordinate_status === 'field_confirmed') profile.coordinate_status = 'map_supported';
        if (!canPublish({ ...before, ...b }, profile)) profile.publication_status = 'draft';
        await saveProfile(before.id, profile, { ...before, ...b }, req.user.id, conn);
      }
    }
    if (b.operator_links) await saveOperatorLinks(before.id, b.operator_links, conn);
  });
  await audit(req, 'terminal.updated', 'terminal', before.id, { before: { name: before.name, status: before.status, latitude: before.latitude, longitude: before.longitude }, changes: b });
  ok(res, { id: before.id });
});

exports.setTerminalStatus = asyncHandler(async (req, res) => {
  const t = await getOr404('terminals', req.params.id, 'Terminal');
  const status = req.body.status;
  if (!['active', 'inactive', 'unknown', 'archived'].includes(status)) throw ApiError.badRequest('Invalid status.');
  await query('UPDATE terminals SET status = ? WHERE id = ?', [status, t.id]);
  await audit(req, `terminal.${status === 'active' ? 'activated' : status === 'archived' ? 'archived' : 'deactivated'}`, 'terminal', t.id, { from: t.status, to: status });
  ok(res, { id: t.id, status });
});
