import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Flat from '../models/Flat.js';
import Gate from '../models/Gate.js';
import VisitorPass from '../models/VisitorPass.js';
import EntryLog from '../models/EntryLog.js';
import { createUser, getAuthHeaders } from './helpers.js';

describe('Guard PIN Verification API', () => {
  let resident, guard, unassignedGuard, flat, gate1, gate2;
  let residentAuth, guardAuth, unassignedGuardAuth;

  beforeEach(async () => {
    flat = await Flat.create({ wing: 'A', flatNumber: '101' });
    gate1 = await Gate.create({ name: 'Gate 1', code: 'G1', isActive: true });
    gate2 = await Gate.create({ name: 'Gate 2', code: 'G2', isActive: true });

    resident = await createUser({
      fullName: 'Resident User',
      username: 'res_verify',
      role: 'RESIDENT',
      flatId: flat._id,
    });

    guard = await createUser({
      fullName: 'Guard Assigned',
      username: 'guard_assigned',
      role: 'GUARD',
      assignedGateIds: [gate1._id],
    });

    unassignedGuard = await createUser({
      fullName: 'Guard Unassigned',
      username: 'guard_unassigned',
      role: 'GUARD',
      assignedGateIds: [gate2._id], // Only assigned to Gate 2
    });

    residentAuth = await getAuthHeaders(resident);
    guardAuth = await getAuthHeaders(guard);
    unassignedGuardAuth = await getAuthHeaders(unassignedGuard);
  });

  it('successfully verifies valid PIN, atomically consumes pass, and creates EntryLog', async () => {
    // Resident generates pass
    const passRes = await request(app)
      .post('/api/resident/visitor-passes')
      .set('x-csrf-token', residentAuth.csrfToken)
      .set('Cookie', residentAuth.cookieHeader)
      .send({ visitorName: 'Delivery Driver', purpose: 'Package' });

    const pin = passRes.body.data.pin;
    const passId = passRes.body.data.id;

    // Guard verifies at Gate 1
    const verifyRes = await request(app)
      .post('/api/guard/visitor-passes/verify')
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({ pin, gateId: gate1._id.toString() });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.success).toBe(true);
    expect(verifyRes.body.data.verified).toBe(true);
    expect(verifyRes.body.data.resident.fullName).toBe('Resident User');
    expect(verifyRes.body.data.resident.flat).toBe('A-101');

    // Verify VisitorPass is now USED
    const passInDb = await VisitorPass.findById(passId);
    expect(passInDb.status).toBe('USED');
    expect(passInDb.usedAt).not.toBeNull();
    expect(String(passInDb.verifiedBy)).toBe(String(guard._id));
    expect(String(passInDb.gateId)).toBe(String(gate1._id));

    // Verify EntryLog was created
    const entryInDb = await EntryLog.findOne({ passId });
    expect(entryInDb).not.toBeNull();
    expect(entryInDb.visitorName).toBe('Delivery Driver');
    expect(entryInDb.decision).toBe('APPROVED');
    expect(entryInDb.visitorType).toBe('EXPECTED');
    expect(entryInDb.entryAt).not.toBeNull();
  });

  it('rejects verification if guard is not assigned to the requested gate', async () => {
    const passRes = await request(app)
      .post('/api/resident/visitor-passes')
      .set('x-csrf-token', residentAuth.csrfToken)
      .set('Cookie', residentAuth.cookieHeader)
      .send({ visitorName: 'Guest' });

    const pin = passRes.body.data.pin;

    // Unassigned guard attempts verification at Gate 1
    const res = await request(app)
      .post('/api/guard/visitor-passes/verify')
      .set('x-csrf-token', unassignedGuardAuth.csrfToken)
      .set('Cookie', unassignedGuardAuth.cookieHeader)
      .send({ pin, gateId: gate1._id.toString() });

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('Guard is not assigned to this gate');
  });

  it('rejects invalid PIN with 404', async () => {
    const res = await request(app)
      .post('/api/guard/visitor-passes/verify')
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({ pin: '000000', gateId: gate1._id.toString() });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Invalid PIN');
  });

  it('rejects already-used PIN with 400', async () => {
    const passRes = await request(app)
      .post('/api/resident/visitor-passes')
      .set('x-csrf-token', residentAuth.csrfToken)
      .set('Cookie', residentAuth.cookieHeader)
      .send({ visitorName: 'Used Guest' });

    const pin = passRes.body.data.pin;

    // First verification succeeds
    await request(app)
      .post('/api/guard/visitor-passes/verify')
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({ pin, gateId: gate1._id.toString() });

    // Second verification fails
    const secondRes = await request(app)
      .post('/api/guard/visitor-passes/verify')
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({ pin, gateId: gate1._id.toString() });

    expect(secondRes.status).toBe(400);
    expect(secondRes.body.error).toContain('already been used');
  });

  it('rejects revoked PIN with 400', async () => {
    const passRes = await request(app)
      .post('/api/resident/visitor-passes')
      .set('x-csrf-token', residentAuth.csrfToken)
      .set('Cookie', residentAuth.cookieHeader)
      .send({ visitorName: 'Revoked Guest' });

    const pin = passRes.body.data.pin;
    const passId = passRes.body.data.id;

    // Resident revokes pass
    await request(app)
      .post(`/api/resident/visitor-passes/${passId}/revoke`)
      .set('x-csrf-token', residentAuth.csrfToken)
      .set('Cookie', residentAuth.cookieHeader)
      .send({});

    // Guard attempts verification
    const res = await request(app)
      .post('/api/guard/visitor-passes/verify')
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({ pin, gateId: gate1._id.toString() });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('revoked');
  });

  it('rejects expired PIN with 400', async () => {
    // Create an expired pass directly in DB
    const { hashPin } = await import('../utils/pin.js');
    const pin = '555666';
    await VisitorPass.create({
      residentId: resident._id,
      visitorName: 'Expired Guest',
      pinDigest: hashPin(pin),
      status: 'ACTIVE',
      validFrom: new Date(Date.now() - 48 * 3600 * 1000),
      expiresAt: new Date(Date.now() - 24 * 3600 * 1000), // Expired 24 hours ago
    });

    const res = await request(app)
      .post('/api/guard/visitor-passes/verify')
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({ pin, gateId: gate1._id.toString() });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('expired');
  });

  it('prevents concurrent double-consumption of the same PIN', async () => {
    const passRes = await request(app)
      .post('/api/resident/visitor-passes')
      .set('x-csrf-token', residentAuth.csrfToken)
      .set('Cookie', residentAuth.cookieHeader)
      .send({ visitorName: 'Concurrent Guest' });

    const pin = passRes.body.data.pin;
    const passId = passRes.body.data.id;

    // Fire two simultaneous verification requests
    const [res1, res2] = await Promise.all([
      request(app)
        .post('/api/guard/visitor-passes/verify')
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({ pin, gateId: gate1._id.toString() }),
      request(app)
        .post('/api/guard/visitor-passes/verify')
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({ pin, gateId: gate1._id.toString() }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    // One must succeed (200), and the other must be rejected (400 or 409)
    expect(statuses[0]).toBe(200);
    expect([400, 409]).toContain(statuses[1]);

    // Exactly one EntryLog record must exist
    const entryLogs = await EntryLog.find({ passId });
    expect(entryLogs).toHaveLength(1);
  });
});
