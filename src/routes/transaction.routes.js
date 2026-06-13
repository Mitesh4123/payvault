const express = require('express');
const { body } = require('express-validator');
const { deposit, withdraw, transfer, requestTransferOTP } = require('../controllers/transaction.controller');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

// All transaction routes are protected
router.use(protect);

router.post(
  '/deposit',
  [
    body('amount')
      .isFloat({ min: 1 })
      .withMessage('Amount must be at least 1')
      .toFloat(),
    body('note').optional().trim().isLength({ max: 100 }),
  ],
  validate,
  deposit
);

router.post(
  '/withdraw',
  [
    body('amount')
      .isFloat({ min: 1 })
      .withMessage('Amount must be at least 1')
      .toFloat(),
    body('note').optional().trim().isLength({ max: 100 }),
  ],
  validate,
  withdraw
);

router.post(
  '/transfer/request-otp',
  [body('amount').isFloat({ min: 1 }).withMessage('Amount is required').toFloat()],
  validate,
  requestTransferOTP
);

router.post(
  '/transfer',
  [
    body('recipient').notEmpty().withMessage('Recipient phone or email is required'),
    body('amount')
      .isFloat({ min: 1 })
      .withMessage('Amount must be at least 1')
      .toFloat(),
    body('note').optional().trim().isLength({ max: 100 }),
    body('otp').optional().isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
  ],
  validate,
  transfer
);

module.exports = router;