const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');

// Deposit funds into wallet
const deposit = async (userId, amount, note) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const wallet = await Wallet.findOne({ userId }).session(session);
    if (!wallet) throw { status: 404, message: 'Wallet not found' };
    if (!wallet.isActive) throw { status: 403, message: 'Wallet is inactive' };

    wallet.balance += amount;
    await wallet.save({ session });

    const transaction = await Transaction.create(
      [
        {
          transactionId: uuidv4(),
          type: 'deposit',
          amount,
          walletId: wallet._id,
          balanceAfter: wallet.balance,
          status: 'success',
          note: note || 'Deposit',
        },
      ],
      { session }
    );

    await session.commitTransaction();
    return { wallet, transaction: transaction[0] };
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

// Withdraw funds from wallet
const withdraw = async (userId, amount, note) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const wallet = await Wallet.findOne({ userId }).session(session);
    if (!wallet) throw { status: 404, message: 'Wallet not found' };
    if (!wallet.isActive) throw { status: 403, message: 'Wallet is inactive' };
    if (wallet.balance < amount) throw { status: 400, message: 'Insufficient balance' };

    wallet.balance -= amount;
    await wallet.save({ session });

    const transaction = await Transaction.create(
      [
        {
          transactionId: uuidv4(),
          type: 'withdraw',
          amount,
          walletId: wallet._id,
          balanceAfter: wallet.balance,
          status: 'success',
          note: note || 'Withdrawal',
        },
      ],
      { session }
    );

    await session.commitTransaction();
    return { wallet, transaction: transaction[0] };
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

// Atomic peer-to-peer transfer
const transfer = async (senderId, recipientIdentifier, amount, note) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Find sender wallet
    const senderWallet = await Wallet.findOne({ userId: senderId }).session(session);
    if (!senderWallet) throw { status: 404, message: 'Sender wallet not found' };
    if (!senderWallet.isActive) throw { status: 403, message: 'Your wallet is inactive' };
    if (senderWallet.balance < amount) throw { status: 400, message: 'Insufficient balance' };

    // Find recipient by phone or email
    const User = require('../models/User');
    const recipient = await User.findOne({
      $or: [{ email: recipientIdentifier }, { phone: recipientIdentifier }],
    });
    if (!recipient) throw { status: 404, message: 'Recipient not found' };
    if (recipient._id.toString() === senderId.toString())
      throw { status: 400, message: 'Cannot transfer to yourself' };

    const recipientWallet = await Wallet.findOne({ userId: recipient._id }).session(session);
    if (!recipientWallet) throw { status: 404, message: 'Recipient wallet not found' };
    if (!recipientWallet.isActive) throw { status: 403, message: 'Recipient wallet is inactive' };

    // Debit sender
    senderWallet.balance -= amount;
    await senderWallet.save({ session });

    // Credit recipient
    recipientWallet.balance += amount;
    await recipientWallet.save({ session });

    const txId = uuidv4();

    // Create both transaction records atomically
    await Transaction.create(
  [
    {
      transactionId: `${txId}-debit`,
      type: 'transfer_debit',
      amount,
      walletId: senderWallet._id,
      counterpartyWalletId: recipientWallet._id,
      balanceAfter: senderWallet.balance,
      status: 'success',
      note: note || `Transfer to ${recipient.name}`,
    },
    {
      transactionId: `${txId}-credit`,
      type: 'transfer_credit',
      amount,
      walletId: recipientWallet._id,
      counterpartyWalletId: senderWallet._id,
      balanceAfter: recipientWallet.balance,
      status: 'success',
      note: note || `Transfer from ${recipient.name}`,
    },
  ],
  { session, ordered: true }
);

    await session.commitTransaction();

    return {
      senderBalance: senderWallet.balance,
      recipient: { name: recipient.name, phone: recipient.phone },
      amount,
    };
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

module.exports = { deposit, withdraw, transfer };