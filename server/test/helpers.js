import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import { hashPassword } from '../utils/password.js';
import { createSession } from '../services/sessionService.js';
import { signSessionToken } from '../utils/jwt.js';
import request from 'supertest';
import app from '../app.js';
import env from '../config/env.js';

export async function createUser({
  fullName,
  username,
  password = 'TestPassword123!',
  role,
  email,
  phone = '',
  isActive = true,
  flatId = null,
  assignedGateIds = [],
}) {
  const passwordHash = await hashPassword(password);
  return User.create({
    fullName,
    username: username.toLowerCase(),
    email,
    phone,
    passwordHash,
    role,
    isActive,
    flatId,
    assignedGateIds,
  });
}

export async function createSessionForUser(userId, { expiresInHours = 24 } = {}) {
  const sessionId = `${userId}-${Date.now()}-${Math.random()}`;
  const expiresAt = new Date(Date.now() + expiresInHours * 3600 * 1000);
  return AuthSession.create({ sessionId, userId, expiresAt });
}

export function extractCookie(setCookieHeaders, name) {
  if (!setCookieHeaders) return null;
  const headers = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders];
  for (const h of headers) {
    if (h.startsWith(`${name}=`)) {
      return h.split(';')[0].split('=')[1];
    }
  }
  return null;
}

/**
 * Returns auth & csrf headers for direct supertest authenticated calls
 */
export async function getAuthHeaders(user) {
  const session = await createSession(user._id);
  const token = signSessionToken({ sub: String(user._id), sid: session.sessionId });
  const authCookie = `${env.cookieName}=${token}`;

  const csrfRes = await request(app).get('/api/csrf-token');
  const csrfToken = csrfRes.body.csrfToken;
  const setCookie = csrfRes.headers['set-cookie'];
  const csrfCookie = setCookie?.find((c) => c.includes('csrf-token'))?.split(';')[0] || '';

  return {
    authCookie,
    csrfToken,
    csrfCookie,
    cookieHeader: `${authCookie}; ${csrfCookie}`,
  };
}
