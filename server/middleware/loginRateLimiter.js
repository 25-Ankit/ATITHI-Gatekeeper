import rateLimit from 'express-rate-limit';
import env from '../config/env.js';

export const loginRateLimiter = rateLimit({
  windowMs: env.loginRateWindowMs,
  limit: () => env.loginRateMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many login attempts. Please try again later.',
  },
});
