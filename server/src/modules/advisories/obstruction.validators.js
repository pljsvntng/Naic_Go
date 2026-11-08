const { body, optInt, optText, reqText, optBool, optLat, optLng } = require('../../shared/validation/rules');

module.exports = [
      reqText('title', 'Title', 150, 3), reqText('location_description', 'Location', 255, 3),
      optLat('latitude'), optLng('longitude'), reqText('description', 'Description', 3000, 5),
      optInt('affected_route_id'),
      body('reported_at').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid report time.'),
      body('verification_status').optional().isIn(['pending', 'verified', 'rejected']),
      body('resolution_status').optional().isIn(['active', 'resolved']),
      optBool('is_published'), optText('admin_notes', 3000),
    ];
