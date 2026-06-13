const { verifyToken } = require('../utils/generateToken');
const { sendError } = require('../utils/apiResponse');

const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendError(res, 'Access denied. No token provided.', 401);
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyToken(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return sendError(res, 'Token expired. Please refresh your token.', 401);
    }
    return sendError(res, 'Invalid token.', 401);
  }
};

module.exports = { protect };