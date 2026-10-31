import { z } from 'zod';
import User from '../models/User.js';
import { verifyPassword } from '../utils/password.js';
import { signSessionToken } from '../utils/jwt.js';
import { createSession, revokeSession } from '../services/sessionService.js';
import { requireAuth, setAuthCookie, clearAuthCookie } from '../middleware/auth.js';
import { loginRateLimiter } from '../middleware/loginRateLimiter.js';
import { ApiError } from '../utils/ApiError.js';

const loginSchema = z.object({
  username: z.string().min(1).max(100).optional(),
  email: z.string().email().max(200).optional(),
  password: z.string().min(1).max(200),
}).refine(
  (data) => data.username || data.email,
  { message: 'Either username or email is required' },
);

export function safeUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    username: user.username,
    email: user.email ?? null,
    phone: user.phone ?? '',
    role: user.role,
    flatId: user.flatId ?? null,
    assignedGateIds: user.assignedGateIds ?? [],
    isActive: user.isActive,
  };
}

async function loginHandler(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new ApiError(400, 'Invalid input'));
    }

    const { username, email, password } = parsed.data;

    let query;
    if (email) {
      query = { email: email.toLowerCase() };
    } else if (username) {
      const lower = username.toLowerCase();
      query = lower.includes('@') ? { email: lower } : { username: lower };
    }

    // passwordHash is select:false — must explicitly include it
    const user = await User.findOne(query)
      .select('+passwordHash')
      .populate('flatId', 'wing flatNumber')
      .populate('assignedGateIds', 'name code location');
    if (!user) {
      return next(new ApiError(401, 'Invalid credentials'));
    }

    const match = await verifyPassword(password, user.passwordHash);
    if (!match) {
      return next(new ApiError(401, 'Invalid credentials'));
    }

    if (!user.isActive) {
      // Return same message — do not reveal whether account exists or is inactive
      return next(new ApiError(401, 'Invalid credentials'));
    }

    const session = await createSession(user._id);
    const token = signSessionToken({ sub: String(user._id), sid: session.sessionId });

    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      data: { user: safeUser(user) },
    });
  } catch (err) {
    next(err);
  }
}

async function logoutHandler(req, res, next) {
  try {
    if (req.sessionId) {
      await revokeSession(req.sessionId);
    }
    clearAuthCookie(res);
    return res.status(200).json({ success: true, message: 'Logged out' });
  } catch (err) {
    next(err);
  }
}

async function meHandler(req, res) {
  return res.status(200).json({
    success: true,
    data: { user: safeUser(req.user) },
  });
}

export function createAuthRouter(router) {
  // Rate limiter applied only to the login route
  router.post('/auth/login', loginRateLimiter, loginHandler);
  router.post('/auth/logout', requireAuth, logoutHandler);
  router.get('/auth/me', requireAuth, meHandler);
  return router;
}
