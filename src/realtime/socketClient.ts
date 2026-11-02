import { io, Socket } from 'socket.io-client';
import { Capacitor } from '@capacitor/core';

let socketInstance: Socket | null = null;

const configuredSocketUrl = (import.meta.env.VITE_SOCKET_URL || '').trim();
const configuredApiUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();
const isAbsoluteUrl = (value: string) => /^https?:\/\//i.test(value);

const SOCKET_URL =
  configuredSocketUrl ||
  (isAbsoluteUrl(configuredApiUrl) ? configuredApiUrl : '') ||
  (Capacitor.isNativePlatform() ? 'http://localhost:3001' : window.location.origin);

/**
 * Creates or retrieves the singleton Socket.IO connection.
 * Always transmits withCredentials: true so the HTTP-only session cookie
 * is included in the handshake.
 */
export function getSocket(): Socket {
  if (socketInstance) {
    return socketInstance;
  }

  socketInstance = io(SOCKET_URL, {
    withCredentials: true,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10000,
    autoConnect: false,
  });

  return socketInstance;
}

export function connectSocket(): Socket {
  const socket = getSocket();
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}

export function disconnectSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
