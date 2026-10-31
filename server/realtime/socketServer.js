import { Server } from 'socket.io';
import env from '../config/env.js';
import logger from '../utils/logger.js';
import { socketAuthMiddleware } from './socketAuth.js';
import { assignSocketRooms } from './socketRooms.js';
import { registerSocketEvents } from './socketEvents.js';

let ioInstance = null;

// Active socket tracking for immediate session revocation & deactivation
const socketsByUserId = new Map();
const socketsBySessionId = new Map();

export function getIO() {
  return ioInstance;
}

/**
 * Proactively disconnects any connected socket associated with a revoked session.
 * @param {string} sessionId
 */
export function disconnectSocketsBySession(sessionId) {
  if (!sessionId) return;
  const socketSet = socketsBySessionId.get(String(sessionId));
  if (socketSet) {
    for (const socket of socketSet) {
      logger.info(`[socket] Forcibly disconnecting revoked session socket: socketId=${socket.id}, sessionId=${sessionId}`);
      socket.disconnect(true);
    }
    socketsBySessionId.delete(String(sessionId));
  }
}

/**
 * Proactively disconnects any connected socket associated with a deactivated or updated user.
 * @param {string} userId
 */
export function disconnectSocketsByUser(userId) {
  if (!userId) return;
  const socketSet = socketsByUserId.get(String(userId));
  if (socketSet) {
    for (const socket of socketSet) {
      logger.info(`[socket] Forcibly disconnecting deactivated user socket: socketId=${socket.id}, userId=${userId}`);
      socket.disconnect(true);
    }
    socketsByUserId.delete(String(userId));
  }
}

/**
 * Initializes and mounts Socket.IO onto the Express HTTP server.
 * @param {import('http').Server} httpServer
 */
export function initSocketServer(httpServer) {
  const allowedOrigins = env.corsOrigins === '*' ? true : env.allowedOrigins;

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
      methods: ['GET', 'POST'],
    },
    pingTimeout: 20000,
    pingInterval: 25000,
  });

  // Authenticate socket connections using the HTTP-only cookie
  io.use(socketAuthMiddleware);

  io.on('connection', (socket) => {
    const user = socket.user;
    const uid = String(user._id);
    const sid = String(socket.sessionId);

    logger.info(`[socket] Client connected: socketId=${socket.id}, user=${user.username}, role=${user.role}`);

    // Track active connection for instant revocation
    if (!socketsByUserId.has(uid)) socketsByUserId.set(uid, new Set());
    socketsByUserId.get(uid).add(socket);

    if (!socketsBySessionId.has(sid)) socketsBySessionId.set(sid, new Set());
    socketsBySessionId.get(sid).add(socket);

    // Assign authorized server-controlled rooms
    assignSocketRooms(socket);

    socket.on('disconnect', (reason) => {
      logger.info(`[socket] Client disconnected: socketId=${socket.id}, reason=${reason}`);

      const userSet = socketsByUserId.get(uid);
      if (userSet) {
        userSet.delete(socket);
        if (userSet.size === 0) socketsByUserId.delete(uid);
      }

      const sessionSet = socketsBySessionId.get(sid);
      if (sessionSet) {
        sessionSet.delete(socket);
        if (sessionSet.size === 0) socketsBySessionId.delete(sid);
      }
    });

    socket.on('error', (err) => {
      logger.error(`[socket] Socket error: ${err.message}`);
    });
  });

  // Bind domain events to socket broadcasts and emails
  registerSocketEvents(io);

  ioInstance = io;
  return io;
}
