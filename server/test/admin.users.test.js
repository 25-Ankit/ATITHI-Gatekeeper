import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import User from '../models/User.js';
import Flat from '../models/Flat.js';
import Gate from '../models/Gate.js';
import AuthSession from '../models/AuthSession.js';
import { createUser, createSessionForUser, getAuthHeaders } from './helpers.js';
import { verifyPassword } from '../utils/password.js';

describe('Admin User Account Management API', () => {
  let admin, flat, gate;
  let adminAuth;

  beforeEach(async () => {
    admin = await createUser({
      fullName: 'System Administrator',
      username: 'sysadmin',
      role: 'ADMIN',
    });

    flat = await Flat.create({ wing: 'A', flatNumber: '101' });
    gate = await Gate.create({ name: 'Gate 1', code: 'G1' });

    adminAuth = await getAuthHeaders(admin);
  });

  describe('POST /api/admin/users', () => {
    it('creates a RESIDENT user with valid flat assignment', async () => {
      const res = await request(app)
        .post('/api/admin/users')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({
          fullName: 'Alice Resident',
          username: 'alicer',
          password: 'Password123!',
          role: 'RESIDENT',
          email: 'alice@example.com',
          phone: '9876543210',
          flatId: flat._id.toString(),
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.username).toBe('alicer');
      expect(res.body.data.role).toBe('RESIDENT');
      expect(res.body.data.passwordHash).toBeUndefined();

      // Check flat bi-directional link
      const updatedFlat = await Flat.findById(flat._id);
      expect(updatedFlat.residentIds.map(String)).toContain(res.body.data.id);
    });

    it('creates a GUARD user with valid gate assignment', async () => {
      const res = await request(app)
        .post('/api/admin/users')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({
          fullName: 'Bob Security',
          username: 'bobguard',
          password: 'Password123!',
          role: 'GUARD',
          phone: '9876543211',
          assignedGateIds: [gate._id.toString()],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.role).toBe('GUARD');
      expect(res.body.data.assignedGateIds).toHaveLength(1);
    });

    it('rejects creating an ADMIN account through this endpoint', async () => {
      const res = await request(app)
        .post('/api/admin/users')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({
          fullName: 'Intruder Admin',
          username: 'intruder',
          password: 'Password123!',
          role: 'ADMIN',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('rejects duplicate username with 409', async () => {
      await createUser({
        fullName: 'Existing User',
        username: 'existing_user',
        role: 'RESIDENT',
        flatId: flat._id,
      });

      const res = await request(app)
        .post('/api/admin/users')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({
          fullName: 'New User',
          username: 'existing_user',
          password: 'Password123!',
          role: 'RESIDENT',
          flatId: flat._id.toString(),
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toContain('already taken');
    });

    it('rejects resident without flatId', async () => {
      const res = await request(app)
        .post('/api/admin/users')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({
          fullName: 'Homeless Resident',
          username: 'homeless_r',
          password: 'Password123!',
          role: 'RESIDENT',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('flatId is required');
    });

    it('rejects guard without gate assignment', async () => {
      const res = await request(app)
        .post('/api/admin/users')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({
          fullName: 'Gateless Guard',
          username: 'gateless_g',
          password: 'Password123!',
          role: 'GUARD',
          assignedGateIds: [],
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('assignedGateIds is required');
    });
  });

  describe('PATCH /api/admin/users/:id/status', () => {
    it('deactivates account and immediately revokes all active sessions', async () => {
      const resident = await createUser({
        fullName: 'Active Resident',
        username: 'act_res',
        role: 'RESIDENT',
        flatId: flat._id,
      });

      // Create an active session for this resident
      const session = await createSessionForUser(resident._id);
      expect(session.revokedAt).toBeNull();

      const res = await request(app)
        .patch(`/api/admin/users/${resident._id}/status`)
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ isActive: false });

      expect(res.status).toBe(200);
      expect(res.body.data.isActive).toBe(false);

      // Verify the session is now revoked in database
      const refreshedSession = await AuthSession.findOne({ sessionId: session.sessionId });
      expect(refreshedSession.revokedAt).not.toBeNull();
    });
  });

  describe('PATCH /api/admin/users/:id', () => {
    it('updates user password and hashes it, revoking existing sessions', async () => {
      const resident = await createUser({
        fullName: 'Change Pass Resident',
        username: 'change_pass',
        role: 'RESIDENT',
        flatId: flat._id,
      });

      const session = await createSessionForUser(resident._id);

      const res = await request(app)
        .patch(`/api/admin/users/${resident._id}`)
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ password: 'BrandNewPassword123!' });

      expect(res.status).toBe(200);
      expect(res.body.data.passwordHash).toBeUndefined();

      // Verify new password in DB
      const inDb = await User.findById(resident._id).select('+passwordHash');
      expect(await verifyPassword('BrandNewPassword123!', inDb.passwordHash)).toBe(true);

      // Verify session was revoked
      const refreshedSession = await AuthSession.findOne({ sessionId: session.sessionId });
      expect(refreshedSession.revokedAt).not.toBeNull();
    });
  });
});
