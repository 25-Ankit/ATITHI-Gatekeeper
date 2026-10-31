import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import env from '../config/env.js';

export function signSessionToken(payload) {
  const { sub, sid } = payload;
  return jwt.sign({ sub, sid }, env.jwtSecret, {
    issuer: env.jwtIssuer,
    audience: env.jwtAudience,
    expiresIn: env.sessionTtlSeconds,
    jwtid: randomUUID(),
  });
}

export function verifySessionToken(token) {
  try {
    const decoded = jwt.verify(token, env.jwtSecret, {
      issuer: env.jwtIssuer,
      audience: env.jwtAudience,
    });
    return { valid: true, payload: decoded };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

export function generateSessionId() {
  return randomUUID();
}
