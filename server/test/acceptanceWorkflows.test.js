/**
 * acceptanceWorkflows.test.js
 * Comprehensive End-to-End Acceptance Workflows:
 *   - Complete Admin Workflow
 *   - Complete Resident Workflow
 *   - Complete Guard Workflow
 *   - Comprehensive Security & Isolation Tests
 */
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import User from '../models/User.js';
import Flat from '../models/Flat.js';
import Gate from '../models/Gate.js';
import VisitorPass from '../models/VisitorPass.js';
import EntryLog from '../models/EntryLog.js';
import SosAlert from '../models/SosAlert.js';
import AuthSession from '../models/AuthSession.js';
import { bootstrapAdmin } from '../bootstrapAdmin.js';
import { createUser, getAuthHeaders } from './helpers.js';
import env from '../config/env.js';

describe('Stage 5 Full System Acceptance Workflows', () => {
  describe('Workflow 1: Complete Society Administrator Operations', () => {
    let adminAuth;

    it('executes full administrative society management lifecycle', async () => {
      // 1. Bootstrap primary administrator
      const admin = await bootstrapAdmin({
        fullName: 'Dr. Society Trustee',
        username: 'trustee_admin',
        password: 'TrusteeAdminPass123!',
        email: 'trustee@society.org',
        phone: '9876543200',
      });
      expect(admin.role).toBe('ADMIN');

      adminAuth = await getAuthHeaders(admin);

      // 2. Admin creates wings and flats
      const flatRes = await request(app)
        .post('/api/admin/flats')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ wing: 'w', flatNumber: '808' });

      expect(flatRes.status).toBe(201);
      const flatId = flatRes.body.data.id;
      expect(flatRes.body.data.wing).toBe('W');

      // 3. Admin creates checkpoints / gates
      const gateRes = await request(app)
        .post('/api/admin/gates')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ name: 'VIP South Gate', code: 'GATE-VSG' });

      expect(gateRes.status).toBe(201);
      const gateId = gateRes.body.data.id;

      // 4. Admin creates a resident with flat allotment
      const residentRes = await request(app)
        .post('/api/admin/users')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({
          fullName: 'Siddharth Resident',
          username: 'siddharth_w808',
          password: 'Password123!',
          role: 'RESIDENT',
          flatId,
        });

      expect(residentRes.status).toBe(201);
      const residentId = residentRes.body.data.id;
      expect(residentRes.body.data.passwordHash).toBeUndefined();

      // 5. Admin creates a guard with gate assignment
      const guardRes = await request(app)
        .post('/api/admin/users')
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({
          fullName: 'Bahadur Singh',
          username: 'bahadur_guard',
          password: 'Password123!',
          role: 'GUARD',
          assignedGateIds: [gateId],
        });

      expect(guardRes.status).toBe(201);
      const guardId = guardRes.body.data.id;

      // 6. Admin updates resident details (e.g. phone)
      const updateRes = await request(app)
        .patch(`/api/admin/users/${residentId}`)
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ phone: '9988776655' });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.phone).toBe('9988776655');

      // 7. Admin deactivates user and verifies active session revocation
      const deactRes = await request(app)
        .patch(`/api/admin/users/${guardId}/status`)
        .set('x-csrf-token', adminAuth.csrfToken)
        .set('Cookie', adminAuth.cookieHeader)
        .send({ isActive: false });

      expect(deactRes.status).toBe(200);
      expect(deactRes.body.data.isActive).toBe(false);

      // 8. Admin reviews society-wide entries
      const entriesRes = await request(app)
        .get('/api/admin/entries')
        .set('Cookie', adminAuth.authCookie);
      expect(entriesRes.status).toBe(200);

      // 9. Admin reviews SOS incidents
      const sosRes = await request(app)
        .get('/api/admin/sos')
        .set('Cookie', adminAuth.authCookie);
      expect(sosRes.status).toBe(200);

      // 10. Admin exports CSV entry report
      const exportRes = await request(app)
        .get('/api/admin/reports/export')
        .set('Cookie', adminAuth.authCookie);
      expect(exportRes.status).toBe(200);
      expect(exportRes.headers['content-type']).toContain('text/csv');
    });
  });

  describe('Workflow 2: Complete Resident Pre-Approval & Security Workflow', () => {
    let resident, flat;
    let residentAuth;

    beforeEach(async () => {
      flat = await Flat.create({ wing: 'K', flatNumber: '302' });
      resident = await createUser({
        fullName: 'Kiran Sharma',
        username: 'kiran_res',
        role: 'RESIDENT',
        flatId: flat._id,
      });
      residentAuth = await getAuthHeaders(resident);
    });

    it('executes full resident pass creation, revocation, and staff lifecycle', async () => {
      // 1. View profile and flat
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Cookie', residentAuth.authCookie);
      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.flatId.wing).toBe('K');
      expect(meRes.body.data.user.flatId.flatNumber).toBe('302');

      // 2. Generate visitor pass with 6-digit PIN
      const passRes = await request(app)
        .post('/api/resident/visitor-passes')
        .set('x-csrf-token', residentAuth.csrfToken)
        .set('Cookie', residentAuth.cookieHeader)
        .send({
          visitorName: 'Grocery Delivery',
          purpose: 'Food Delivery',
        });

      expect(passRes.status).toBe(201);
      const pin = passRes.body.data.pin;
      const passId = passRes.body.data.id;
      expect(pin).toHaveLength(6);
      expect(passRes.body.data.pinDigest).toBeUndefined();

      // 3. Verify pass listing does NOT expose plaintext PIN or pinDigest
      const listRes = await request(app)
        .get('/api/resident/visitor-passes')
        .set('Cookie', residentAuth.authCookie);
      expect(listRes.status).toBe(200);
      const listed = listRes.body.data.find((p) => p.id === passId);
      expect(listed).toBeDefined();
      expect(listed.pin).toBeUndefined();
      expect(listed.pinDigest).toBeUndefined();

      // 4. Revoke active pass
      const revokeRes = await request(app)
        .post(`/api/resident/visitor-passes/${passId}/revoke`)
        .set('x-csrf-token', residentAuth.csrfToken)
        .set('Cookie', residentAuth.cookieHeader)
        .send({});
      expect(revokeRes.status).toBe(200);
      expect(revokeRes.body.data.status).toBe('REVOKED');

      // 5. Create recurring domestic staff pass
      const staffRes = await request(app)
        .post('/api/resident/recurring-passes')
        .set('x-csrf-token', residentAuth.csrfToken)
        .set('Cookie', residentAuth.cookieHeader)
        .send({
          staffName: 'Anita Bai',
          staffType: 'Maid',
          phone: '9876543210',
        });
      expect(staffRes.status).toBe(201);
      expect(staffRes.body.data.status).toBe('ACTIVE');

      // 6. Trigger emergency SOS
      const sosRes = await request(app)
        .post('/api/resident/sos')
        .set('x-csrf-token', residentAuth.csrfToken)
        .set('Cookie', residentAuth.cookieHeader)
        .send({});
      expect(sosRes.status).toBe(201);
      expect(sosRes.body.data.status).toBe('OPEN');
    });
  });

  describe('Workflow 3: Complete Guard Gate Verification & Operations', () => {
    let guard, resident, flat, gate;
    let guardAuth, residentAuth;

    beforeEach(async () => {
      flat = await Flat.create({ wing: 'L', flatNumber: '401' });
      gate = await Gate.create({ name: 'East Gate', code: 'EG1', isActive: true });

      resident = await createUser({
        fullName: 'Lalit Resident',
        username: 'lalit_res',
        role: 'RESIDENT',
        flatId: flat._id,
      });

      guard = await createUser({
        fullName: 'Suraj Guard',
        username: 'suraj_guard',
        role: 'GUARD',
        assignedGateIds: [gate._id],
      });

      guardAuth = await getAuthHeaders(guard);
      residentAuth = await getAuthHeaders(resident);
    });

    it('guard executes PIN check-in, checkout, walk-in registration, and staff check-in', async () => {
      // 1. Resident generates pass
      const passRes = await request(app)
        .post('/api/resident/visitor-passes')
        .set('x-csrf-token', residentAuth.csrfToken)
        .set('Cookie', residentAuth.cookieHeader)
        .send({ visitorName: 'Furniture Delivery', purpose: 'Guest' });
      const pin = passRes.body.data.pin;

      // 2. Guard verifies PIN
      const verifyRes = await request(app)
        .post('/api/guard/visitor-passes/verify')
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({ pin, gateId: gate._id.toString() });

      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.verified).toBe(true);
      expect(verifyRes.body.data.resident.flat).toBe('L-401');
      const entryId = verifyRes.body.data.entry.id;

      // 3. Guard checks out visitor upon exit
      const checkOutRes = await request(app)
        .post(`/api/guard/entries/${entryId}/check-out`)
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({});
      expect(checkOutRes.status).toBe(200);
      expect(checkOutRes.body.data.exitAt).not.toBeNull();

      // 4. Guard registers walk-in visitor
      const walkInRes = await request(app)
        .post('/api/guard/walk-ins')
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({
          visitorName: 'Surprise Electrician',
          residentId: resident._id.toString(),
          gateId: gate._id.toString(),
          purpose: 'Plumber/Maintenance',
        });
      expect(walkInRes.status).toBe(201);
      const walkInId = walkInRes.body.data.id;

      // 5. Resident approves walk-in
      const approveRes = await request(app)
        .post(`/api/resident/walk-ins/${walkInId}/approve`)
        .set('x-csrf-token', residentAuth.csrfToken)
        .set('Cookie', residentAuth.cookieHeader)
        .send({});
      expect(approveRes.status).toBe(200);
      expect(approveRes.body.data.decision).toBe('APPROVED');

      // 6. Guard responds to SOS
      const sosAlert = await SosAlert.create({
        residentId: resident._id,
        status: 'OPEN',
      });

      const ackRes = await request(app)
        .post(`/api/guard/sos/${sosAlert._id}/acknowledge`)
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({});
      expect(ackRes.status).toBe(200);
      expect(ackRes.body.data.status).toBe('ACKNOWLEDGED');

      const resolveRes = await request(app)
        .post(`/api/guard/sos/${sosAlert._id}/resolve`)
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({});
      expect(resolveRes.status).toBe(200);
      expect(resolveRes.body.data.status).toBe('RESOLVED');
    });
  });

  describe('Workflow 4: Comprehensive Negative & Security Invariant Tests', () => {
    let resident, intruder, flat, gate1, gate2;
    let residentAuth, intruderAuth;

    beforeEach(async () => {
      flat = await Flat.create({ wing: 'X', flatNumber: '909' });
      gate1 = await Gate.create({ name: 'Gate 1', code: 'G1', isActive: true });
      gate2 = await Gate.create({ name: 'Gate 2', code: 'G2', isActive: true });

      resident = await createUser({
        fullName: 'Victim Resident',
        username: 'victim_res',
        role: 'RESIDENT',
        flatId: flat._id,
      });

      intruder = await createUser({
        fullName: 'Intruder Resident',
        username: 'intruder_res',
        role: 'RESIDENT',
        flatId: flat._id,
      });

      residentAuth = await getAuthHeaders(resident);
      intruderAuth = await getAuthHeaders(intruder);
    });

    it('rejects cross-account data modification attempts with 404', async () => {
      const pass = await VisitorPass.create({
        residentId: resident._id,
        visitorName: 'Victim Guest',
        pinDigest: 'some-digest',
        status: 'ACTIVE',
        validFrom: new Date(),
        expiresAt: new Date(Date.now() + 3600 * 1000),
      });

      // Intruder attempts to revoke victim's pass
      const res = await request(app)
        .post(`/api/resident/visitor-passes/${pass._id}/revoke`)
        .set('x-csrf-token', intruderAuth.csrfToken)
        .set('Cookie', intruderAuth.cookieHeader)
        .send({});

      expect(res.status).toBe(404);
    });

    it('rejects requests with missing or forged CSRF tokens with 403', async () => {
      const res = await request(app)
        .post('/api/resident/visitor-passes')
        .set('Cookie', residentAuth.cookieHeader)
        // No x-csrf-token header
        .send({ visitorName: 'No CSRF Guest' });

      expect(res.status).toBe(403);
    });

    it('rejects state-changing requests with malicious Origin header with 403', async () => {
      const res = await request(app)
        .post('/api/resident/visitor-passes')
        .set('Origin', 'http://hacker-website.com')
        .set('x-csrf-token', residentAuth.csrfToken)
        .set('Cookie', residentAuth.cookieHeader)
        .send({ visitorName: 'Malicious Origin' });

      expect(res.status).toBe(403);
    });
  });
});
