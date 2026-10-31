import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Flat from '../models/Flat.js';
import SosAlert from '../models/SosAlert.js';
import { createUser, getAuthHeaders } from './helpers.js';

describe('Emergency SOS Incident Management API', () => {
  let admin, resident, guard, flat;
  let adminAuth, residentAuth, guardAuth;

  beforeEach(async () => {
    flat = await Flat.create({ wing: 'E', flatNumber: '505' });

    admin = await createUser({
      fullName: 'Society Admin',
      username: 'admin_sos',
      role: 'ADMIN',
    });

    resident = await createUser({
      fullName: 'Resident In Danger',
      username: 'res_sos',
      role: 'RESIDENT',
      flatId: flat._id,
    });

    guard = await createUser({
      fullName: 'Guard Responder',
      username: 'guard_sos',
      role: 'GUARD',
    });

    adminAuth = await getAuthHeaders(admin);
    residentAuth = await getAuthHeaders(resident);
    guardAuth = await getAuthHeaders(guard);
  });

  it('resident triggers SOS, creating an OPEN alert with resident & flat info', async () => {
    const res = await request(app)
      .post('/api/resident/sos')
      .set('x-csrf-token', residentAuth.csrfToken)
      .set('Cookie', residentAuth.cookieHeader)
      .send({});

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('OPEN');
    expect(res.body.data.residentId.fullName).toBe('Resident In Danger');

    // Verify in database
    const inDb = await SosAlert.findById(res.body.data.id);
    expect(inDb).not.toBeNull();
    expect(inDb.status).toBe('OPEN');
  });

  it('guard views alerts, acknowledges, and resolves an SOS alert', async () => {
    // 1. Resident triggers SOS
    const triggerRes = await request(app)
      .post('/api/resident/sos')
      .set('x-csrf-token', residentAuth.csrfToken)
      .set('Cookie', residentAuth.cookieHeader)
      .send({});

    const alertId = triggerRes.body.data.id;

    // 2. Guard lists SOS alerts
    const listRes = await request(app)
      .get('/api/guard/sos?status=OPEN')
      .set('Cookie', guardAuth.authCookie);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.some((a) => a.id === alertId)).toBe(true);

    // 3. Guard acknowledges alert
    const ackRes = await request(app)
      .post(`/api/guard/sos/${alertId}/acknowledge`)
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({});

    expect(ackRes.status).toBe(200);
    expect(ackRes.body.data.status).toBe('ACKNOWLEDGED');
    expect(ackRes.body.data.acknowledgedBy.fullName).toBe('Guard Responder');
    expect(ackRes.body.data.acknowledgedAt).not.toBeNull();

    // 4. Duplicate acknowledgement fails with 400
    const dupAckRes = await request(app)
      .post(`/api/guard/sos/${alertId}/acknowledge`)
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({});

    expect(dupAckRes.status).toBe(400);
    expect(dupAckRes.body.error).toContain('already been acknowledged');

    // 5. Guard resolves alert
    const resolveRes = await request(app)
      .post(`/api/guard/sos/${alertId}/resolve`)
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({});

    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.status).toBe('RESOLVED');
    expect(resolveRes.body.data.resolvedAt).not.toBeNull();

    // 6. Duplicate resolution fails with 400
    const dupResolveRes = await request(app)
      .post(`/api/guard/sos/${alertId}/resolve`)
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({});

    expect(dupResolveRes.status).toBe(400);
  });

  it('admin views complete SOS incident history with responder audit details', async () => {
    // Resident triggers
    const triggerRes = await request(app)
      .post('/api/resident/sos')
      .set('x-csrf-token', residentAuth.csrfToken)
      .set('Cookie', residentAuth.cookieHeader)
      .send({});

    const alertId = triggerRes.body.data.id;

    // Guard acknowledges
    await request(app)
      .post(`/api/guard/sos/${alertId}/acknowledge`)
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({});

    // Admin views history
    const adminRes = await request(app)
      .get('/api/admin/sos')
      .set('Cookie', adminAuth.authCookie);

    expect(adminRes.status).toBe(200);
    const incident = adminRes.body.data.find((a) => a.id === alertId);
    expect(incident).toBeDefined();
    expect(incident.residentId.fullName).toBe('Resident In Danger');
    expect(incident.acknowledgedBy.fullName).toBe('Guard Responder');
  });
});
