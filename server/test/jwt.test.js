/**
 * jwt.test.js
 * Unit tests for server/utils/jwt.js
 */
import { describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';
import { signSessionToken, verifySessionToken, generateSessionId } from '../utils/jwt.js';

// JWT_SECRET is injected by setup.js before these tests run

describe('jwt utils', () => {
  const validPayload = { sub: '507f1f77bcf86cd799439011', sid: 'test-session-id' };

  describe('generateSessionId', () => {
    it('returns a non-empty string', () => {
      const id = generateSessionId();
      expect(typeof id).toBe('string');
      expect(id.length).toBeGreaterThan(0);
    });

    it('returns a UUID-formatted string', () => {
      const id = generateSessionId();
      expect(id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
    });

    it('produces unique IDs', () => {
      const ids = new Set(Array.from({ length: 20 }, () => generateSessionId()));
      expect(ids.size).toBe(20);
    });
  });

  describe('signSessionToken', () => {
    it('returns a JWT string with three parts', () => {
      const token = signSessionToken(validPayload);
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3);
    });

    it('different calls produce different tokens (jwtid randomness)', () => {
      const t1 = signSessionToken(validPayload);
      const t2 = signSessionToken(validPayload);
      expect(t1).not.toBe(t2);
    });
  });

  describe('verifySessionToken', () => {
    it('returns valid:true for a freshly signed token', () => {
      const token = signSessionToken(validPayload);
      const result = verifySessionToken(token);
      expect(result.valid).toBe(true);
      expect(result.payload.sub).toBe(validPayload.sub);
      expect(result.payload.sid).toBe(validPayload.sid);
    });

    it('returns valid:false for a tampered token', () => {
      const token = signSessionToken(validPayload);
      // Corrupt the signature portion
      const [h, p] = token.split('.');
      const tampered = `${h}.${p}.invalidsignature`;
      const result = verifySessionToken(tampered);
      expect(result.valid).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('returns valid:false for an empty string', () => {
      const result = verifySessionToken('');
      expect(result.valid).toBe(false);
    });

    it('returns valid:false for a token signed with a different secret', () => {
      const badToken = jwt.sign(
        { sub: 'x', sid: 'y' },
        'completely-different-secret-value-here!!',
        { expiresIn: 86400 },
      );
      const result = verifySessionToken(badToken);
      expect(result.valid).toBe(false);
    });

    it('returns valid:false for a structurally malformed string', () => {
      const result = verifySessionToken('not.a.jwt.at.all');
      expect(result.valid).toBe(false);
    });
  });
});
