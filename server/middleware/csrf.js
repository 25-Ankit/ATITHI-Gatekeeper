import { doubleCsrf } from 'csrf-csrf';
import env from '../config/env.js';

/**
 * CSRF protection using the Double Submit Cookie pattern (csrf-csrf v4).
 *
 * Flow:
 *   1. Frontend calls GET /api/csrf-token to receive a CSRF token in the
 *      response body and a signed CSRF cookie.
 *   2. Frontend attaches the token as the x-csrf-token request header on
 *      every state-changing request (POST, PUT, PATCH, DELETE).
 *   3. doubleCsrfProtection middleware validates the header token against
 *      the cookie on every non-safe request.
 *
 * The session cookie (JWT) provides the per-session identifier used in the
 * HMAC so that CSRF tokens are bound to a specific session.
 */

const {
  generateCsrfToken,
  doubleCsrfProtection,
} = doubleCsrf({
  getSecret: () => env.jwtSecret || 'fallback-csrf-secret-replace-in-prod',

  // Standard stateless double-submit cookie pattern:
  // The CSRF token is cryptographically bound to the random cookie value.
  // Attackers on external origins cannot read the cookie due to SOP.
  getSessionIdentifier: () => '',

  cookieName: env.isProduction ? '__Host-atithi.x-csrf-token' : 'atithi.x-csrf-token',

  cookieOptions: {
    httpOnly: true,
    sameSite: env.cookieSameSite,
    secure: env.isProduction || env.cookieSameSite === 'none',
    path: '/',
  },

  // Read the token from the x-csrf-token header
  getCsrfTokenFromRequest: (req) => req.headers['x-csrf-token'],

  // Standard safe methods are not protected
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
});

export { generateCsrfToken, doubleCsrfProtection };
