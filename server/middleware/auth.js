import env from '../config/env.js';
import { verifySessionToken } from '../utils/jwt.js';
import { getSession, touchSession } from '../services/sessionService.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export function requireAuth(req, _res, next) {
  (async () => {
    try {
      if (!env.jwtSecret) {
        return next(new ApiError(500, 'Auth not configured'));
      }

      const token = req.cookies?.[env.cookieName];
      if (!token) {
        return next(new ApiError(401, 'Authentication required'));
      }

      const result = verifySessionToken(token);
      if (!result.valid) {
        return next(new ApiError(401, 'Invalid or expired session'));
      }

      const { sub: userId, sid: sessionId } = result.payload;

      const session = await getSession(sessionId);
      if (!session || !session.isValid()) {
        return next(new ApiError(401, 'Session is no longer valid'));
      }

      // passwordHash is select:false — this query does not return the hash
      const user = await User.findById(userId)
        .populate('flatId', 'wing flatNumber')
        .populate('assignedGateIds', 'name code location');
      if (!user) {
        return next(new ApiError(401, 'User not found'));
      }
      if (!user.isActive) {
        return next(new ApiError(401, 'Account is deactivated'));
      }

      await touchSession(sessionId);

      req.user = user;
      req.sessionId = sessionId;
      next();
    } catch (err) {
      next(new ApiError(401, 'Authentication failed'));
    }
  })();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'Insufficient permissions'));
    }
    next();
  };
}

export function setAuthCookie(res, token) {
  const sameSite = env.cookieSameSite;
  const secure = env.isProduction || sameSite === 'none';
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    maxAge: env.sessionTtlSeconds * 1000,
  });
}

export function clearAuthCookie(res) {
  const sameSite = env.cookieSameSite;
  const secure = env.isProduction || sameSite === 'none';
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
  });
}
