/**
 * socket.test.js
 * End-to-end integration tests for Socket.IO authentication, room isolation,
 * and multi-client real-time event broadcasting.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { createServer } from 'http';
import { io as ClientIO } from 'socket.io-client';
import app from '../app.js';
import { initSocketServer } from '../realtime/socketServer.js';
import { realtimeEmitter } from '../realtime/eventEmitter.js';
import Flat from '../models/Flat.js';
import Gate from '../models/Gate.js';
import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import { createUser } from './helpers.js';
import { createSession } from '../services/sessionService.js';
import { signSessionToken } from '../utils/jwt.js';
import env from '../config/env.js';

describe('Socket.IO Authenticated Real-Time System', () => {
  let httpServer;
  let serverPort;
  let serverUrl;

  let admin, resident1, resident2, guard;
  let flat1, flat2, gate1, gate2;

  beforeAll(async () => {
    httpServer = createServer(app);
    initSocketServer(httpServer);

    await new Promise((resolve) => {
      httpServer.listen(0, () => {
        serverPort = httpServer.address().port;
        serverUrl = `http://localhost:${serverPort}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise((resolve) => httpServer.close(resolve));
  });

  beforeEach(async () => {
    flat1 = await Flat.create({ wing: 'A', flatNumber: '101' });
    flat2 = await Flat.create({ wing: 'B', flatNumber: '202' });
    gate1 = await Gate.create({ name: 'Gate 1', code: 'G1', isActive: true });
    gate2 = await Gate.create({ name: 'Gate 2', code: 'G2', isActive: true });

    admin = await createUser({
      fullName: 'Socket Admin',
      username: 'sock_admin',
      role: 'ADMIN',
    });

    resident1 = await createUser({
      fullName: 'Resident One',
      username: 'sock_res1',
      role: 'RESIDENT',
      flatId: flat1._id,
    });

    resident2 = await createUser({
      fullName: 'Resident Two',
      username: 'sock_res2',
      role: 'RESIDENT',
      flatId: flat2._id,
    });

    guard = await createUser({
      fullName: 'Guard Officer',
      username: 'sock_guard',
      role: 'GUARD',
      assignedGateIds: [gate1._id],
    });
  });

  // Helper to generate a valid session cookie for a user
  async function getCookieForUser(user) {
    const session = await createSession(user._id);
    const token = signSessionToken({ sub: String(user._id), sid: session.sessionId });
    return `${env.cookieName}=${token}`;
  }

  // Helper to connect a socket client
  function connectClient(cookieHeader) {
    return new Promise((resolve, reject) => {
      const socket = ClientIO(serverUrl, {
        extraHeaders: cookieHeader ? { Cookie: cookieHeader } : {},
        transports: ['websocket'],
        reconnection: false,
        timeout: 5000,
      });

      socket.on('connect', () => resolve(socket));
      socket.on('connect_error', (err) => resolve({ error: err, socket }));
    });
  }

  describe('Handshake Authentication & Security', () => {
    it('successfully connects an authenticated resident socket with valid cookie', async () => {
      const cookie = await getCookieForUser(resident1);
      const socket = await connectClient(cookie);

      expect(socket.connected).toBe(true);
      expect(socket.id).toBeDefined();
      socket.disconnect();
    });

    it('rejects connection when session cookie is missing', async () => {
      const res = await connectClient(null);

      expect(res.error).toBeDefined();
      expect(res.error.message).toContain('Missing session cookie');
      res.socket.disconnect();
    });

    it('rejects connection when JWT token is invalid or tampered', async () => {
      const res = await connectClient(`${env.cookieName}=tampered.invalid.token`);

      expect(res.error).toBeDefined();
      expect(res.error.message).toContain('Invalid or expired token');
      res.socket.disconnect();
    });

    it('rejects connection when session has been revoked in database', async () => {
      const session = await createSession(resident1._id);
      const token = signSessionToken({ sub: String(resident1._id), sid: session.sessionId });

      // Revoke in DB
      await AuthSession.updateOne({ sessionId: session.sessionId }, { revokedAt: new Date() });

      const res = await connectClient(`${env.cookieName}=${token}`);
      expect(res.error).toBeDefined();
      expect(res.error.message).toContain('Session is no longer valid');
      res.socket.disconnect();
    });

    it('rejects connection when user account is deactivated', async () => {
      resident1.isActive = false;
      await resident1.save();

      const cookie = await getCookieForUser(resident1);
      const res = await connectClient(cookie);

      expect(res.error).toBeDefined();
      expect(res.error.message).toContain('Account is deactivated');
      res.socket.disconnect();
    });
  });

  describe('Multi-Client Room Isolation & Event Routing', () => {
    let sockRes1, sockRes2, sockGuard;

    beforeEach(async () => {
      const c1 = await getCookieForUser(resident1);
      const c2 = await getCookieForUser(resident2);
      const cg = await getCookieForUser(guard);

      sockRes1 = await connectClient(c1);
      sockRes2 = await connectClient(c2);
      sockGuard = await connectClient(cg);
    });

    afterEach(() => {
      sockRes1?.disconnect?.();
      sockRes2?.disconnect?.();
      sockGuard?.disconnect?.();
    });

    it('visitor:verified is delivered ONLY to the target resident flat, not other residents or guards', async () => {
      let res1Received = null;
      let res2Received = null;
      let guardReceived = null;

      sockRes1.on('visitor:verified', (p) => { res1Received = p; });
      sockRes2.on('visitor:verified', (p) => { res2Received = p; });
      sockGuard.on('visitor:verified', (p) => { guardReceived = p; });

      // Emit event for resident 1 / flat 1
      realtimeEmitter.emit('visitor:verified', {
        eventId: 'evt-verify-1',
        visitorName: 'Delivery Person',
        purpose: 'Food Delivery',
        wing: flat1.wing,
        flatNumber: flat1.flatNumber,
        gateName: 'Gate 1',
        entryAt: new Date().toISOString(),
        flatId: flat1._id.toString(),
        residentId: resident1._id.toString(),
      });

      // Wait for socket propagation
      await new Promise((r) => setTimeout(r, 100));

      expect(res1Received).not.toBeNull();
      expect(res1Received.visitorName).toBe('Delivery Person');
      expect(res1Received.flatNumber).toBe('101');

      // Security check: Other resident and guard must NOT receive this notification
      expect(res2Received).toBeNull();
      expect(guardReceived).toBeNull();
    });

    it('walkin:requested is delivered ONLY to destination resident', async () => {
      let res1Received = null;
      let res2Received = null;

      sockRes1.on('walkin:requested', (p) => { res1Received = p; });
      sockRes2.on('walkin:requested', (p) => { res2Received = p; });

      realtimeEmitter.emit('walkin:requested', {
        eventId: 'evt-walkin-1',
        requestId: 'req-101',
        visitorName: 'Surprise Guest',
        purpose: 'Meeting',
        gateName: 'Gate 1',
        flatId: flat1._id.toString(),
        residentId: resident1._id.toString(),
      });

      await new Promise((r) => setTimeout(r, 100));

      expect(res1Received).not.toBeNull();
      expect(res1Received.visitorName).toBe('Surprise Guest');
      expect(res2Received).toBeNull();
    });

    it('sos:triggered is broadcast to guards and admins, but not unrelated residents', async () => {
      let guardReceived = null;
      let res2Received = null;

      sockGuard.on('sos:triggered', (p) => { guardReceived = p; });
      sockRes2.on('sos:triggered', (p) => { res2Received = p; });

      realtimeEmitter.emit('sos:triggered', {
        eventId: 'evt-sos-1',
        alertId: 'alt-501',
        residentName: 'Resident One',
        wing: 'A',
        flatNumber: '101',
        status: 'OPEN',
        createdAt: new Date().toISOString(),
      });

      await new Promise((r) => setTimeout(r, 100));

      expect(guardReceived).not.toBeNull();
      expect(guardReceived.residentName).toBe('Resident One');
      expect(guardReceived.wing).toBe('A');
      expect(res2Received).toBeNull();
    });

    it('sos:acknowledged is delivered to the originating resident and on-duty guards', async () => {
      let res1Received = null;
      let guardReceived = null;

      sockRes1.on('sos:acknowledged', (p) => { res1Received = p; });
      sockGuard.on('sos:acknowledged', (p) => { guardReceived = p; });

      realtimeEmitter.emit('sos:acknowledged', {
        eventId: 'evt-sos-ack',
        alertId: 'alt-501',
        acknowledgedBy: 'Guard Officer',
        acknowledgedAt: new Date().toISOString(),
        residentId: resident1._id.toString(),
      });

      await new Promise((r) => setTimeout(r, 100));

      expect(res1Received).not.toBeNull();
      expect(res1Received.acknowledgedBy).toBe('Guard Officer');
      expect(guardReceived).not.toBeNull();
    });

    it('walkin:decided is delivered strictly to guards assigned to that gate, not unrelated gates', async () => {
      // Guard 2 is assigned to Gate 2 only
      const guard2 = await createUser({
        fullName: 'Guard Gate Two',
        username: 'sock_guard2',
        role: 'GUARD',
        assignedGateIds: [gate2._id],
      });
      const cGuard2 = await getCookieForUser(guard2);
      const sockGuard2 = await connectClient(cGuard2);

      let guard1Received = null;
      let guard2Received = null;

      sockGuard.on('walkin:decided', (p) => { guard1Received = p; });
      sockGuard2.on('walkin:decided', (p) => { guard2Received = p; });

      // Decision made for visitor at Gate 1
      realtimeEmitter.emit('walkin:decided', {
        eventId: 'evt-walkin-decided',
        requestId: 'req-202',
        decision: 'APPROVED',
        visitorName: 'Courier at Gate 1',
        residentName: 'Alice',
        gateId: gate1._id.toString(),
      });

      await new Promise((r) => setTimeout(r, 100));

      expect(guard1Received).not.toBeNull();
      expect(guard1Received.visitorName).toBe('Courier at Gate 1');
      // Guard 2 at Gate 2 must NOT receive Gate 1 decision
      expect(guard2Received).toBeNull();

      sockGuard2.disconnect();
    });

    it('proactively disconnects an active socket connection when its AuthSession is revoked', async () => {
      const session = await createSession(resident1._id);
      const token = signSessionToken({ sub: String(resident1._id), sid: session.sessionId });
      const cookie = `${env.cookieName}=${token}`;

      const activeSocket = await connectClient(cookie);
      expect(activeSocket.connected).toBe(true);

      // Now revoke the session via sessionService
      const { revokeSession } = await import('../services/sessionService.js');
      await revokeSession(session.sessionId);

      // Wait for socket disconnection
      await new Promise((r) => setTimeout(r, 100));

      expect(activeSocket.connected).toBe(false);
    });

    it('proactively disconnects active sockets when a user is deactivated', async () => {
      const session = await createSession(resident1._id);
      const token = signSessionToken({ sub: String(resident1._id), sid: session.sessionId });
      const cookie = `${env.cookieName}=${token}`;

      const activeSocket = await connectClient(cookie);
      expect(activeSocket.connected).toBe(true);

      // Deactivate user via userService
      const { setUserStatus } = await import('../services/userService.js');
      await setUserStatus(resident1._id, false);

      await new Promise((r) => setTimeout(r, 100));

      expect(activeSocket.connected).toBe(false);
    });
  });
});
