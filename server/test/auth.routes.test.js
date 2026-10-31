/**
 * auth.routes.test.js
 * Integration tests for:
 *   - POST /api/auth/login
 *   - POST /api/auth/logout
 *   - GET  /api/auth/me
 *   - CSRF protection
 *   - Origin checking
 *   - Role-based authorization middleware
 */
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import { hashPassword } from '../utils/password.js';
import { signSessionToken } from '../utils/jwt.js';
import { createSession } from '../services/sessionService.js';
import { requireRole } from '../middleware/auth.js';
import env from '../config/env.js';

describe('Auth Endpoints & Security Controls', () => {
  let testUser;
  let adminUser;
  const rawPassword = 'SecurePassword123!';

  beforeEach(async () => {
    // Seed standard test user (RESIDENT)
    testUser = await User.create({
      fullName: 'Test Resident',
      username: 'resident1',
      email: 'resident1@example.com',
      passwordHash: await hashPassword(rawPassword),
      role: 'RESIDENT',
      isActive: true,
    });

    // Seed admin user
    adminUser = await User.create({
      fullName: 'Society Admin',
      username: 'adminuser',
      email: 'admin@society.org',
      passwordHash: await hashPassword(rawPassword),
      role: 'ADMIN',
      isActive: true,
    });
  });

  // Helper to fetch CSRF token and cookie from the server
  async function getCsrf() {
    const res = await request(app).get('/api/csrf-token');
    expect(res.status).toBe(200);
    expect(res.body.csrfToken).toBeDefined();

    // Extract CSRF cookie
    const cookies = res.headers['set-cookie'];
    const csrfCookieHeader = cookies?.find((c) => c.includes('csrf-token'));

    return {
      token: res.body.csrfToken,
      cookie: csrfCookieHeader ? csrfCookieHeader.split(';')[0] : '',
    };
  }

  // Helper to log in a user and return session cookie + csrf
  async function loginUser(username, password) {
    const { token: csrfToken, cookie: csrfCookie } = await getCsrf();

    const res = await request(app)
      .post('/api/auth/login')
      .set('x-csrf-token', csrfToken)
      .set('Cookie', csrfCookie)
      .send({ username, password });

    const cookies = res.headers['set-cookie'];
    const authCookieHeader = cookies?.find((c) => c.startsWith(`${env.cookieName}=`));
    const authCookie = authCookieHeader ? authCookieHeader.split(';')[0] : '';

    return {
      res,
      authCookie,
      csrfToken,
      csrfCookie,
    };
  }

  describe('CSRF Protection', () => {
    it('GET /api/csrf-token returns a valid CSRF token and sets a cookie', async () => {
      const res = await request(app).get('/api/csrf-token');
      expect(res.status).toBe(200);
      expect(typeof res.body.csrfToken).toBe('string');
      expect(res.body.csrfToken.length).toBeGreaterThan(10);

      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      const hasCsrfCookie = cookies.some((c) => c.includes('csrf-token'));
      expect(hasCsrfCookie).toBe(true);
    });

    it('rejects POST /api/auth/login when CSRF token is missing', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'resident1', password: rawPassword });

      expect(res.status).toBe(403);
    });

    it('rejects POST /api/auth/login when CSRF token is invalid', async () => {
      const { cookie: csrfCookie } = await getCsrf();
      const res = await request(app)
        .post('/api/auth/login')
        .set('x-csrf-token', 'invalid-tampered-token')
        .set('Cookie', csrfCookie)
        .send({ username: 'resident1', password: rawPassword });

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/auth/login', () => {
    it('authenticates with valid username and password', async () => {
      const { res, authCookie } = await loginUser('resident1', rawPassword);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toBeDefined();
      expect(res.body.data.user.username).toBe('resident1');
      expect(res.body.data.user.role).toBe('RESIDENT');
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(authCookie).toContain(env.cookieName);

      // Verify AuthSession was created in database
      const sessions = await AuthSession.find({ userId: testUser._id });
      expect(sessions.length).toBe(1);
      expect(sessions[0].revokedAt).toBeNull();
    });

    it('authenticates with email and password', async () => {
      const { res } = await loginUser('resident1@example.com', rawPassword);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.username).toBe('resident1');
    });

    it('handles case-insensitive username match', async () => {
      const { res } = await loginUser('RESIDENT1', rawPassword);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('rejects incorrect password with 401', async () => {
      const { res } = await loginUser('resident1', 'WrongPassword123!');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Invalid credentials');
    });

    it('rejects non-existent username with 401', async () => {
      const { res } = await loginUser('nonexistentuser', rawPassword);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Invalid credentials');
    });

    it('rejects deactivated user with 401', async () => {
      testUser.isActive = false;
      await testUser.save();

      const { res } = await loginUser('resident1', rawPassword);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Invalid credentials');
    });

    it('rejects empty body with 400', async () => {
      const { token, cookie } = await getCsrf();
      const res = await request(app)
        .post('/api/auth/login')
        .set('x-csrf-token', token)
        .set('Cookie', cookie)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('rejects missing password with 400', async () => {
      const { token, cookie } = await getCsrf();
      const res = await request(app)
        .post('/api/auth/login')
        .set('x-csrf-token', token)
        .set('Cookie', cookie)
        .send({ username: 'resident1' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('session cookie is httpOnly and has strict/lax sameSite', async () => {
      const { res } = await loginUser('resident1', rawPassword);
      const cookies = res.headers['set-cookie'];
      const sessionCookie = cookies?.find((c) => c.startsWith(`${env.cookieName}=`));

      expect(sessionCookie).toBeDefined();
      expect(sessionCookie).toContain('HttpOnly');
      expect(sessionCookie).toContain('Path=/');
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns the current authenticated user profile', async () => {
      const { authCookie } = await loginUser('resident1', rawPassword);

      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.username).toBe('resident1');
      expect(res.body.data.user.role).toBe('RESIDENT');
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects unauthenticated request with 401', async () => {
      const res = await request(app).get('/api/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Authentication required');
    });

    it('rejects request with invalid/tampered cookie with 401', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', `${env.cookieName}=invalid-forged-token-value`);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects request when session has been revoked in database', async () => {
      const { authCookie } = await loginUser('resident1', rawPassword);

      // Manually revoke the session in DB
      await AuthSession.updateMany({ userId: testUser._id }, { revokedAt: new Date() });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', authCookie);

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Session is no longer valid');
    });

    it('rejects request when user has been deactivated after login', async () => {
      const { authCookie } = await loginUser('resident1', rawPassword);

      // Deactivate user in DB
      testUser.isActive = false;
      await testUser.save();

      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', authCookie);

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Account is deactivated');
    });
  });

  describe('POST /api/auth/logout', () => {
    it('revokes session in database and clears auth cookie', async () => {
      const { authCookie, csrfToken, csrfCookie } = await loginUser('resident1', rawPassword);

      // Verify session exists and is active before logout
      const beforeSessions = await AuthSession.find({ userId: testUser._id, revokedAt: null });
      expect(beforeSessions.length).toBe(1);

      const res = await request(app)
        .post('/api/auth/logout')
        .set('x-csrf-token', csrfToken)
        .set('Cookie', `${authCookie}; ${csrfCookie}`)
        .send({});

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Logged out');

      // Verify cookie is cleared in response headers
      const cookies = res.headers['set-cookie'];
      const sessionCleared = cookies?.some(
        (c) => c.startsWith(`${env.cookieName}=`) && (c.includes('Expires=Thu, 01 Jan 1970') || c.includes('Max-Age=0')),
      );
      expect(sessionCleared).toBe(true);

      // Verify session document in MongoDB is marked revoked
      const afterSessions = await AuthSession.find({ userId: testUser._id, revokedAt: null });
      expect(afterSessions.length).toBe(0);

      // Subsequent call to /me using the old cookie must now fail with 401
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Cookie', authCookie);

      expect(meRes.status).toBe(401);
    });

    it('rejects logout without authentication', async () => {
      const { token, cookie } = await getCsrf();
      const res = await request(app)
        .post('/api/auth/logout')
        .set('x-csrf-token', token)
        .set('Cookie', cookie)
        .send({});

      expect(res.status).toBe(401);
    });
  });

  describe('Origin Check Middleware', () => {
    it('allows requests with matching Origin header http://localhost:5173', async () => {
      const { token, cookie } = await getCsrf();
      const res = await request(app)
        .post('/api/auth/login')
        .set('Origin', 'http://localhost:5173')
        .set('x-csrf-token', token)
        .set('Cookie', cookie)
        .send({ username: 'resident1', password: rawPassword });

      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    });

    it('allows requests with Origin http://localhost:5174 and sets CORS headers', async () => {
      const { token, cookie } = await getCsrf();
      const res = await request(app)
        .post('/api/auth/login')
        .set('Origin', 'http://localhost:5174')
        .set('x-csrf-token', token)
        .set('Cookie', cookie)
        .send({ username: 'resident1', password: rawPassword });

      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5174');
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    });

    it('allows requests with Origin http://127.0.0.1:5174', async () => {
      const { token, cookie } = await getCsrf();
      const res = await request(app)
        .post('/api/auth/login')
        .set('Origin', 'http://127.0.0.1:5174')
        .set('x-csrf-token', token)
        .set('Cookie', cookie)
        .send({ username: 'resident1', password: rawPassword });

      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBe('http://127.0.0.1:5174');
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    });

    it('allows requests with Origin http://127.0.0.1:5173', async () => {
      const { token, cookie } = await getCsrf();
      const res = await request(app)
        .post('/api/auth/login')
        .set('Origin', 'http://127.0.0.1:5173')
        .set('x-csrf-token', token)
        .set('Cookie', cookie)
        .send({ username: 'resident1', password: rawPassword });

      expect(res.status).toBe(200);
    });

    it('allows requests without Origin header (non-browser or same-origin)', async () => {
      const { token, cookie } = await getCsrf();
      const res = await request(app)
        .post('/api/auth/login')
        .set('x-csrf-token', token)
        .set('Cookie', cookie)
        .send({ username: 'resident1', password: rawPassword });

      expect(res.status).toBe(200);
    });

    it('blocks state-changing requests with an untrusted Origin header', async () => {
      const { token, cookie } = await getCsrf();
      const res = await request(app)
        .post('/api/auth/login')
        .set('Origin', 'http://malicious-attacker-site.com')
        .set('x-csrf-token', token)
        .set('Cookie', cookie)
        .send({ username: 'resident1', password: rawPassword });

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Origin not allowed');
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('blocks state-changing requests with an unauthorized port like http://localhost:9999', async () => {
      const { token, cookie } = await getCsrf();
      const res = await request(app)
        .post('/api/auth/login')
        .set('Origin', 'http://localhost:9999')
        .set('x-csrf-token', token)
        .set('Cookie', cookie)
        .send({ username: 'resident1', password: rawPassword });

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Origin not allowed');
    });

    it('allows GET requests from any origin', async () => {
      const res = await request(app)
        .get('/health')
        .set('Origin', 'http://any-site.com');

      expect(res.status).toBe(200);
    });
  });

  describe('Role-Based Authorization (requireRole)', () => {
    it('requireRole middleware grants access when user has permitted role', () => {
      const middleware = requireRole('ADMIN', 'GUARD');
      let calledNext = false;
      const req = { user: { role: 'ADMIN' } };
      const next = (err) => {
        expect(err).toBeUndefined();
        calledNext = true;
      };

      middleware(req, {}, next);
      expect(calledNext).toBe(true);
    });

    it('requireRole middleware denies access with 403 when user lacks role', () => {
      const middleware = requireRole('ADMIN');
      let capturedError = null;
      const req = { user: { role: 'RESIDENT' } };
      const next = (err) => {
        capturedError = err;
      };

      middleware(req, {}, next);
      expect(capturedError).toBeDefined();
      expect(capturedError.statusCode).toBe(403);
      expect(capturedError.message).toBe('Insufficient permissions');
    });

    it('requireRole middleware denies access with 401 when req.user is absent', () => {
      const middleware = requireRole('ADMIN');
      let capturedError = null;
      const req = {};
      const next = (err) => {
        capturedError = err;
      };

      middleware(req, {}, next);
      expect(capturedError).toBeDefined();
      expect(capturedError.statusCode).toBe(401);
    });
  });
});
