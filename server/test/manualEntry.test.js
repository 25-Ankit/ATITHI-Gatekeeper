import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Flat from '../models/Flat.js';
import Gate from '../models/Gate.js';
import User from '../models/User.js';
import EntryLog from '../models/EntryLog.js';
import VisitorPass from '../models/VisitorPass.js';
import { createUser, getAuthHeaders } from './helpers.js';
import { realtimeEmitter } from '../realtime/eventEmitter.js';
import * as emailService from '../services/emailService.js';

describe('Manual Walk-in Retrospective Entry API', () => {
  let admin, resident, resident2, guard1, guard2, flat1, flat2, gate1, gate2;
  let adminAuth, residentAuth, guard1Auth, guard2Auth;

  beforeEach(async () => {
    flat1 = await Flat.create({ wing: 'A', flatNumber: '101' });
    flat2 = await Flat.create({ wing: 'B', flatNumber: '202' });
    gate1 = await Gate.create({ name: 'North Gate', code: 'NG' });
    gate2 = await Gate.create({ name: 'South Gate', code: 'SG' });

    admin = await createUser({
      fullName: 'Admin Supervisor',
      username: 'admin_manual',
      role: 'ADMIN',
    });

    resident = await createUser({
      fullName: 'Resident Sharma',
      username: 'res_sharma',
      email: 'sharma@society.test',
      role: 'RESIDENT',
      flatId: flat1._id,
    });

    resident2 = await createUser({
      fullName: 'Resident Verma',
      username: 'res_verma',
      email: 'verma@society.test',
      role: 'RESIDENT',
      flatId: flat2._id,
    });

    guard1 = await createUser({
      fullName: 'Guard Ramesh',
      username: 'guard_ramesh',
      role: 'GUARD',
      assignedGateIds: [gate1._id],
    });

    guard2 = await createUser({
      fullName: 'Guard Suresh',
      username: 'guard_suresh',
      role: 'GUARD',
      assignedGateIds: [gate2._id],
    });

    adminAuth = await getAuthHeaders(admin);
    residentAuth = await getAuthHeaders(resident);
    guard1Auth = await getAuthHeaders(guard1);
    guard2Auth = await getAuthHeaders(guard2);
  });

  // 1. Successful manual visitor entry
  it('1. successfully records retrospective manual entry with valid data', async () => {
    const entryTime = new Date(Date.now() - 30 * 60 * 1000).toISOString(); // 30 mins ago
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Rajesh Kumar',
        visitorPhone: '9876543210',
        purpose: 'Personal Guest',
        residentId: resident._id.toString(),
        flatId: flat1._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: entryTime,
        manualEntryReason: 'Visitor entered before registration',
        additionalExplanation: 'Guard was attending gate intercom',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.visitorName).toBe('Rajesh Kumar');
    expect(res.body.data.visitorPhone).toBe('9876543210');
    expect(res.body.data.purpose).toBe('Personal Guest');
    expect(res.body.data.decision).toBe('APPROVED');
    expect(res.body.data.exitAt).toBeNull();
  });

  // 2. Required visitor name
  it('2. rejects request when visitorName is missing or empty', async () => {
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: '   ',
        purpose: 'Courier',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: new Date(Date.now() - 10000).toISOString(),
        manualEntryReason: 'System unavailable at arrival',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Visitor name is required');
  });

  // 3. Required flat/resident
  it('3. rejects request when residentId is missing', async () => {
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Ravi Teja',
        purpose: 'Electrician',
        gateId: gate1._id.toString(),
        entryAt: new Date(Date.now() - 10000).toISOString(),
        manualEntryReason: 'Emergency entry',
      });

    expect(res.status).toBe(400);
  });

  // 4. Required visit purpose
  it('4. rejects request when purpose is empty or missing', async () => {
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Ravi Teja',
        purpose: '',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: new Date(Date.now() - 10000).toISOString(),
        manualEntryReason: 'Emergency entry',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Purpose of visit is required');
  });

  // 5. Required manual-entry reason
  it('5. rejects request when manual-entry reason is missing', async () => {
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Amit Patel',
        purpose: 'Guest',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: new Date(Date.now() - 10000).toISOString(),
        manualEntryReason: '',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Reason for manual entry is required');
  });

  // 6. Optional phone number
  it('6. succeeds when phone number is omitted or empty', async () => {
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Sunil Rao',
        purpose: 'Plumber',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: new Date(Date.now() - 20000).toISOString(),
        manualEntryReason: 'Guard missed the initial registration',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.visitorPhone).toBe('');
  });

  // 7. Assigned gate enforcement
  it('7. succeeds when guard submits for their assigned gate', async () => {
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Priya Joshi',
        purpose: 'Friend',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: new Date(Date.now() - 15000).toISOString(),
        manualEntryReason: 'Visitor entered before registration',
      });

    expect(res.status).toBe(201);
    expect(String(res.body.data.gateId?.id ?? res.body.data.gateId?._id ?? res.body.data.gateId)).toBe(String(gate1._id));
  });

  // 8. Cross-gate authorization rejection
  it('8. rejects request with 403 when guard submits for an unassigned gate', async () => {
    // Guard 1 is assigned only to Gate 1 (North Gate), attempts Gate 2 (South Gate)
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Sneha Roy',
        purpose: 'Delivery',
        residentId: resident._id.toString(),
        gateId: gate2._id.toString(), // Gate 2 is not assigned to Guard 1
        entryAt: new Date(Date.now() - 10000).toISOString(),
        manualEntryReason: 'Other',
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('Guard is not assigned to the requested gate');
  });

  // 9. Invalid flat/resident reference
  it('9. rejects request when flatId does not belong to resident or resident is invalid', async () => {
    // Resident belongs to flat1, but request specifies flat2
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Mismatched Resident',
        purpose: 'Guest',
        residentId: resident._id.toString(),
        flatId: flat2._id.toString(), // Mismatch!
        gateId: gate1._id.toString(),
        entryAt: new Date(Date.now() - 10000).toISOString(),
        manualEntryReason: 'Visitor entered before registration',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Provided flat does not match');
  });

  // 10. Future entry timestamp rejection
  it('10. rejects entry timestamp set in the future with 400', async () => {
    const futureTime = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour in future
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Time Traveler',
        purpose: 'Guest',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: futureTime,
        manualEntryReason: 'Other',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('cannot be in the future');
  });

  // 11. Excessively old entry timestamp rejection (>24 hours)
  it('11. rejects entry timestamp older than the 24-hour limit with 400', async () => {
    const ancientTime = new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(); // 26 hours ago
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Old Entry',
        purpose: 'Maintenance',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: ancientTime,
        manualEntryReason: 'Visitor entered before registration',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('older than 24 hours');
  });

  // 12. Authenticated guard identity (guardId derived strictly from session)
  it('12. enforces authenticated guard identity and ignores untrusted guardId in payload', async () => {
    const entryTime = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Identity Verified',
        purpose: 'Courier',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        guardId: admin._id.toString(), // Attacker tries spoofing guardId to admin
        entryAt: entryTime,
        manualEntryReason: 'Visitor entered before registration',
      });

    expect(res.status).toBe(201);
    const dbEntry = await EntryLog.findById(res.body.data.id);
    expect(String(dbEntry.guardId)).toBe(String(guard1._id));
    expect(String(dbEntry.guardId)).not.toBe(String(admin._id));
  });

  // 13. Correct manual-entry classification
  it('13. sets entryMethod to MANUAL_RETROSPECTIVE and visitorType to WALK_IN', async () => {
    const entryTime = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Classification Check',
        purpose: 'Food Delivery',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: entryTime,
        manualEntryReason: 'System unavailable at arrival',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.entryMethod).toBe('MANUAL_RETROSPECTIVE');
    expect(res.body.data.visitorType).toBe('WALK_IN');

    const dbEntry = await EntryLog.findById(res.body.data.id);
    expect(dbEntry.entryMethod).toBe('MANUAL_RETROSPECTIVE');
    expect(dbEntry.manualEntryReason).toContain('System unavailable at arrival');
  });

  // 14. RecordedAt server timestamp
  it('14. sets recordedAt server timestamp independently from client entryAt', async () => {
    const beforeCall = Date.now();
    const pastEntry = new Date(Date.now() - 120 * 60 * 1000).toISOString(); // 2 hours ago

    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Timestamp Test',
        purpose: 'Guest',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: pastEntry,
        manualEntryReason: 'Guard missed the initial registration',
      });

    expect(res.status).toBe(201);
    const afterCall = Date.now();

    const dbEntry = await EntryLog.findById(res.body.data.id);
    expect(dbEntry.recordedAt).toBeDefined();
    const recordedTime = new Date(dbEntry.recordedAt).getTime();
    expect(recordedTime).toBeGreaterThanOrEqual(beforeCall - 1000);
    expect(recordedTime).toBeLessThanOrEqual(afterCall + 1000);
  });

  // 15. Actual entryAt preservation
  it('15. preserves actual entryAt timestamp accurately', async () => {
    const actualEntry = new Date(Date.now() - 45 * 60 * 1000);
    actualEntry.setMilliseconds(0);

    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Preserved Time Visitor',
        purpose: 'Guest',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: actualEntry.toISOString(),
        manualEntryReason: 'Visitor entered before registration',
      });

    expect(res.status).toBe(201);
    const dbEntry = await EntryLog.findById(res.body.data.id);
    expect(new Date(dbEntry.entryAt).getTime()).toBe(actualEntry.getTime());
  });

  // 16. Visitor exit recording
  it('16. allows manual retrospective entries to be checked out via standard checkout API', async () => {
    const entryTime = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const createRes = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Checkout Candidate',
        purpose: 'Maintenance',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: entryTime,
        manualEntryReason: 'Visitor entered before registration',
      });

    expect(createRes.status).toBe(201);
    const entryId = createRes.body.data.id;

    // Check-out by Guard 1
    const checkoutRes = await request(app)
      .post(`/api/guard/entries/${entryId}/check-out`)
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({});

    expect(checkoutRes.status).toBe(200);
    expect(checkoutRes.body.data.exitAt).not.toBeNull();

    const dbEntry = await EntryLog.findById(entryId);
    expect(dbEntry.exitAt).not.toBeNull();
  });

  // 17. Resident notification
  it('17. emits visitor:manual-entry-recorded event targeting resident room', async () => {
    let capturedEvent = null;
    const listener = (data) => {
      capturedEvent = data;
    };
    realtimeEmitter.once('visitor:manual-entry-recorded', listener);

    const entryTime = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Realtime Notify Visitor',
        purpose: 'Parcel',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: entryTime,
        manualEntryReason: 'Visitor entered before registration',
      });

    expect(res.status).toBe(201);
    expect(capturedEvent).not.toBeNull();
    expect(capturedEvent.visitorName).toBe('Realtime Notify Visitor');
    expect(capturedEvent.residentId).toBe(resident._id.toString());
    expect(capturedEvent.flatNumber).toBe('101');
    expect(capturedEvent.wing).toBe('A');
    expect(capturedEvent.gateName).toBe('North Gate');
    expect(capturedEvent.guardName).toBe('Guard Ramesh');
  });

  // 18. Admin notification
  it('18. dispatches notification payload containing admin audit details without secrets', async () => {
    let capturedEvent = null;
    const listener = (data) => {
      capturedEvent = data;
    };
    realtimeEmitter.once('visitor:manual-entry-recorded', listener);

    const entryTime = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Audit Safe Visitor',
        purpose: 'Service',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: entryTime,
        manualEntryReason: 'Emergency entry',
      });

    expect(capturedEvent).toBeDefined();
    // Invariant: No password hash, tokens, or PINs in notification
    expect(capturedEvent.passwordHash).toBeUndefined();
    expect(capturedEvent.token).toBeUndefined();
    expect(capturedEvent.pin).toBeUndefined();
    expect(capturedEvent.manualEntryReason).toBe('Emergency entry');
  });

  // 19. Email failure handling
  it('19. safely handles email service errors without aborting manual entry creation', async () => {
    // Force email service to simulate transport failure
    const sendMailSpy = vi.spyOn(emailService, 'sendManualEntryRecordedEmail').mockRejectedValueOnce(
      new Error('SMTP Transport network failure')
    );

    const entryTime = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'Email Resilience Visitor',
        purpose: 'Guest',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: entryTime,
        manualEntryReason: 'Visitor entered before registration',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const dbEntry = await EntryLog.findById(res.body.data.id);
    expect(dbEntry).not.toBeNull();
    expect(dbEntry.visitorName).toBe('Email Resilience Visitor');

    sendMailSpy.mockRestore();
  });

  // 20. No accidental creation of fake PIN approvals
  it('20. does not create fake VisitorPass documents or fake PINs', async () => {
    const initialPassCount = await VisitorPass.countDocuments();

    const entryTime = new Date(Date.now() - 20 * 60 * 1000).toISOString();
    const res = await request(app)
      .post('/api/guard/entries/manual')
      .set('x-csrf-token', guard1Auth.csrfToken)
      .set('Cookie', guard1Auth.cookieHeader)
      .send({
        visitorName: 'No Fake Pass Visitor',
        purpose: 'Guest',
        residentId: resident._id.toString(),
        gateId: gate1._id.toString(),
        entryAt: entryTime,
        manualEntryReason: 'Visitor entered before registration',
      });

    expect(res.status).toBe(201);
    const finalPassCount = await VisitorPass.countDocuments();
    expect(finalPassCount).toBe(initialPassCount);

    const dbEntry = await EntryLog.findById(res.body.data.id);
    expect(dbEntry.passId).toBeNull();
  });
});
