// src/routes/health.js
import { Router } from 'express';
import { getDBStatus } from '../config/db.js';

const router = Router();

// GET /api/health — public liveness probe
router.get('/', (req, res) => {
  const dbStatus = getDBStatus();
  const healthy = dbStatus === 'connected';

  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    db: dbStatus,
    uptime: process.uptime().toFixed(2) + 's',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

export default router;
