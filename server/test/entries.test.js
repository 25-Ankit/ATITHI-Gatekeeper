import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Flat from '../models/Flat.js';
import Gate from '../models/Gate.js';
import EntryLog from '../models/EntryLog.js';
import { createUser, getAuthHeaders } from './helpers.js';

describe('Entry and Exit Logging API', () => {
  let admin, resident, guard1, guard2, flat, gate1, gate2;
  let adminAuth, guard1Auth, guard2Auth;

  beforeEach(async () => {
    flat = await Flat.create({ wing: 'A', flatNumber: '101' });
    gate1 = await Gate.create({ name: 'Gate 1', code: 'G1' });
    gate2 = await Gate.create({ name: 'Gate 2', code: 'G2' });

    admin = await createUser({
      fullName: 'Admin User',
      username: 'admin_entries',
      role: 'ADMIN',
    });
    resident = await createUser({
      fullName: 'Resident User',
      username: 'res_entries',
      role: 'RESIDENT',
      flatId: flat._id,
    });
    guard1 = await createUser({
      fullName: 'Guard One',
      username: 'guard1_entries',
      role: 'GUARD',
      assignedGateIds: [gate1._id],
    });
    guard2 = await createUser({
      fullName: 'Guard Two',
      username: 'guard2_entries',
      role: 'GUARD',
      assignedGateIds: [gate2._id],
    });

    adminAuth = await getAuthHeaders(admin);
    guard1Auth = await getAuthHeaders(guard1);
    guard2Auth = await getAuthHeaders(guard2);
  });

  describe('POST /api/guard/entries/:id/check-out', () => {
    it('successfully checks out a visitor and records exitAt', async () => {
      const entry = await EntryLog.create({
        visitorName: 'Visitor In',
        residentId: resident._id,
        guardId: guard1._id,
        gateId: gate1._id,
        visitorType: 'EXPECTED',
        decision: 'APPROVED',
        entryAt: new Date(Date.now() - 3600 * 1000), // entered 1 hour ago
        exitAt: null,
      });

      const res = await request(app)
        .post(`/api/guard/entries/${entry._id}/check-out`)
        .set('x-csrf-token', guard1Auth.csrfToken)
        .set('Cookie', guard1Auth.cookieHeader)
        .send({});

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.exitAt).not.toBeNull();

      const inDb = await EntryLog.findById(entry._id);
      expect(inDb.exitAt).not.toBeNull();
    });

    it('rejects duplicate check-outs with 400', async () => {
      const entry = await EntryLog.create({
        visitorName: 'Already Out',
        residentId: resident._id,
        guardId: guard1._id,
        gateId: gate1._id,
        decision: 'APPROVED',
        entryAt: new Date(),
        exitAt: new Date(),
      });

      const res = await request(app)
        .post(`/api/guard/entries/${entry._id}/check-out`)
        .set('x-csrf-token', guard1Auth.csrfToken)
        .set('Cookie', guard1Auth.cookieHeader)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('already checked out');
    });

    it('prevents a guard from modifying an unrelated gate records with 403', async () => {
      // Entry was made at Gate 1
      const entry = await EntryLog.create({
        visitorName: 'Gate 1 Guest',
        residentId: resident._id,
        guardId: guard1._id,
        gateId: gate1._id,
        decision: 'APPROVED',
        entryAt: new Date(),
      });

      // Guard 2 (assigned only to Gate 2) attempts checkout
      const res = await request(app)
        .post(`/api/guard/entries/${entry._id}/check-out`)
        .set('x-csrf-token', guard2Auth.csrfToken)
        .set('Cookie', guard2Auth.cookieHeader)
        .send({});

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('not assigned to the gate');
    });
  });

  describe('GET /api/guard/entries', () => {
    it('restricts entries list to guard assigned gate(s)', async () => {
      // Entry at Gate 1
      await EntryLog.create({
        visitorName: 'Gate 1 Visitor',
        guardId: guard1._id,
        gateId: gate1._id,
        decision: 'APPROVED',
      });

      // Entry at Gate 2
      await EntryLog.create({
        visitorName: 'Gate 2 Visitor',
        guardId: guard2._id,
        gateId: gate2._id,
        decision: 'APPROVED',
      });

      // Guard 1 queries
      const res = await request(app)
        .get('/api/guard/entries')
        .set('Cookie', guard1Auth.authCookie);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(
        res.body.data.every(
          (e) => String(e.gateId?.id ?? e.gateId?._id ?? e.gateId) === String(gate1._id),
        ),
      ).toBe(true);
    });
  });

  describe('GET /api/admin/entries', () => {
    it('allows admin to view society-wide entry logs', async () => {
      await EntryLog.create({
        visitorName: 'Admin View V1',
        guardId: guard1._id,
        gateId: gate1._id,
        decision: 'APPROVED',
      });
      await EntryLog.create({
        visitorName: 'Admin View V2',
        guardId: guard2._id,
        gateId: gate2._id,
        decision: 'APPROVED',
      });

      const res = await request(app)
        .get('/api/admin/entries')
        .set('Cookie', adminAuth.authCookie);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    });
  });
});
