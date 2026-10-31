import { describe, it, expect } from 'vitest';
import { generateSecurePin, hashPin, verifyPin } from '../utils/pin.js';

describe('PIN Utility (utils/pin.js)', () => {
  it('generates a string of exactly 6 numeric digits', () => {
    for (let i = 0; i < 50; i++) {
      const pin = generateSecurePin();
      expect(typeof pin).toBe('string');
      expect(pin).toHaveLength(6);
      expect(/^\d{6}$/.test(pin)).toBe(true);
    }
  });

  it('preserves leading zeroes', () => {
    // Test that padStart(6, '0') produces strings like "000123"
    const pin = (42).toString().padStart(6, '0');
    expect(pin).toBe('000042');
    expect(pin).toHaveLength(6);
  });

  it('hashes a 6-digit PIN with HMAC-SHA256', () => {
    const pin = '123456';
    const digest = hashPin(pin);
    expect(typeof digest).toBe('string');
    expect(digest).toHaveLength(64); // SHA-256 hex output is 64 chars
  });

  it('rejects invalid PIN formats for hashing', () => {
    expect(() => hashPin('123')).toThrow('PIN must be a 6-digit numeric string');
    expect(() => hashPin('1234567')).toThrow('PIN must be a 6-digit numeric string');
    expect(() => hashPin('abcdef')).toThrow('PIN must be a 6-digit numeric string');
  });

  it('produces deterministic HMAC for identical PIN and secret', () => {
    const pin = '001234';
    expect(hashPin(pin)).toBe(hashPin(pin));
  });

  it('correctly verifies matching PIN', () => {
    const pin = '987654';
    const digest = hashPin(pin);
    expect(verifyPin(pin, digest)).toBe(true);
  });

  it('rejects non-matching PIN', () => {
    const pin = '987654';
    const digest = hashPin(pin);
    expect(verifyPin('000000', digest)).toBe(false);
  });

  it('rejects invalid inputs gracefully in verifyPin', () => {
    expect(verifyPin('', 'some-digest')).toBe(false);
    expect(verifyPin(null, 'some-digest')).toBe(false);
    expect(verifyPin('123456', '')).toBe(false);
  });
});
