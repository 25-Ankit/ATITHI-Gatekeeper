import env from '../config/env.js';
import { isDatabaseConnected } from '../config/database.js';
import { verifySessionToken } from '../utils/jwt.js';
import { getSession } from '../services/sessionService.js';
import User from '../models/User.js';

function parseCookies(cookieHeader) {
  const list = {};
  if (!cookieHeader) return list;

  cookieHeader.split(';').forEach((cookie) => {
    const parts = cookie.split('=');
    const name = parts.shift()?.trim();
    if (name) {
      list[name] = decodeURI(parts.join('='));
    }
  });

  return list;
}

/**
 * Socket.IO authentication middleware.
 * Authenticates handshakes using the HTTP-only session cookie.
 */
export async function socketAuthMiddleware(socket, next) {
  try {
    if (!isDatabaseConnected()) {
      return next(new Error('Authentication error: Database connection is unavailable'));
    }

    const cookieHeader = socket.handshake.headers?.cookie;
    if (!cookieHeader) {
      return next(new Error('Authentication error: Missing session cookie'));
    }

    const cookies = parseCookies(cookieHeader);
    const token = cookies[env.cookieName];
    if (!token) {
      return next(new Error('Authentication error: Session cookie not found'));
    }

    const verified = verifySessionToken(token);
    if (!verified.valid) {
      return next(new Error('Authentication error: Invalid or expired token'));
    }

    const { sub: userId, sid: sessionId } = verified.payload;

    const session = await getSession(sessionId);
    if (!session || !session.isValid()) {
      return next(new Error('Authentication error: Session is no longer valid'));
    }

    const user = await User.findById(userId)
      .populate('flatId', 'wing flatNumber')
      .populate('assignedGateIds', 'name code location');

    if (!user) {
      return next(new Error('Authentication error: User not found'));
    }

    if (!user.isActive) {
      return next(new Error('Authentication error: Account is deactivated'));
    }

    socket.user = user;
    socket.sessionId = sessionId;
    next();
  } catch (err) {
    next(new Error(`Authentication failed: ${err.message}`));
  }
}
