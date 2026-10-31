import crypto from 'crypto';
import env from '../config/env.js';

/**
 * Generates an unpredictable, cryptographically secure 6-digit PIN.
 * Preserves leading zeroes by formatting as a 6-character zero-padded string.
 * @returns {string} e.g. "012345"
 */
export function generateSecurePin() {
  const number = crypto.randomInt(0, 1_000_000);
  return number.toString().padStart(6, '0');
}

/**
 * Computes a keyed HMAC-SHA256 digest of a visitor PIN using the dedicated PIN_HASH_SECRET.
 * @param {string} pin
 * @returns {string} Hex-encoded HMAC digest
 */
export function hashPin(pin) {
  if (typeof pin !== 'string' || !/^\d{6}$/.test(pin)) {
    throw new Error('PIN must be a 6-digit numeric string');
  }

  const secret = env.pinHashSecret;
  if (!secret || secret.length < 32) {
    throw new Error('PIN_HASH_SECRET must be configured and at least 32 characters long');
  }

  return crypto.createHmac('sha256', secret).update(pin).digest('hex');
}

/**
 * Performs a constant-time comparison between a candidate PIN and a stored HMAC digest.
 * @param {string} pin
 * @param {string} storedDigest
 * @returns {boolean}
 */
export function verifyPin(pin, storedDigest) {
  if (!pin || !storedDigest) return false;
  try {
    const candidateDigest = hashPin(pin);
    const candidateBuffer = Buffer.from(candidateDigest, 'hex');
    const storedBuffer = Buffer.from(storedDigest, 'hex');

    if (candidateBuffer.length !== storedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(candidateBuffer, storedBuffer);
  } catch {
    return false;
  }
}
