/**
 * frontendIntegration.test.js
 * Validates the exact contracts and data structures expected by the frontend API layer
 */
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Flat from '../models/Flat.js';
import Gate from '../models/Gate.js';
import User from '../models/User.js';
import { createUser, getAuthHeaders } from './helpers.js';

describe('Frontend API Client & Contract Integration', () => {
  let admin, resident, guard, flat, gate;
  let adminAuth, residentAuth, guardAuth;

  beforeEach(async () => {
    flat = await Flat.create({ wing: 'M', flatNumber: '101' });
    gate = await Gate.create({ name: 'North Main Gate', code: 'NMG1', isActive: true });

    admin = await createUser({
      fullName: 'Chief Admin',
      username: 'admin_client',
      role: 'ADMIN',
    });
    resident = await createUser({
      fullName: 'Resident Client',
      username: 'res_client',
      role: 'RESIDENT',
      flatId: flat._id,
    });
    guard = await createUser({
      fullName: 'Guard Client',
      username: 'guard_client',
      role: 'GUARD',
      assignedGateIds: [gate._id],
    });

    adminAuth = await getAuthHeaders(admin);
    residentAuth = await getAuthHeaders(resident);
    guardAuth = await getAuthHeaders(guard);
  });

  describe('Session Restoration (GET /api/auth/me)', () => {
    it('restores resident session with populated flat information', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', residentAuth.authCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.username).toBe('res_client');
      expect(res.body.data.user.role).toBe('RESIDENT');
      // Verify flat is populated with wing and flatNumber
      expect(res.body.data.user.flatId).toBeDefined();
      expect(res.body.data.user.flatId.wing).toBe('M');
      expect(res.body.data.user.flatId.flatNumber).toBe('101');
    });

    it('restores guard session with populated assigned gate information', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', guardAuth.authCookie);

      expect(res.status).toBe(200);
      expect(res.body.data.user.role).toBe('GUARD');
      expect(res.body.data.user.assignedGateIds).toHaveLength(1);
      expect(res.body.data.user.assignedGateIds[0].code).toBe('NMG1');
    });
  });

  describe('Pass Lifecycle: Creation to Verification', () => {
    it('executes full pass flow: resident generates 6-digit PIN -> guard verifies -> entry is logged', async () => {
      // 1. Resident creates pass
      const passRes = await request(app)
        .post('/api/resident/visitor-passes')
        .set('x-csrf-token', residentAuth.csrfToken)
        .set('Cookie', residentAuth.cookieHeader)
        .send({
          visitorName: 'Amazon Delivery',
          purpose: 'Courier',
        });

      expect(passRes.status).toBe(201);
      const { pin, id: passId } = passRes.body.data;
      expect(pin).toHaveLength(6);
      expect(passRes.body.data.pinDigest).toBeUndefined();

      // 2. Guard verifies PIN at assigned gate
      const verifyRes = await request(app)
        .post('/api/guard/visitor-passes/verify')
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({
          pin,
          gateId: gate._id.toString(),
        });

      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.verified).toBe(true);
      expect(verifyRes.body.data.pass.status).toBe('USED');
      expect(verifyRes.body.data.resident.flat).toBe('M-101');

      // 3. Resident sees entry in their history
      const historyRes = await request(app)
        .get('/api/resident/entries')
        .set('Cookie', residentAuth.authCookie);

      expect(historyRes.status).toBe(200);
      expect(historyRes.body.data.some((e) => e.visitorName === 'Amazon Delivery')).toBe(true);
    });
  });

  describe('Walk-in Approval Lifecycle', () => {
    it('executes guard registration -> resident approval -> guard status confirmation', async () => {
      // 1. Guard registers walk-in
      const walkInRes = await request(app)
        .post('/api/guard/walk-ins')
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({
          visitorName: 'Surprise Plumber',
          residentId: resident._id.toString(),
          gateId: gate._id.toString(),
          purpose: 'Plumber/Maintenance',
        });

      expect(walkInRes.status).toBe(201);
      const walkInId = walkInRes.body.data.id;
      expect(walkInRes.body.data.decision).toBe('PENDING');

      // 2. Resident views pending request
      const listRes = await request(app)
        .get('/api/resident/walk-ins')
        .set('Cookie', residentAuth.authCookie);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data.some((w) => w.id === walkInId && w.decision === 'PENDING')).toBe(true);

      // 3. Resident approves
      const approveRes = await request(app)
        .post(`/api/resident/walk-ins/${walkInId}/approve`)
        .set('x-csrf-token', residentAuth.csrfToken)
        .set('Cookie', residentAuth.cookieHeader)
        .send({});

      expect(approveRes.status).toBe(200);
      expect(approveRes.body.data.decision).toBe('APPROVED');
      expect(approveRes.body.data.entryAt).not.toBeNull();
    });
  });

  describe('Emergency SOS Lifecycle', () => {
    it('resident triggers SOS -> guard receives -> guard acknowledges and resolves', async () => {
      // 1. Resident triggers
      const sosRes = await request(app)
        .post('/api/resident/sos')
        .set('x-csrf-token', residentAuth.csrfToken)
        .set('Cookie', residentAuth.cookieHeader)
        .send({});

      expect(sosRes.status).toBe(201);
      const alertId = sosRes.body.data.id;
      expect(sosRes.body.data.status).toBe('OPEN');

      // 2. Guard lists open alerts
      const guardListRes = await request(app)
        .get('/api/guard/sos?status=OPEN')
        .set('Cookie', guardAuth.authCookie);

      expect(guardListRes.status).toBe(200);
      expect(guardListRes.body.data.some((a) => a.id === alertId)).toBe(true);

      // 3. Guard acknowledges
      const ackRes = await request(app)
        .post(`/api/guard/sos/${alertId}/acknowledge`)
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({});

      expect(ackRes.status).toBe(200);
      expect(ackRes.body.data.status).toBe('ACKNOWLEDGED');

      // 4. Guard resolves
      const resolveRes = await request(app)
        .post(`/api/guard/sos/${alertId}/resolve`)
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({});

      expect(resolveRes.status).toBe(200);
      expect(resolveRes.body.data.status).toBe('RESOLVED');
    });
  });
});
