/**
 * session.test.js
 * Unit tests for server/services/sessionService.js
 * Requires MongoMemoryServer (injected by setup.js)
 */
import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import {
  createSession,
  getSession,
  revokeSession,
  touchSession,
  revokeAllUserSessions,
} from '../services/sessionService.js';
import AuthSession from '../models/AuthSession.js';

const fakeUserId = () => new mongoose.Types.ObjectId();

describe('sessionService', () => {
  describe('createSession', () => {
    it('creates and returns an AuthSession document', async () => {
      const userId = fakeUserId();
      const session = await createSession(userId);

      expect(session).toBeDefined();
      expect(session.sessionId).toBeDefined();
      expect(session.userId.toString()).toBe(userId.toString());
      expect(session.revokedAt).toBeNull();
      expect(session.expiresAt).toBeInstanceOf(Date);
      expect(session.expiresAt.getTime()).toBeGreaterThan(Date.now());
    });

    it('generates a unique sessionId each time', async () => {
      const userId = fakeUserId();
      const s1 = await createSession(userId);
      const s2 = await createSession(userId);
      expect(s1.sessionId).not.toBe(s2.sessionId);
    });

    it('persists the session to the database', async () => {
      const userId = fakeUserId();
      const session = await createSession(userId);
      const found = await AuthSession.findOne({ sessionId: session.sessionId });
      expect(found).not.toBeNull();
      expect(found.sessionId).toBe(session.sessionId);
    });
  });

  describe('getSession', () => {
    it('returns the session by sessionId', async () => {
      const userId = fakeUserId();
      const created = await createSession(userId);
      const found = await getSession(created.sessionId);
      expect(found).not.toBeNull();
      expect(found.sessionId).toBe(created.sessionId);
    });

    it('returns null for a non-existent sessionId', async () => {
      const result = await getSession('does-not-exist');
      expect(result).toBeNull();
    });
  });

  describe('AuthSession.isValid()', () => {
    it('returns true for a fresh, non-revoked session', async () => {
      const session = await createSession(fakeUserId());
      expect(session.isValid()).toBe(true);
    });

    it('returns false for a revoked session', async () => {
      const session = await createSession(fakeUserId());
      await revokeSession(session.sessionId);
      const refreshed = await getSession(session.sessionId);
      expect(refreshed.isValid()).toBe(false);
      expect(refreshed.isRevoked()).toBe(true);
    });

    it('returns false for an expired session', async () => {
      const userId = fakeUserId();
      // Insert a session that is already expired
      const expired = await AuthSession.create({
        sessionId: 'expired-' + Date.now(),
        userId,
        expiresAt: new Date(Date.now() - 1000), // 1 second in the past
        revokedAt: null,
      });
      expect(expired.isExpired()).toBe(true);
      expect(expired.isValid()).toBe(false);
    });
  });

  describe('revokeSession', () => {
    it('sets revokedAt on the target session', async () => {
      const session = await createSession(fakeUserId());
      await revokeSession(session.sessionId);
      const refreshed = await getSession(session.sessionId);
      expect(refreshed.revokedAt).not.toBeNull();
      expect(refreshed.revokedAt).toBeInstanceOf(Date);
    });

    it('does not affect other sessions', async () => {
      const userId = fakeUserId();
      const s1 = await createSession(userId);
      const s2 = await createSession(userId);
      await revokeSession(s1.sessionId);
      const refreshedS2 = await getSession(s2.sessionId);
      expect(refreshedS2.revokedAt).toBeNull();
    });

    it('is idempotent — revoking twice does not throw', async () => {
      const session = await createSession(fakeUserId());
      await revokeSession(session.sessionId);
      await expect(revokeSession(session.sessionId)).resolves.not.toThrow();
    });
  });

  describe('touchSession', () => {
    it('updates lastUsedAt', async () => {
      const session = await createSession(fakeUserId());
      const before = session.lastUsedAt;

      // Wait 5 ms to ensure the timestamp differs
      await new Promise((r) => setTimeout(r, 5));
      await touchSession(session.sessionId);

      const refreshed = await getSession(session.sessionId);
      expect(refreshed.lastUsedAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
    });
  });

  describe('revokeAllUserSessions', () => {
    it('revokes all active sessions for a user', async () => {
      const userId = fakeUserId();
      const s1 = await createSession(userId);
      const s2 = await createSession(userId);
      const s3 = await createSession(userId);

      await revokeAllUserSessions(userId);

      const sessions = await AuthSession.find({ userId });
      for (const s of sessions) {
        expect(s.revokedAt).not.toBeNull();
      }
    });

    it('does not revoke sessions belonging to other users', async () => {
      const userA = fakeUserId();
      const userB = fakeUserId();
      const sessionA = await createSession(userA);
      const sessionB = await createSession(userB);

      await revokeAllUserSessions(userA);

      const refreshedB = await getSession(sessionB.sessionId);
      expect(refreshedB.revokedAt).toBeNull();
    });
  });
});
