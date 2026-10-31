import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Flat from '../models/Flat.js';
import Gate from '../models/Gate.js';
import EntryLog from '../models/EntryLog.js';
import { createUser, getAuthHeaders } from './helpers.js';

describe('Admin Analytics, Export, and Resident Entries API', () => {
  let admin, resident, guard, flat, gate;
  let adminAuth, residentAuth;

  beforeEach(async () => {
    flat = await Flat.create({ wing: 'Z', flatNumber: '999' });
    gate = await Gate.create({ name: 'Alpha Gate', code: 'GA1', isActive: true });

    admin = await createUser({
      fullName: 'Analytics Admin',
      username: 'admin_ana',
      role: 'ADMIN',
    });
    resident = await createUser({
      fullName: 'Analytics Resident',
      username: 'res_ana',
      role: 'RESIDENT',
      flatId: flat._id,
    });
    guard = await createUser({
      fullName: 'Analytics Guard',
      username: 'guard_ana',
      role: 'GUARD',
      assignedGateIds: [gate._id],
    });

    adminAuth = await getAuthHeaders(admin);
    residentAuth = await getAuthHeaders(resident);

    // Create sample entry logs
    await EntryLog.create({
      visitorName: 'Food Delivery Guy',
      purpose: 'Food Delivery',
      residentId: resident._id,
      guardId: guard._id,
      gateId: gate._id,
      visitorType: 'EXPECTED',
      decision: 'APPROVED',
      entryAt: new Date(),
    });

    await EntryLog.create({
      visitorName: 'Package Courier Guy',
      purpose: 'Courier',
      residentId: resident._id,
      guardId: guard._id,
      gateId: gate._id,
      visitorType: 'EXPECTED',
      decision: 'APPROVED',
      entryAt: new Date(Date.now() - 2 * 3600 * 1000), // 2 hours ago
    });
  });

  it('GET /api/resident/entries returns approved visitor entries for authenticated resident', async () => {
    const res = await request(app)
      .get('/api/resident/entries')
      .set('Cookie', residentAuth.authCookie);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(2);
    expect(res.body.data[0].decision).toBe('APPROVED');
  });

  it('GET /api/admin/analytics returns aggregated statistics for dashboard charts', async () => {
    const res = await request(app)
      .get('/api/admin/analytics')
      .set('Cookie', adminAuth.authCookie);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalToday).toBe(2);
    expect(res.body.data.totalWeek).toBe(2);
    expect(res.body.data.hourlyDistribution).toHaveLength(24);
    expect(res.body.data.categoryDistribution.length).toBeGreaterThanOrEqual(1);
  });

  it('GET /api/admin/reports/export downloads CSV text of entry logs', async () => {
    const res = await request(app)
      .get('/api/admin/reports/export')
      .set('Cookie', adminAuth.authCookie);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.text).toContain('Entry ID,Visitor Name,Purpose,Visitor Type,Gate,Resident,Entry Time,Exit Time,Status');
    expect(res.text).toContain('Food Delivery Guy');
  });
});
