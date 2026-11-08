const { body, optText, reqText, optDate, optLat, optLng } = require('../../shared/validation/rules');

module.exports = [
      reqText('name', 'Terminal name', 150, 3), reqText('address', 'Address', 255, 3), optText('barangay', 100),
      optLat('latitude'), optLng('longitude'), optText('description', 3000), optText('operating_hours', 120),
      body('status').optional().isIn(['active', 'inactive', 'archived']),
      body('verification_status').optional().isIn(['verified', 'unverified', 'demo']),
      optDate('verified_at'),
      body('vehicle_type_ids').optional().isArray().withMessage('Invalid vehicle types.'),
      body('vehicle_type_ids.*').isInt({ min: 1 }).toInt(),
    ];
