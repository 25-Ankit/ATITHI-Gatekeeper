import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import env from './config/env.js';
import healthRoutes from './routes/health.routes.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';
import { originCheck } from './middleware/originCheck.js';
import { generateCsrfToken, doubleCsrfProtection } from './middleware/csrf.js';
import { requireDatabase } from './middleware/requireDatabase.js';
import { createAuthRouter } from './routes/auth.routes.js';
import adminRoutes from './routes/admin.routes.js';
import residentRoutes from './routes/resident.routes.js';
import guardRoutes from './routes/guard.routes.js';

const app = express();

// CORS — configured for credentials (never wildcard in production)
const corsOptions = {
  origin: (origin, callback) => {
    // Non-browser or same-origin requests carry no Origin header
    if (!origin) return callback(null, true);
    if (env.isAllowedOrigin(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
};
app.use(cors(corsOptions));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Origin validation for state-changing requests
app.use(originCheck);

// Simple liveness check (no auth, no CSRF)
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'ATITHI Visitor Management System',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/health', healthRoutes);

// CSRF token endpoint — must be registered BEFORE doubleCsrfProtection
// so the frontend can fetch a token without needing one first.
app.get('/api/csrf-token', (req, res) => {
  const csrfToken = generateCsrfToken(req, res);
  res.status(200).json({ csrfToken });
});

// Apply CSRF protection to all subsequent state-changing API routes
app.use(doubleCsrfProtection);

// Guard all database-dependent API endpoints against running without MongoDB
app.use('/api', requireDatabase);

// Auth routes — rate limiter applied per-route inside createAuthRouter
const authRouter = express.Router();
createAuthRouter(authRouter);
app.use('/api', authRouter);

// Domain business logic routes (protected by requireAuth and requireRole per router)
app.use('/api/admin', adminRoutes);
app.use('/api/resident', residentRoutes);
app.use('/api/guard', guardRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
