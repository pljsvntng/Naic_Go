const audit = require('../modules/audit/audit.controller');
const analytics = require('../modules/analytics/analytics.controller');
const adminAdvisories = require('../modules/advisories/admin-advisories.controller');
const adminComplaints = require('../modules/complaints/admin-complaints.controller');
const adminDashboard = require('../modules/dashboard/admin-dashboard.controller');
const adminUpdateRequests = require('../modules/update-requests/admin-update-requests.controller');
const adminUsers = require('../modules/users/admin-users.controller');
const adminDrivers = require('../modules/drivers/admin-drivers.controller');
const adminAssignments = require('../modules/assignments/admin-assignments.controller');
const adminVehicles = require('../modules/vehicles/admin-vehicles.controller');
const adminFares = require('../modules/fares/admin-fares.controller');
const adminRoutes = require('../modules/routes/admin-routes.controller');
const adminTerminals = require('../modules/terminals/admin-terminals.controller');
const adminOptions = require('../modules/admin/admin-options.controller');
const express = require('express');
const v = require('../shared/validation/index');
const { validate } = require('../shared/middleware/common');
const { authenticate, requireRole, requireActive } = require('../shared/middleware/auth');

const router = express.Router();
router.use(authenticate, requireRole('admin'), requireActive);
router.get('/dashboard', adminDashboard.dashboard);
router.get('/options', adminOptions.options);

router.get('/terminals', adminTerminals.listTerminals);
router.post('/terminals', v.admin.terminal, validate, adminTerminals.createTerminal);
router.put('/terminals/:id', v.idParam(), v.admin.terminal, validate, adminTerminals.updateTerminal);
router.patch('/terminals/:id/status', v.idParam(), validate, adminTerminals.setTerminalStatus);

router.get('/routes', adminRoutes.listRoutes);
router.get('/routes/:id', v.idParam(), validate, adminRoutes.getRoute);
router.post('/routes', v.admin.route, validate, adminRoutes.createRoute);
router.put('/routes/:id', v.idParam(), v.admin.route, validate, adminRoutes.updateRoute);
router.patch('/routes/:id/status', v.idParam(), validate, adminRoutes.setRouteStatus);

router.get('/fares', adminFares.listFares);
router.post('/fares', v.admin.fare, validate, adminFares.createFare);
router.put('/fares/:id', v.idParam(), v.admin.fare, validate, adminFares.updateFare);

router.get('/vehicles', adminVehicles.listVehicles);
router.post('/vehicles', v.admin.vehicle, validate, adminVehicles.createVehicle);
router.put('/vehicles/:id', v.idParam(), v.admin.vehicle, validate, adminVehicles.updateVehicle);
router.patch('/vehicles/:id/status', v.idParam(), validate, adminVehicles.setVehicleStatus);
router.get('/vehicles/:id/availability', v.idParam(), validate, adminVehicles.vehicleAvailabilityHistory);

router.get('/assignments', adminAssignments.listAssignments);
router.post('/assignments', v.admin.assignment, validate, adminAssignments.createAssignment);
router.patch('/assignments/:id/end', v.idParam(), validate, adminAssignments.endAssignment);

router.get('/drivers', adminDrivers.listDrivers);
router.post('/drivers/:id/approve', v.admin.decision, validate, adminDrivers.approveDriver);
router.post('/drivers/:id/reject', v.admin.decision, validate, adminDrivers.rejectDriver);
router.get('/users', adminUsers.listUsers);
router.patch('/users/:id/status', v.admin.userStatus, validate, adminUsers.setUserStatus);

router.get('/update-requests', adminUpdateRequests.listUpdateRequests);
router.patch('/update-requests/:id', v.admin.reviewUpdate, validate, adminUpdateRequests.reviewUpdateRequest);

router.get('/reports', adminComplaints.listReports);
router.get('/reports/:id', v.idParam(), validate, adminComplaints.getReport);
router.patch('/reports/:id', v.complaint.adminUpdate, validate, adminComplaints.updateReport);
router.get('/reports/:id/evidence/:fileId', v.idParam(), v.idParam('fileId'), validate, adminComplaints.downloadEvidence);

router.get('/obstructions', adminAdvisories.listObstructions);
router.post('/obstructions', v.admin.obstruction, validate, adminAdvisories.createObstruction);
router.put('/obstructions/:id', v.idParam(), v.admin.obstruction, validate, adminAdvisories.updateObstruction);

router.get('/analytics', analytics.listReportTypes);
router.get('/analytics/:type', analytics.runReport);
router.get('/audit-logs', audit.listAuditLogs);

module.exports = router;
