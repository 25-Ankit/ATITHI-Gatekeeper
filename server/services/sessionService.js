import AuthSession from '../models/AuthSession.js';
import { generateSessionId } from '../utils/jwt.js';
import env from '../config/env.js';
import { disconnectSocketsBySession, disconnectSocketsByUser } from '../realtime/socketServer.js';

export async function createSession(userId) {
  const sessionId = generateSessionId();
  const expiresAt = new Date(Date.now() + env.sessionTtlSeconds * 1000);

  const session = await AuthSession.create({
    sessionId,
    userId,
    expiresAt,
    revokedAt: null,
    lastUsedAt: new Date(),
  });

  return session;
}

export async function getSession(sessionId) {
  const session = await AuthSession.findOne({ sessionId });
  if (!session) return null;
  return session;
}

export async function revokeSession(sessionId) {
  await AuthSession.updateOne(
    { sessionId, revokedAt: null },
    { revokedAt: new Date() },
  );
  // Forcibly invalidate any open socket connections bound to this session
  disconnectSocketsBySession(sessionId);
}

export async function touchSession(sessionId) {
  await AuthSession.updateOne(
    { sessionId, revokedAt: null },
    { lastUsedAt: new Date() },
  );
}

export async function revokeAllUserSessions(userId) {
  await AuthSession.updateMany(
    { userId, revokedAt: null },
    { revokedAt: new Date() },
  );
  // Forcibly invalidate any open socket connections for this user
  disconnectSocketsByUser(userId);
}
