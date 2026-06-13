const walletService = require('../services/wallet.service');
const otpService = require('../services/otp.service');
const { sendSuccess, sendError } = require('../utils/apiResponse');

const TRANSFER_OTP_THRESHOLD = parseInt(process.env.TRANSFER_OTP_THRESHOLD) || 1000;

// POST /api/transactions/deposit
const deposit = async (req, res, next) => {
  try {
    const { amount, note } = req.body;
    const result = await walletService.deposit(req.userId, amount, note);
    return sendSuccess(res, 'Deposit successful', {
      balance: result.wallet.balance,
      transaction: result.transaction,
    });
  } catch (err) {
    if (err.status) return sendError(res, err.message, err.status);
    next(err);
  }
};

// POST /api/transactions/withdraw
const withdraw = async (req, res, next) => {
  try {
    const { amount, note } = req.body;
    const result = await walletService.withdraw(req.userId, amount, note);
    return sendSuccess(res, 'Withdrawal successful', {
      balance: result.wallet.balance,
      transaction: result.transaction,
    });
  } catch (err) {
    if (err.status) return sendError(res, err.message, err.status);
    next(err);
  }
};

// POST /api/transactions/transfer/request-otp
// Required for transfers above threshold
const requestTransferOTP = async (req, res, next) => {
  try {
    const { amount } = req.body;
    if (amount < TRANSFER_OTP_THRESHOLD) {
      return sendError(res, `OTP only required for transfers above ₹${TRANSFER_OTP_THRESHOLD}`, 400);
    }
    const otp = await otpService.createOTP(req.userId, 'transfer');
    return sendSuccess(res, `OTP sent (check server logs for simulated OTP)`, {
      expiresAt: otp.expiresAt,
      expiryMinutes: otp.expiryMinutes,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/transactions/transfer
const transfer = async (req, res, next) => {
  try {
    const { recipient, amount, note, otp } = req.body;

    // OTP required for large transfers
    if (amount >= TRANSFER_OTP_THRESHOLD) {
      if (!otp) return sendError(res, `OTP is required for transfers above ₹${TRANSFER_OTP_THRESHOLD}`, 400);
      const otpResult = await otpService.verifyOTP(req.userId, otp, 'transfer');
      if (!otpResult.valid) return sendError(res, otpResult.message, 400);
    }

    const result = await walletService.transfer(req.userId, recipient, amount, note);
    return sendSuccess(res, 'Transfer successful', result);
  } catch (err) {
    if (err.status) return sendError(res, err.message, err.status);
    next(err);
  }
};

module.exports = { deposit, withdraw, transfer, requestTransferOTP };