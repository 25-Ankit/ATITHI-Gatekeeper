import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Flat from '../models/Flat.js';
import VisitorPass from '../models/VisitorPass.js';
import { createUser, getAuthHeaders } from './helpers.js';

describe('Resident Visitor Passes API', () => {
  let resident1, resident2, guard, flat;
  let resident1Auth, resident2Auth, guardAuth;

  beforeEach(async () => {
    flat = await Flat.create({ wing: 'A', flatNumber: '101' });

    resident1 = await createUser({
      fullName: 'Resident One',
      username: 'res1',
      role: 'RESIDENT',
      flatId: flat._id,
    });
    resident2 = await createUser({
      fullName: 'Resident Two',
      username: 'res2',
      role: 'RESIDENT',
      flatId: flat._id,
    });
    guard = await createUser({
      fullName: 'Guard User',
      username: 'guard_p',
      role: 'GUARD',
    });

    resident1Auth = await getAuthHeaders(resident1);
    resident2Auth = await getAuthHeaders(resident2);
    guardAuth = await getAuthHeaders(guard);
  });

  describe('POST /api/resident/visitor-passes', () => {
    it('creates pass, returns 6-digit PIN once, and does not expose pinDigest', async () => {
      const res = await request(app)
        .post('/api/resident/visitor-passes')
        .set('x-csrf-token', resident1Auth.csrfToken)
        .set('Cookie', resident1Auth.cookieHeader)
        .send({
          visitorName: 'John Doe',
          visitorPhone: '9876543210',
          purpose: 'Family Visit',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);

      // Plaintext PIN returned ONLY upon creation
      expect(res.body.data.pin).toBeDefined();
      expect(typeof res.body.data.pin).toBe('string');
      expect(res.body.data.pin).toHaveLength(6);
      expect(/^\d{6}$/.test(res.body.data.pin)).toBe(true);

      // Sensitive pinDigest MUST NOT be exposed
      expect(res.body.data.pinDigest).toBeUndefined();

      // Stored in database
      const inDb = await VisitorPass.findById(res.body.data.id);
      expect(inDb).not.toBeNull();
      expect(inDb.pinDigest).toBeDefined();
      expect(inDb.status).toBe('ACTIVE');
    });

    it('rejects creation from non-resident (e.g. guard) with 403', async () => {
      const res = await request(app)
        .post('/api/resident/visitor-passes')
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({ visitorName: 'John Doe' });

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/resident/visitor-passes', () => {
    it('lists only passes belonging to the authenticated resident', async () => {
      // Create pass for resident1
      await request(app)
        .post('/api/resident/visitor-passes')
        .set('x-csrf-token', resident1Auth.csrfToken)
        .set('Cookie', resident1Auth.cookieHeader)
        .send({ visitorName: 'Visitor for Res1' });

      // Create pass for resident2
      await request(app)
        .post('/api/resident/visitor-passes')
        .set('x-csrf-token', resident2Auth.csrfToken)
        .set('Cookie', resident2Auth.cookieHeader)
        .send({ visitorName: 'Visitor for Res2' });

      // Resident 1 checks their passes
      const res = await request(app)
        .get('/api/resident/visitor-passes')
        .set('Cookie', resident1Auth.authCookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].visitorName).toBe('Visitor for Res1');
      // Subsequent listing MUST NOT include plaintext PIN or pinDigest
      expect(res.body.data[0].pin).toBeUndefined();
      expect(res.body.data[0].pinDigest).toBeUndefined();
    });
  });

  describe('POST /api/resident/visitor-passes/:id/revoke', () => {
    it('allows resident to revoke their own active pass', async () => {
      const createRes = await request(app)
        .post('/api/resident/visitor-passes')
        .set('x-csrf-token', resident1Auth.csrfToken)
        .set('Cookie', resident1Auth.cookieHeader)
        .send({ visitorName: 'Revocable Guest' });

      const passId = createRes.body.data.id;

      const revokeRes = await request(app)
        .post(`/api/resident/visitor-passes/${passId}/revoke`)
        .set('x-csrf-token', resident1Auth.csrfToken)
        .set('Cookie', resident1Auth.cookieHeader)
        .send({});

      expect(revokeRes.status).toBe(200);
      expect(revokeRes.body.data.status).toBe('REVOKED');

      const inDb = await VisitorPass.findById(passId);
      expect(inDb.status).toBe('REVOKED');
    });

    it('rejects attempts to revoke another resident pass with 404', async () => {
      const createRes = await request(app)
        .post('/api/resident/visitor-passes')
        .set('x-csrf-token', resident1Auth.csrfToken)
        .set('Cookie', resident1Auth.cookieHeader)
        .send({ visitorName: 'Res1 Guest' });

      const passId = createRes.body.data.id;

      // Resident 2 attempts to revoke Resident 1 pass
      const res = await request(app)
        .post(`/api/resident/visitor-passes/${passId}/revoke`)
        .set('x-csrf-token', resident2Auth.csrfToken)
        .set('Cookie', resident2Auth.cookieHeader)
        .send({});

      expect(res.status).toBe(404);
    });
  });
});
