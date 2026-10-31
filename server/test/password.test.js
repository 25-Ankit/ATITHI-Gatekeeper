/**
 * password.test.js
 * Unit tests for server/utils/password.js
 */
import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from '../utils/password.js';

describe('password utils', () => {
  describe('hashPassword', () => {
    it('returns a bcrypt hash string', async () => {
      const hash = await hashPassword('MySecret123');
      expect(typeof hash).toBe('string');
      // bcrypt hashes start with $2b$
      expect(hash).toMatch(/^\$2b\$/);
    });

    it('produces a different hash each call (salted)', async () => {
      const h1 = await hashPassword('same');
      const h2 = await hashPassword('same');
      expect(h1).not.toBe(h2);
    });

    it('produces a hash of expected length', async () => {
      const hash = await hashPassword('test');
      expect(hash.length).toBeGreaterThanOrEqual(60);
    });
  });

  describe('verifyPassword', () => {
    it('returns true for the correct password', async () => {
      const hash = await hashPassword('CorrectHorse');
      const result = await verifyPassword('CorrectHorse', hash);
      expect(result).toBe(true);
    });

    it('returns false for an incorrect password', async () => {
      const hash = await hashPassword('CorrectHorse');
      const result = await verifyPassword('WrongHorse', hash);
      expect(result).toBe(false);
    });

    it('returns false for an empty string against a real hash', async () => {
      const hash = await hashPassword('notempty');
      const result = await verifyPassword('', hash);
      expect(result).toBe(false);
    });

    it('is case-sensitive', async () => {
      const hash = await hashPassword('Password');
      expect(await verifyPassword('password', hash)).toBe(false);
      expect(await verifyPassword('Password', hash)).toBe(true);
    });
  });
});
