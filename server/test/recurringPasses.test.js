import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Flat from '../models/Flat.js';
import Gate from '../models/Gate.js';
import RecurringPass from '../models/RecurringPass.js';
import EntryLog from '../models/EntryLog.js';
import { createUser, getAuthHeaders } from './helpers.js';

describe('Recurring Staff Passes API', () => {
  let resident, guard, flat, gate;
  let residentAuth, guardAuth;

  beforeEach(async () => {
    flat = await Flat.create({ wing: 'C', flatNumber: '301' });
    gate = await Gate.create({ name: 'Service Gate', code: 'SG1', isActive: true });

    resident = await createUser({
      fullName: 'Resident Recurring',
      username: 'res_rec',
      role: 'RESIDENT',
      flatId: flat._id,
    });

    guard = await createUser({
      fullName: 'Guard Staff',
      username: 'guard_staff',
      role: 'GUARD',
      assignedGateIds: [gate._id],
    });

    residentAuth = await getAuthHeaders(resident);
    guardAuth = await getAuthHeaders(guard);
  });

  describe('Resident Operations', () => {
    it('creates a recurring pass for domestic staff', async () => {
      const res = await request(app)
        .post('/api/resident/recurring-passes')
        .set('x-csrf-token', residentAuth.csrfToken)
        .set('Cookie', residentAuth.cookieHeader)
        .send({
          staffName: 'Kamla Bai',
          staffType: 'Housekeeper',
          phone: '9876543210',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.staffName).toBe('Kamla Bai');
      expect(res.body.data.status).toBe('ACTIVE');
    });

    it('lists recurring passes for resident', async () => {
      await RecurringPass.create({
        residentId: resident._id,
        staffName: 'Ramesh Cook',
        staffType: 'Cook',
      });

      const res = await request(app)
        .get('/api/resident/recurring-passes')
        .set('Cookie', residentAuth.authCookie);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].staffName).toBe('Ramesh Cook');
    });

    it('updates staff pass status to SUSPENDED', async () => {
      const pass = await RecurringPass.create({
        residentId: resident._id,
        staffName: 'Sunil Driver',
        staffType: 'Driver',
        status: 'ACTIVE',
      });

      const res = await request(app)
        .patch(`/api/resident/recurring-passes/${pass._id}/status`)
        .set('x-csrf-token', residentAuth.csrfToken)
        .set('Cookie', residentAuth.cookieHeader)
        .send({ status: 'SUSPENDED' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('SUSPENDED');
    });
  });

  describe('Guard Operations', () => {
    it('guard verifies staff entry and logs an entry record', async () => {
      const pass = await RecurringPass.create({
        residentId: resident._id,
        staffName: 'Daily Maid',
        staffType: 'Housekeeper',
        status: 'ACTIVE',
      });

      const res = await request(app)
        .post(`/api/guard/recurring-passes/${pass._id}/verify`)
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({ gateId: gate._id.toString() });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.verified).toBe(true);
      expect(res.body.data.entry.visitorType).toBe('RECURRING');

      // Check EntryLog in database
      const entryInDb = await EntryLog.findOne({
        residentId: resident._id,
        visitorType: 'RECURRING',
      });
      expect(entryInDb).not.toBeNull();
      expect(entryInDb.visitorName).toBe('Daily Maid');
    });

    it('rejects verification if recurring pass is SUSPENDED with 400', async () => {
      const pass = await RecurringPass.create({
        residentId: resident._id,
        staffName: 'Suspended Worker',
        staffType: 'Gardener',
        status: 'SUSPENDED',
      });

      const res = await request(app)
        .post(`/api/guard/recurring-passes/${pass._id}/verify`)
        .set('x-csrf-token', guardAuth.csrfToken)
        .set('Cookie', guardAuth.cookieHeader)
        .send({ gateId: gate._id.toString() });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('suspended');
    });
  });
});
