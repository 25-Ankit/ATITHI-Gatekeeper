import { Router } from 'express';
import { isDatabaseConnected } from '../config/database.js';

const router = Router();

router.get('/live', (_req, res) => {
  res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString(),
  });
});

router.get('/ready', async (_req, res) => {
  const dbConnected = isDatabaseConnected();

  const checks = {
    database: {
      connected: dbConnected,
      readyState: dbConnected ? 1 : 0,
    },
  };

  const ready = dbConnected;

  res.status(ready ? 200 : 503).json({
    status: ready ? 'ready' : 'not_ready',
    timestamp: new Date().toISOString(),
    checks,
  });
});

export default router;
