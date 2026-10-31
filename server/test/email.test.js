import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as emailService from '../services/emailService.js';

describe('Nodemailer Free Email Notification Service', () => {
  let mockSendMail;

  beforeEach(() => {
    emailService.clearDeliveryLog();
    mockSendMail = vi.fn().mockResolvedValue({ messageId: 'test-msg-123' });
    emailService.setTestTransporter({ sendMail: mockSendMail });
  });

  it('sends visitor verified notification with correct recipient and content', async () => {
    const success = await emailService.sendVisitorVerifiedEmail('resident@society.org', {
      eventId: 'evt-101',
      visitorName: 'Swiggy Delivery',
      purpose: 'Food Delivery',
      wing: 'A',
      flatNumber: '202',
      gateName: 'North Gate',
      entryAt: new Date().toISOString(),
    });

    expect(success).toBe(true);
    expect(mockSendMail).toHaveBeenCalledTimes(1);

    const callArgs = mockSendMail.mock.calls[0][0];
    expect(callArgs.to).toBe('resident@society.org');
    expect(callArgs.subject).toContain('Visitor Arrival Notice');
    expect(callArgs.text).toContain('Swiggy Delivery');
    expect(callArgs.text).toContain('Food Delivery');
    expect(callArgs.text).toContain('North Gate');

    // Security check: NEVER include PINs or tokens
    expect(callArgs.text).not.toContain('pin');
    expect(callArgs.html).not.toContain('pinDigest');
  });

  it('sends walk-in approval request email', async () => {
    const success = await emailService.sendWalkInRequestedEmail('resident@society.org', {
      eventId: 'evt-102',
      visitorName: 'John Carpenter',
      purpose: 'Plumber/Maintenance',
      gateName: 'Main Gate',
      createdAt: new Date().toISOString(),
    });

    expect(success).toBe(true);
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    expect(mockSendMail.mock.calls[0][0].subject).toContain('Walk-in Visitor');
    expect(mockSendMail.mock.calls[0][0].text).toContain('John Carpenter');
  });

  it('sends emergency SOS alert to all guard and admin emails', async () => {
    const recipients = ['guard1@society.org', 'admin@society.org'];

    await emailService.sendSosTriggeredEmail(recipients, {
      eventId: 'evt-103',
      residentName: 'Alice Resident',
      wing: 'B',
      flatNumber: '404',
      createdAt: new Date().toISOString(),
    });

    expect(mockSendMail).toHaveBeenCalledTimes(2);
    expect(mockSendMail.mock.calls[0][0].subject).toContain('URGENT: Emergency SOS Alert');
    expect(mockSendMail.mock.calls[0][0].html).toContain('Alice Resident');
  });

  it('sends SOS status update (acknowledged and resolved)', async () => {
    await emailService.sendSosStatusUpdateEmail(
      'resident@society.org',
      {
        eventId: 'evt-104',
        alertId: 'alert-999',
        status: 'ACKNOWLEDGED',
        acknowledgedBy: 'Officer Sharma',
        timestamp: new Date().toISOString(),
      },
      'ACKNOWLEDGED',
    );

    expect(mockSendMail).toHaveBeenCalledTimes(1);
    expect(mockSendMail.mock.calls[0][0].subject).toContain('SOS Alert ACKNOWLEDGED');
    expect(mockSendMail.mock.calls[0][0].text).toContain('Officer Sharma');
  });

  it('prevents duplicate email dispatch when same eventId is sent to same recipient', async () => {
    const payload = {
      eventId: 'evt-dup-check',
      visitorName: 'Visitor Once',
      purpose: 'Guest',
      wing: 'C',
      flatNumber: '301',
    };

    const first = await emailService.sendVisitorVerifiedEmail('resident@society.org', payload);
    const second = await emailService.sendVisitorVerifiedEmail('resident@society.org', payload);

    expect(first).toBe(true);
    expect(second).toBe(true);
    // Transporter was called only once!
    expect(mockSendMail).toHaveBeenCalledTimes(1);

    const log = emailService.getDeliveryLog();
    expect(log.some((l) => l.status === 'SKIPPED_DUPLICATE')).toBe(true);
  });

  it('skips dispatch for invalid or missing recipient email without throwing', async () => {
    const success = await emailService.sendEmail({
      eventId: 'evt-invalid',
      to: 'invalid-address',
      subject: 'Test',
      text: 'Test',
    });

    expect(success).toBe(false);
    expect(mockSendMail).not.toHaveBeenCalled();

    const log = emailService.getDeliveryLog();
    expect(log[0].status).toBe('SKIPPED_INVALID_RECIPIENT');
  });

  it('safely handles SMTP transport failures without throwing errors', async () => {
    mockSendMail.mockRejectedValueOnce(new Error('SMTP connection timeout'));

    const success = await emailService.sendEmail({
      eventId: 'evt-fail',
      to: 'valid@society.org',
      subject: 'Test Failure',
      text: 'Test',
    });

    expect(success).toBe(false);
    const log = emailService.getDeliveryLog();
    expect(log[0].status).toBe('FAILED');
    expect(log[0].error).toContain('SMTP connection timeout');
  });
});
