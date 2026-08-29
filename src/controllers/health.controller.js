const mongoose = require('mongoose');
const os = require('os');

const getHealthStatus = async (req, res) => {
  const start = Date.now();

  // Check MongoDB connection status
  const dbState = mongoose.connection.readyState;
  const dbStatus = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  }[dbState] || 'unknown';

  // Ping DB to measure latency
  let dbLatencyMs = null;
  try {
    const pingStart = Date.now();
    await mongoose.connection.db.admin().ping();
    dbLatencyMs = Date.now() - pingStart;
  } catch {
    dbLatencyMs = null;
  }

  const uptimeSeconds = process.uptime();
  const uptimeFormatted = formatUptime(uptimeSeconds);

  const memoryUsage = process.memoryUsage();

  const status = dbState === 1 ? 'healthy' : 'degraded';
  const statusCode = status === 'healthy' ? 200 : 503;

  return res.status(statusCode).json({
    success: status === 'healthy',
    status,
    timestamp: new Date().toISOString(),
    responseTimeMs: Date.now() - start,
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    uptime: {
      seconds: Math.floor(uptimeSeconds),
      formatted: uptimeFormatted,
    },
    database: {
      status: dbStatus,
      latencyMs: dbLatencyMs,
      host: mongoose.connection.host || 'unknown',
    },
    system: {
      platform: os.platform(),
      nodeVersion: process.version,
      memoryUsedMB: Math.round(memoryUsage.heapUsed / 1024 / 1024),
      memoryTotalMB: Math.round(memoryUsage.heapTotal / 1024 / 1024),
      cpuCount: os.cpus().length,
    },
  });
};

function formatUptime(seconds) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

module.exports = { getHealthStatus };