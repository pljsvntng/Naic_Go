const publicAdvisories = require('../modules/advisories/public-advisories.controller');
const publicAvailability = require('../modules/vehicles/public-availability.controller');
const publicFares = require('../modules/fares/public-fares.controller');
const publicTerminals = require('../modules/terminals/public-terminals.controller');
const publicTransport = require('../modules/transport/public-transport.controller');
const publicRoutes = require('../modules/routes/public-routes.controller');
const publicOverview = require('../modules/dashboard/public-overview.controller');
const express = require('express');
const v = require('../shared/validation/index');
const { validate } = require('../shared/middleware/common');

const router = express.Router();
router.get('/overview', publicOverview.overview);
router.get('/places', publicRoutes.places);
router.get('/vehicle-types', publicTransport.vehicleTypes);
router.get('/terminals', publicTerminals.listTerminals);
router.get('/terminals/:id', v.idParam(), validate, publicTerminals.getTerminal);
router.get('/routes', publicRoutes.searchRoutes);
router.get('/routes/:id', v.idParam(), validate, publicRoutes.getRoute);
router.get('/routes/:id/alternatives', v.idParam(), validate, publicRoutes.routeAlternatives);
router.get('/fares', publicFares.listFares);
router.get('/availability', publicAvailability.listAvailability);
router.get('/road-obstructions', publicAdvisories.listObstructions);

module.exports = router;
