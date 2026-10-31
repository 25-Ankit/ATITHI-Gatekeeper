import { ApiError } from '../utils/ApiError.js';

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, _req, res, _next) {
  const statusCode =
    (err instanceof ApiError && err.statusCode) ||
    err.statusCode ||
    err.status ||
    (err.name === 'ForbiddenError' ? 403 : 500);

  const message =
    statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'An error occurred';

  if (statusCode >= 500) {
    console.error('[error]', err.message, err.stack);
  }

  res.status(statusCode).json({
    success: false,
    error: message,
  });
}
