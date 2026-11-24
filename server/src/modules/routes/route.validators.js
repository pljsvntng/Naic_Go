const { body, optText, reqText, optDate, optBool } = require('../../shared/validation/rules');

module.exports = [
      body('code').optional({ values: 'falsy' }).isString().trim().isLength({ min: 2, max: 30 }).withMessage('Route code is required (max 30).')
        .matches(/^[A-Za-z0-9-]+$/).withMessage('Route code may contain letters, numbers and dashes only.'),
      reqText('name', 'Route name', 150, 3), reqText('origin', 'Origin', 150), reqText('destination', 'Destination', 150),
      body('vehicle_type_id').isInt({ min: 1 }).withMessage('Select a transportation type.').toInt(),
      body('distance_km').optional({ values: 'falsy' }).isFloat({ min: 0, max: 999 }).withMessage('Invalid distance.').toFloat(),
      optText('description', 3000), optBool('requires_transfer'), optText('transfer_notes', 255),
      body('status').optional().isIn(['active', 'inactive', 'suspended', 'archived']),
      body('verification_status').optional().isIn(['verified', 'unverified', 'demo']),
      optDate('verified_at'), optText('source_reference', 1000), optText('operating_hours', 500),
      body('operator_id').optional({ values: 'null' }).isInt({ min: 1 }).toInt(),
      body('destination_scope').optional().isIn(['within_naic','outside_naic','needs_review']),
      body('stops').optional().isArray({ max: 100 }).withMessage('Stops must be a list.'),
      body('stops.*.name').isString().trim().isLength({ min: 1, max: 150 }).withMessage('Each stop needs a name.'),
      body('stops.*.terminal_id').optional({ values: 'null' }).isInt({ min: 1 }).toInt(),
      body('stops.*.latitude').optional({ values: 'null' }).isFloat({ min: -90, max: 90 }).toFloat(),
      body('stops.*.longitude').optional({ values: 'null' }).isFloat({ min: -180, max: 180 }).toFloat(),
      optBool('stops.*.is_boarding'), optBool('stops.*.is_dropoff'), optText('stops.*.notes', 255),
      body('terminals').optional().isArray(),
      body('terminals.*.terminal_id').isInt({ min: 1 }).toInt(),
      body('terminals.*.role').isIn(['origin', 'destination', 'intermediate']),
      body('alternative_route_ids').optional().isArray(),
      body('alternative_route_ids.*').isInt({ min: 1 }).toInt(),
    ];
