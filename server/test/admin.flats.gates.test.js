import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Flat from '../models/Flat.js';
import Gate from '../models/Gate.js';
import { createUser, getAuthHeaders } from './helpers.js';

describe('Admin Flats & Gates API', () => {
  let admin, resident, guard;
  let adminAuth, residentAuth;

  beforeEach(async () => {
    admin = await createUser({
      fullName: 'Admin User',
      username: 'admin_test',
      role: 'ADMIN',
    });
    resident = await createUser({
      fullName: 'Resident User',
      username: 'resident_test',
      role: 'RESIDENT',
    });
    guard = await createUser({
      fullName: 'Guard User',
      username: 'guard_test',
      role: 'GUARD',
    });

    adminAuth = await getAuthHeaders(admin);
    residentAuth = await getAuthHeaders(resident);
  });

  describe('Flats Management', () => {
    it('creates a new flat with uppercase wing', async () => {
      const res = await request(app)
        .post('/api/admin/flats')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ wing: 'a', flatNumber: '101' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.wing).toBe('A');
      expect(res.body.data.flatNumber).toBe('101');
      expect(res.body.data.isActive).toBe(true);
    });

    it('rejects duplicate flat in the same wing with 409', async () => {
      await Flat.create({ wing: 'B', flatNumber: '202' });

      const res = await request(app)
        .post('/api/admin/flats')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ wing: 'B', flatNumber: '202' });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('already exists');
    });

    it('lists all flats', async () => {
      await Flat.create({ wing: 'C', flatNumber: '301' });
      await Flat.create({ wing: 'C', flatNumber: '302' });

      const res = await request(app)
        .get('/api/admin/flats')
        .set('Cookie', adminAuth.authCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    });

    it('updates a flat', async () => {
      const flat = await Flat.create({ wing: 'D', flatNumber: '401' });

      const res = await request(app)
        .patch(`/api/admin/flats/${flat._id}`)
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ flatNumber: '401-A' });

      expect(res.status).toBe(200);
      expect(res.body.data.flatNumber).toBe('401-A');
    });

    it('updates flat status (activate / deactivate)', async () => {
      const flat = await Flat.create({ wing: 'E', flatNumber: '501', isActive: true });

      const res = await request(app)
        .patch(`/api/admin/flats/${flat._id}/status`)
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ isActive: false });

      expect(res.status).toBe(200);
      expect(res.body.data.isActive).toBe(false);
    });

    it('denies access to non-admin roles with 403', async () => {
      const res = await request(app)
        .get('/api/admin/flats')
        .set('Cookie', residentAuth.authCookie);

      expect(res.status).toBe(403);
    });
  });

  describe('Gates Management', () => {
    it('creates a new gate with uppercase code', async () => {
      const res = await request(app)
        .post('/api/admin/gates')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ name: 'North Main Gate', code: 'gate-n1', location: 'North perimeter' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.code).toBe('GATE-N1');
      expect(res.body.data.name).toBe('North Main Gate');
    });

    it('rejects duplicate gate codes with 409', async () => {
      await Gate.create({ name: 'Gate South', code: 'GATE-S1' });

      const res = await request(app)
        .post('/api/admin/gates')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ name: 'Another South Gate', code: 'gate-s1' });

      expect(res.status).toBe(409);
      expect(res.body.error).toContain('already exists');
    });

    it('prevents gate deactivation when active guards are assigned to it', async () => {
      const gate = await Gate.create({ name: 'East Gate', code: 'GATE-E1', isActive: true });
      // Assign active guard to this gate
      guard.assignedGateIds = [gate._id];
      await guard.save();

      const res = await request(app)
        .patch(`/api/admin/gates/${gate._id}/status`)
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ isActive: false });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('Cannot deactivate gate');
      expect(res.body.error).toContain('active guard(s) are currently assigned');
    });

    it('allows gate deactivation when no guards are assigned', async () => {
      const gate = await Gate.create({ name: 'West Gate', code: 'GATE-W1', isActive: true });

      const res = await request(app)
        .patch(`/api/admin/gates/${gate._id}/status`)
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ isActive: false });

      expect(res.status).toBe(200);
      expect(res.body.data.isActive).toBe(false);
    });
  });
});
