import { isDatabaseConnected } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Middleware that ensures MongoDB is connected before handling requests that require the database.
 * Prevents hanging buffering timeouts and immediately returns 503 with a diagnostic error.
 */
export function requireDatabase(_req, _res, next) {
  if (!isDatabaseConnected()) {
    return next(
      new ApiError(
        503,
        'Database connection is unavailable. Please ensure MongoDB is configured, running, and accessible.',
      ),
    );
  }
  next();
}
