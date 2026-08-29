const express = require('express');
const { query } = require('express-validator');
const { getBalance, getTransactions, getSummary } = require('../controllers/wallet.controller');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Wallet
 *   description: Wallet balance, summary, and transaction history
 */

/**
 * @swagger
 * /api/wallet/balance:
 *   get:
 *     summary: Get current wallet balance
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Wallet balance returned
 *       401:
 *         description: Unauthorized
 */
router.get('/balance', protect, getBalance);

/**
 * @swagger
 * /api/wallet/summary:
 *   get:
 *     summary: Get aggregated wallet statistics
 *     description: Returns total deposited, withdrawn, sent, received, and net flow
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Wallet summary returned
 */
router.get('/summary', protect, getSummary);

/**
 * @swagger
 * /api/wallet/transactions:
 *   get:
 *     summary: Get transaction history with filters and pagination
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [deposit, withdraw, transfer_debit, transfer_credit]
 *       - in: query
 *         name: from
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: to
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Transactions returned with pagination
 */
router.get(
  '/transactions',
  protect,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('from').optional().isISO8601().withMessage('from must be a valid date'),
    query('to').optional().isISO8601().withMessage('to must be a valid date'),
  ],
  validate,
  getTransactions
);

module.exports = router;