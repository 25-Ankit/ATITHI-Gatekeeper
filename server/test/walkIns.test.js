import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Flat from '../models/Flat.js';
import Gate from '../models/Gate.js';
import EntryLog from '../models/EntryLog.js';
import { createUser, getAuthHeaders } from './helpers.js';

describe('Walk-in Visitor Approval Workflow API', () => {
  let resident1, resident2, guard, flat, gate;
  let resident1Auth, resident2Auth, guardAuth;

  beforeEach(async () => {
    flat = await Flat.create({ wing: 'B', flatNumber: '202' });
    gate = await Gate.create({ name: 'Main Gate', code: 'MG', isActive: true });

    resident1 = await createUser({
      fullName: 'Resident One',
      username: 'res_walkin1',
      role: 'RESIDENT',
      flatId: flat._id,
    });
    resident2 = await createUser({
      fullName: 'Resident Two',
      username: 'res_walkin2',
      role: 'RESIDENT',
      flatId: flat._id,
    });
    guard = await createUser({
      fullName: 'Gate Guard',
      username: 'guard_walkin',
      role: 'GUARD',
      assignedGateIds: [gate._id],
    });

    resident1Auth = await getAuthHeaders(resident1);
    resident2Auth = await getAuthHeaders(resident2);
    guardAuth = await getAuthHeaders(guard);
  });

  it('guard creates walk-in request in PENDING status', async () => {
    const res = await request(app)
      .post('/api/guard/walk-ins')
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({
        visitorName: 'Surprise Guest',
        visitorPhone: '9876543210',
        residentId: resident1._id.toString(),
        gateId: gate._id.toString(),
        purpose: 'Meeting',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.decision).toBe('PENDING');
    expect(res.body.data.visitorType).toBe('WALK_IN');
    expect(res.body.data.entryAt).toBeNull();
  });

  it('resident lists pending walk-ins and approves one', async () => {
    // Guard registers walk-in
    const createRes = await request(app)
      .post('/api/guard/walk-ins')
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({
        visitorName: 'Package Courier',
        residentId: resident1._id.toString(),
        gateId: gate._id.toString(),
      });

    const requestId = createRes.body.data.id;

    // Resident 1 checks pending walk-ins
    const listRes = await request(app)
      .get('/api/resident/walk-ins')
      .set('Cookie', resident1Auth.authCookie);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.some((w) => w.id === requestId)).toBe(true);

    // Resident 1 approves
    const approveRes = await request(app)
      .post(`/api/resident/walk-ins/${requestId}/approve`)
      .set('x-csrf-token', resident1Auth.csrfToken)
      .set('Cookie', resident1Auth.cookieHeader)
      .send({});

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.decision).toBe('APPROVED');
    expect(approveRes.body.data.entryAt).not.toBeNull();

    // Verify in database
    const inDb = await EntryLog.findById(requestId);
    expect(inDb.decision).toBe('APPROVED');
    expect(inDb.entryAt).not.toBeNull();
  });

  it('resident rejects walk-in with a reason', async () => {
    const createRes = await request(app)
      .post('/api/guard/walk-ins')
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({
        visitorName: 'Salesperson',
        residentId: resident1._id.toString(),
        gateId: gate._id.toString(),
      });

    const requestId = createRes.body.data.id;

    const rejectRes = await request(app)
      .post(`/api/resident/walk-ins/${requestId}/reject`)
      .set('x-csrf-token', resident1Auth.csrfToken)
      .set('Cookie', resident1Auth.cookieHeader)
      .send({ rejectionReason: 'No solicitors please' });

    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.decision).toBe('REJECTED');
    expect(rejectRes.body.data.rejectionReason).toBe('No solicitors please');
    expect(rejectRes.body.data.entryAt).toBeNull();
  });

  it('resident cannot approve or reject another resident walk-in (404)', async () => {
    const createRes = await request(app)
      .post('/api/guard/walk-ins')
      .set('x-csrf-token', guardAuth.csrfToken)
      .set('Cookie', guardAuth.cookieHeader)
      .send({
        visitorName: 'Guest for Res1',
        residentId: resident1._id.toString(),
        gateId: gate._id.toString(),
      });

    const requestId = createRes.body.data.id;

    // Resident 2 attempts approval
    const res = await request(app)
      .post(`/api/resident/walk-ins/${requestId}/approve`)
      .set('x-csrf-token', resident2Auth.csrfToken)
      .set('Cookie', resident2Auth.cookieHeader)
      .send({});

    expect(res.status).toBe(404);
  });
});
