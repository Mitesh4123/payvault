const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// GET /api/wallet/balance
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

// GET /api/wallet/transactions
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

// GET /api/wallet/summary
// Returns aggregated stats: total deposited, withdrawn, sent, received, net balance
const getSummary = async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({ userId: req.userId });
    if (!wallet) return sendError(res, 'Wallet not found', 404);

    const summary = await Transaction.aggregate([
      { $match: { walletId: wallet._id } },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    // Format into a clean object
    const result = {
      deposit:         { total: 0, count: 0 },
      withdraw:        { total: 0, count: 0 },
      transfer_debit:  { total: 0, count: 0 },
      transfer_credit: { total: 0, count: 0 },
    };

    summary.forEach(({ _id, total, count }) => {
      if (result[_id] !== undefined) {
        result[_id] = { total, count };
      }
    });

    return sendSuccess(res, 'Wallet summary fetched', {
      currentBalance: wallet.balance,
      currency: wallet.currency,
      totalDeposited:  result.deposit.total,
      totalWithdrawn:  result.withdraw.total,
      totalSent:       result.transfer_debit.total,
      totalReceived:   result.transfer_credit.total,
      netFlow: result.deposit.total + result.transfer_credit.total
             - result.withdraw.total - result.transfer_debit.total,
      transactionCounts: {
        deposits:  result.deposit.count,
        withdrawals: result.withdraw.count,
        transfersSent: result.transfer_debit.count,
        transfersReceived: result.transfer_credit.count,
      },
    });
  } catch (err) { next(err); }
};

module.exports = { getBalance, getTransactions, getSummary };