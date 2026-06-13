const otpService = require('../services/otp.service');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// POST /api/otp/send
const sendOTP = async (req, res, next) => {
  try {
    const { purpose } = req.body;
    const otp = await otpService.createOTP(req.userId, purpose);
    return sendSuccess(res, 'OTP sent (check server logs for simulated OTP)', {
      expiresAt: otp.expiresAt,
      expiryMinutes: otp.expiryMinutes,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/otp/verify
const verifyOTP = async (req, res, next) => {
  try {
    const { code, purpose } = req.body;
    const result = await otpService.verifyOTP(req.userId, code, purpose);
    if (!result.valid) return sendError(res, result.message, 400);
    return sendSuccess(res, 'OTP verified successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = { sendOTP, verifyOTP };