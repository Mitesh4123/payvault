const express = require('express');
const { body } = require('express-validator');
const { sendOTP, verifyOTP } = require('../controllers/otp.controller');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

router.use(protect);

router.post(
  '/send',
  [body('purpose').equals('transfer').withMessage('Purpose must be "transfer"')],
  validate,
  sendOTP
);

router.post(
  '/verify',
  [
    body('code').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
    body('purpose').equals('transfer').withMessage('Purpose must be "transfer"'),
  ],
  validate,
  verifyOTP
);

module.exports = router;