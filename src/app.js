const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
const { generalLimiter, transferLimiter } = require('./middleware/rateLimiter');
const { sanitize } = require('./middleware/sanitize');
const errorHandler = require('./middleware/errorHandler');
const { getHealthStatus } = require('./controllers/health.controller');

const authRoutes = require('./routes/auth.routes');
const walletRoutes = require('./routes/wallet.routes');
const transactionRoutes = require('./routes/transaction.routes');
const otpRoutes = require('./routes/otp.routes');

const app = express();

// ── Security headers ──
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// ── CORS ──
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    'https://payvault-ui.vercel.app',
  ],
  credentials: true,
}));

// ── Body parser ──
app.use(express.json({ limit: '10kb' })); // prevent oversized payloads

// ── NoSQL injection protection ──
app.use(sanitize);

// ── General rate limit ──
app.use(generalLimiter);

// ── Swagger docs ──
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ── Health check (enhanced) ──
app.get('/health', getHealthStatus);

// ── Routes ──
app.use('/api/auth', authRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/transactions', transferLimiter, transactionRoutes);
app.use('/api/otp', otpRoutes);

// ── 404 handler ──
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ── Global error handler ──
app.use(errorHandler);

module.exports = app;