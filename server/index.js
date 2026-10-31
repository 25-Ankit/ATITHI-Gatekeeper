import { createServer } from 'http';
import app from './app.js';
import env from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { initSocketServer } from './realtime/socketServer.js';

async function startServer() {
  await connectDatabase();

  // Create single HTTP server hosting both Express and Socket.IO
  const server = createServer(app);
  initSocketServer(server);

  server.listen(env.port, '0.0.0.0', () => {
    console.log(`[server] ATITHI API running on http://0.0.0.0:${env.port}`);
    console.log(`[server] Environment: ${env.nodeEnv}`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] ${signal} received, shutting down...`);
    const forceExitTimer = setTimeout(() => {
      console.error('[server] Forcing exit after shutdown timeout');
      process.exit(1);
    }, 5000);
    forceExitTimer.unref();

    server.close(async () => {
      try {
        await disconnectDatabase();
        console.log('[server] Shut down cleanly');
        process.exit(0);
      } catch (err) {
        console.error('[server] Error during database disconnect:', err.message);
        process.exit(1);
      }
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('[server] Failed to start:', err.message);
  process.exit(1);
});
