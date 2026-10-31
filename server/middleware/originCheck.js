import env from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function isAllowedOrigin(origin) {
  return env.isAllowedOrigin(origin);
}

/**
 * Rejects state-changing requests that carry an Origin header pointing to a
 * disallowed origin. Requests that carry no Origin header are allowed through
 * — they originate either from the same origin or from non-browser clients
 * (curl, server-to-server), neither of which is a cross-site request.
 */
export function originCheck(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.headers.origin;

  // No Origin header → not a cross-origin request; allow it
  if (!origin) {
    return next();
  }

  if (!isAllowedOrigin(origin)) {
    return next(new ApiError(403, 'Origin not allowed'));
  }

  next();
}
