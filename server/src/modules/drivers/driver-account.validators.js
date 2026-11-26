const { body, reqText, optInt, phone } = require('../../shared/validation/rules');
const passwordRule = { minLength:8,minLowercase:1,minUppercase:1,minNumbers:1,minSymbols:0 };
const common = [reqText('full_name','Driver name',120,2),
  body('email').optional({ values:'falsy' }).isEmail().isLength({ max:190 }).normalizeEmail({ gmail_remove_dots:false }),
  body('vehicle_type_id').isInt({ min:1 }).withMessage('Select a transportation type.').toInt(),
  phone('contact_number'), optInt('vehicle_id'),optInt('route_id'),optInt('terminal_id')];
exports.createDriverValidators = [...common,
  body('username').isString().trim().matches(/^[a-zA-Z0-9._-]{3,40}$/).withMessage('Use a username of 3–40 letters, numbers, dots, dashes or underscores.'),
  body('password').isString().isStrongPassword(passwordRule).withMessage('Use at least 8 characters with uppercase, lowercase and a number.')];
exports.updateDriverValidators = common;
