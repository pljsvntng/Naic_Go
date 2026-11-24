const { query } = require('../../config/db');
const { ApiError, asyncHandler, ok, likeTerm } = require('../../shared/utils/http');
const routeService = require('./route.service');
const availability = require('../vehicles/availability.service');
const { publicTerminalSql } = require('../terminals/terminal-policy');

const TYPES = ['tricycle', 'jeepney', 'bus'];
const typeParam = (req) => (TYPES.includes(req.query.type) ? req.query.type : undefined);

exports.searchRoutes = asyncHandler(async (req, res) => {
  const from = String(req.query.from || '').trim().slice(0, 120);
  const to = String(req.query.to || '').trim().slice(0, 120);
  const terminalId = parseInt(req.query.terminal, 10) || undefined;
  const maxFare = parseFloat(req.query.maxFare) || undefined;
  const availableOnly = req.query.available === 'true';
  const { results, connections } = await routeService.search({ from, to, type: typeParam(req), terminalId, maxFare, availableOnly });
  const obstructions = await routeService.activeObstructions(results.map((r) => r.id));
  const out = results.map((r) => ({ ...r, obstructions: obstructions.filter((o) => o.affected_route_id === r.id) }));

  // When nothing matches, offer documented routes that touch either place so the commuter has a next step.
  let suggestions = [];
  if (!out.length && !connections.length && (from || to)) {
    const all = await routeService.loadRoutes({ type: typeParam(req) });
    suggestions = all.filter((r) =>
      [from, to].filter(Boolean).some((p) => routeService.placeMatches(p, r.origin, r.destination, ...r.stops.map((s) => s.name)))
    ).slice(0, 6);
  }
  ok(res, { results: out, connections, suggestions }, { count: out.length, query: { from, to, type: typeParam(req) || null, terminal: terminalId || null } });
});

exports.getRoute = asyncHandler(async (req, res) => {
  const [route] = await routeService.loadRoutes({ ids: [req.params.id] });
  if (!route) throw ApiError.notFound('Route not found.');
  const [avail, obstructions, alternatives, fareHistory] = await Promise.all([
    availability.byRoutes([route.id]),
    routeService.activeObstructions([route.id]),
    routeService.alternatives(route.id),
    query(
      `SELECT id, passenger_category, service_type, fare_type, amount_min, amount_max, effective_date, verification_status, verified_at, is_current
         FROM fares WHERE route_id = ? AND ((? = 1 AND verification_status='demo') OR
          (? = 0 AND verification_status='verified' AND fare_type <> 'requires_confirmation' AND verified_at <= CURDATE()
           AND effective_date <= CURDATE() AND NULLIF(TRIM(source),'') IS NOT NULL)) ORDER BY effective_date DESC, id DESC LIMIT 20`, [route.id, Number(route.is_demo), Number(route.is_demo)]),
  ]);
  ok(res, {
    ...route,
    availability: avail.get(route.id),
    obstructions,
    alternatives,
    fare_history: fareHistory.map((f) => ({ ...f, label: routeService.fareLabel(f), is_current: Boolean(f.is_current) })),
  });
});

exports.routeAlternatives = asyncHandler(async (req, res) => {
  const [route] = await routeService.loadRoutes({ ids: [req.params.id] });
  if (!route) throw ApiError.notFound('Route not found.');
  const obstructions = await routeService.activeObstructions([route.id]);
  const alternatives = await routeService.alternatives(route.id);
  ok(res, {
    route: { id: route.id, code: route.code, name: route.name },
    obstructions,
    alternatives,
    message: alternatives.length ? null : 'No verified alternative route has been documented for this route yet.',
  });
});

/* --------------------------------- Fares --------------------------------- */

exports.places = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const l = likeTerm(q);
  const rows = await query(
    `SELECT t.name, 'terminal' AS kind FROM terminals t WHERE ${publicTerminalSql('t')} AND (? = '' OR t.name LIKE ? OR t.barangay LIKE ?)
     UNION SELECT DISTINCT s.name, 'stop' FROM route_stops s JOIN routes r ON r.id = s.route_id AND ${routeService.publicRouteSql()} WHERE (? = '' OR s.name LIKE ?)
     UNION SELECT DISTINCT origin, 'place' FROM routes r WHERE ${routeService.publicRouteSql()} AND (? = '' OR origin LIKE ?)
     UNION SELECT DISTINCT destination, 'place' FROM routes r WHERE ${routeService.publicRouteSql()} AND (? = '' OR destination LIKE ?)
     LIMIT 40`,
    [q, l, l, q, l, q, l, q, l]
  );
  const seen = new Set();
  ok(res, rows.filter((r) => (seen.has(r.name) ? false : seen.add(r.name))).slice(0, 15));
});
