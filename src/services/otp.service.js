const OTP = require('../models/OTP');

// Generate a 6-digit OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// Create and store OTP
const createOTP = async (userId, purpose) => {
  // Invalidate any existing unused OTPs for this user+purpose
  await OTP.deleteMany({ userId, purpose, used: false });

  const code = generateOTP();
  const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES) || 5;
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

  await OTP.create({ userId, code, purpose, expiresAt });

  // In production this would send via SMS. We log it for simulation.
  console.log(`[OTP SIMULATION] User ${userId} | Purpose: ${purpose} | Code: ${code} | Expires: ${expiresAt}`);

  return { code, expiresAt, expiryMinutes };
};

// Verify OTP
const verifyOTP = async (userId, code, purpose) => {
  const otp = await OTP.findOne({ userId, purpose, used: false });

  if (!otp) return { valid: false, message: 'No active OTP found. Please request a new one.' };
  if (otp.expiresAt < new Date()) return { valid: false, message: 'OTP has expired. Please request a new one.' };
  if (otp.code !== code) return { valid: false, message: 'Invalid OTP.' };

  // Mark as used
  otp.used = true;
  await otp.save();

  return { valid: true };
};

module.exports = { createOTP, verifyOTP };