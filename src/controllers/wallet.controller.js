const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const { sendSuccess, sendError } = require('../utils/apiResponse');

const getBalance = async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({ userId: req.userId });
    if (!wallet) return sendError(res, 'Wallet not found', 404);
    return sendSuccess(res, 'Wallet fetched', {
      walletId: wallet.walletId,
      balance: wallet.balance,
      currency: wallet.currency,
      updatedAt: wallet.updatedAt,
    });
  } catch (err) { next(err); }
};

const getTransactions = async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({ userId: req.userId });
    if (!wallet) return sendError(res, 'Wallet not found', 404);

    const { type, from, to, page = 1, limit = 10 } = req.query;
    const filter = { walletId: wallet._id };
    if (type) filter.type = type;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [transactions, total] = await Promise.all([
      Transaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Transaction.countDocuments(filter),
    ]);

    return sendSuccess(res, 'Transactions fetched', {
      transactions,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) { next(err); }
};

module.exports = { getBalance, getTransactions };