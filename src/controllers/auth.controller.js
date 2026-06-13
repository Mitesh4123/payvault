const User = require('../models/User');
const Wallet = require('../models/Wallet');
const { generateTokens, verifyToken } = require('../utils/generateToken');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;

    // Create user (password gets hashed by pre-save hook)
    const user = await User.create({ name, email, phone, passwordHash: password });

    // Auto-create wallet for new user
    const wallet = await Wallet.create({ userId: user._id });

    const { accessToken, refreshToken } = generateTokens(user._id);

    return sendSuccess(
      res,
      'Registration successful',
      {
        user: { id: user._id, name: user.name, email: user.email, phone: user.phone },
        wallet: { walletId: wallet.walletId, balance: wallet.balance, currency: wallet.currency },
        accessToken,
        refreshToken,
      },
      201
    );
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Explicitly select passwordHash (it's excluded by default)
    const user = await User.findOne({ email }).select('+passwordHash');

    if (!user || !(await user.comparePassword(password))) {
      return sendError(res, 'Invalid email or password', 401);
    }

    if (!user.isActive) {
      return sendError(res, 'Account is deactivated. Contact support.', 403);
    }

    const { accessToken, refreshToken } = generateTokens(user._id);

    return sendSuccess(res, 'Login successful', {
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/refresh
const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return sendError(res, 'Refresh token is required', 400);
    }

    const decoded = verifyToken(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user || !user.isActive) {
      return sendError(res, 'Invalid refresh token', 401);
    }

    const tokens = generateTokens(user._id);

    return sendSuccess(res, 'Token refreshed', tokens);
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      return sendError(res, 'Invalid or expired refresh token', 401);
    }
    next(err);
  }
};

module.exports = { register, login, refresh };