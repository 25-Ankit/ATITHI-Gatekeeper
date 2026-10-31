import nodemailer from 'nodemailer';
import env from '../config/env.js';
import logger from '../utils/logger.js';

let transporter = null;
const deliveryLog = [];
const MAX_LOG_SIZE = 200;

/**
 * Creates or retrieves the Nodemailer transporter.
 */
export function getTransporter() {
  if (transporter) return transporter;

  if (env.smtpHost && env.smtpUser && env.smtpPass) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  }
  return transporter;
}

/**
 * Allows tests to inject a mock transporter.
 */
export function setTestTransporter(mockTransporter) {
  transporter = mockTransporter;
}

export function getDeliveryLog() {
  return [...deliveryLog];
}

export function clearDeliveryLog() {
  deliveryLog.length = 0;
}

function logDelivery(entry) {
  deliveryLog.unshift({
    ...entry,
    timestamp: new Date().toISOString(),
  });
  if (deliveryLog.length > MAX_LOG_SIZE) {
    deliveryLog.pop();
  }
}

/**
 * Dispatches an email safely in the background.
 * Failures never throw or affect callers.
 */
export async function sendEmail({ eventId, to, subject, text, html }) {
  if (!to || !to.includes('@')) {
    logDelivery({ eventId, recipient: to, subject, status: 'SKIPPED_INVALID_RECIPIENT' });
    return false;
  }

  // Deduplication check
  if (eventId) {
    const alreadySent = deliveryLog.some(
      (log) => log.eventId === eventId && log.recipient === to && log.status === 'SENT',
    );
    if (alreadySent) {
      logDelivery({ eventId, recipient: to, subject, status: 'SKIPPED_DUPLICATE' });
      return true;
    }
  }

  const activeTransporter = getTransporter();
  if (!activeTransporter) {
    logger.debug(`[email] SMTP not configured. Skipped dispatch to ${to}: "${subject}"`);
    logDelivery({ eventId, recipient: to, subject, status: 'SKIPPED_NO_SMTP' });
    return false;
  }

  try {
    await activeTransporter.sendMail({
      from: env.mailFrom,
      to,
      subject,
      text,
      html,
    });

    logDelivery({ eventId, recipient: to, subject, status: 'SENT' });
    return true;
  } catch (err) {
    logger.error(`[email] Failed to send email to ${to}: ${err.message}`);
    logDelivery({ eventId, recipient: to, subject, status: 'FAILED', error: err.message });
    return false;
  }
}

// Template generators (No sensitive PINs or tokens included)

export async function sendVisitorVerifiedEmail(recipientEmail, data) {
  const { eventId, visitorName, purpose, wing, flatNumber, gateName, entryAt } = data;
  const timeStr = entryAt ? new Date(entryAt).toLocaleTimeString() : 'Just now';

  const subject = `ATITHI: Visitor Arrival Notice (${visitorName})`;
  const text = `Hello,\n\nYour visitor ${visitorName} (${purpose}) was verified at ${gateName || 'Society Gate'} and granted entry to Flat ${wing}-${flatNumber} at ${timeStr}.\n\nThank you,\nATITHI Security Team`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0f172a; margin-top: 0;">Visitor Arrival Notice</h2>
      <p style="color: #475569;">Your visitor has been verified at the gate.</p>
      <div style="background-color: #f8fafc; padding: 15px; border-radius: 6px; margin: 15px 0;">
        <p style="margin: 5px 0;"><strong>Visitor:</strong> ${visitorName}</p>
        <p style="margin: 5px 0;"><strong>Purpose:</strong> ${purpose}</p>
        <p style="margin: 5px 0;"><strong>Destination:</strong> Wing ${wing} - Flat ${flatNumber}</p>
        <p style="margin: 5px 0;"><strong>Gate Checkpoint:</strong> ${gateName || 'Main Gate'}</p>
        <p style="margin: 5px 0;"><strong>Entry Time:</strong> ${timeStr}</p>
      </div>
      <p style="font-size: 12px; color: #94a3b8;">ATITHI – Digital Society Visitor Management System</p>
    </div>
  `;

  return sendEmail({ eventId, to: recipientEmail, subject, text, html });
}

export async function sendManualEntryRecordedEmail(recipientEmail, data) {
  const { eventId, visitorName, purpose, wing, flatNumber, gateName, guardName, entryAt, recordedAt, manualEntryReason } = data;
  const entryTimeStr = entryAt ? new Date(entryAt).toLocaleString() : 'Recently';
  const recordedTimeStr = recordedAt ? new Date(recordedAt).toLocaleString() : 'Just now';

  const subject = `ATITHI: Retrospective Manual Visitor Entry Logged (${visitorName})`;
  const text = `Hello,\n\nA retrospective manual entry was recorded by Security Guard ${guardName || 'on duty'} for visitor ${visitorName} (${purpose}) to Flat ${wing}-${flatNumber}.\n\nActual Entry Time: ${entryTimeStr}\nRecorded At: ${recordedTimeStr}\nCheckpoint Gate: ${gateName || 'Society Gate'}\nReason for Manual Entry: ${manualEntryReason}\n\nThank you,\nATITHI Security Team`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0f172a; margin-top: 0;">Retrospective Manual Entry Notice</h2>
      <p style="color: #475569;">A manual visitor entry record has been logged for your flat.</p>
      <div style="background-color: #f1f5f9; padding: 15px; border-radius: 6px; margin: 15px 0;">
        <p style="margin: 5px 0;"><strong>Visitor:</strong> ${visitorName}</p>
        <p style="margin: 5px 0;"><strong>Purpose:</strong> ${purpose}</p>
        <p style="margin: 5px 0;"><strong>Destination:</strong> Wing ${wing} - Flat ${flatNumber}</p>
        <p style="margin: 5px 0;"><strong>Gate Checkpoint:</strong> ${gateName || 'Main Gate'}</p>
        <p style="margin: 5px 0;"><strong>Actual Entry Time:</strong> ${entryTimeStr}</p>
        <p style="margin: 5px 0;"><strong>Recorded At:</strong> ${recordedTimeStr}</p>
        <p style="margin: 5px 0;"><strong>Recorded By Guard:</strong> ${guardName || 'Security Officer'}</p>
        <p style="margin: 5px 0;"><strong>Reason:</strong> ${manualEntryReason}</p>
      </div>
      <p style="font-size: 12px; color: #94a3b8;">ATITHI – Digital Society Visitor Management System</p>
    </div>
  `;

  return sendEmail({ eventId, to: recipientEmail, subject, text, html });
}

export async function sendWalkInRequestedEmail(recipientEmail, data) {
  const { eventId, visitorName, purpose, gateName, createdAt } = data;
  const timeStr = createdAt ? new Date(createdAt).toLocaleTimeString() : 'Just now';

  const subject = `ATITHI: Action Required – Walk-in Visitor at Gate (${visitorName})`;
  const text = `Hello,\n\nAn unannounced visitor, ${visitorName} (${purpose}), has arrived at ${gateName || 'the gate'} at ${timeStr}.\n\nPlease open your ATITHI dashboard to approve or decline entry.\n\nThank you,\nATITHI Security Team`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0f172a; margin-top: 0;">Walk-in Visitor Approval Request</h2>
      <p style="color: #475569;">An unannounced visitor is waiting at the checkpoint for your approval.</p>
      <div style="background-color: #fef3c7; padding: 15px; border-radius: 6px; margin: 15px 0;">
        <p style="margin: 5px 0;"><strong>Visitor Name:</strong> ${visitorName}</p>
        <p style="margin: 5px 0;"><strong>Purpose:</strong> ${purpose}</p>
        <p style="margin: 5px 0;"><strong>Checkpoint:</strong> ${gateName || 'Main Gate'}</p>
        <p style="margin: 5px 0;"><strong>Arrival Time:</strong> ${timeStr}</p>
      </div>
      <p style="color: #334155;">Please log in to your resident portal to approve or decline entry.</p>
      <p style="font-size: 12px; color: #94a3b8;">ATITHI – Digital Society Visitor Management System</p>
    </div>
  `;

  return sendEmail({ eventId, to: recipientEmail, subject, text, html });
}

export async function sendSosTriggeredEmail(recipientEmails, data) {
  const { eventId, residentName, wing, flatNumber, createdAt } = data;
  const timeStr = createdAt ? new Date(createdAt).toLocaleTimeString() : 'Just now';

  const subject = `URGENT: Emergency SOS Alert from Flat ${wing}-${flatNumber}`;
  const text = `EMERGENCY ALERT!\n\nResident ${residentName} in Flat ${wing}-${flatNumber} has triggered an Emergency SOS alert at ${timeStr}.\n\nImmediate security response required!`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; padding: 20px; border: 2px solid #ef4444; border-radius: 8px; background-color: #fef2f2;">
      <h2 style="color: #b91c1c; margin-top: 0;">🚨 EMERGENCY SOS ALERT</h2>
      <p style="color: #7f1d1d; font-weight: bold;">An emergency alert has been activated in the society.</p>
      <div style="background-color: #ffffff; padding: 15px; border-radius: 6px; border: 1px solid #fca5a5; margin: 15px 0;">
        <p style="margin: 5px 0;"><strong>Location:</strong> Wing ${wing} - Flat ${flatNumber}</p>
        <p style="margin: 5px 0;"><strong>Resident:</strong> ${residentName}</p>
        <p style="margin: 5px 0;"><strong>Alert Time:</strong> ${timeStr}</p>
        <p style="margin: 5px 0; color: #dc2626;"><strong>Status:</strong> OPEN (Immediate Assistance Required)</p>
      </div>
      <p style="font-size: 12px; color: #7f1d1d;">All security guards on duty have been notified via socket dispatch.</p>
    </div>
  `;

  const recipients = Array.isArray(recipientEmails) ? recipientEmails : [recipientEmails];
  return Promise.all(
    recipients.map((email) => sendEmail({ eventId, to: email, subject, text, html })),
  );
}

export async function sendSosStatusUpdateEmail(recipientEmail, data, statusType) {
  const { eventId, alertId, status, acknowledgedBy, resolvedBy, timestamp } = data;
  const isAck = statusType === 'ACKNOWLEDGED';
  const responder = isAck ? acknowledgedBy : resolvedBy;

  const subject = `ATITHI: SOS Alert ${status} (${isAck ? 'Responder En Route' : 'Resolved'})`;
  const text = `Hello,\n\nYour emergency SOS alert (Ref: ${alertId}) has been ${status.toLowerCase()} by ${responder}.\n\nThank you,\nATITHI Security Team`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: ${isAck ? '#d97706' : '#16a34a'}; margin-top: 0;">SOS Alert ${status}</h2>
      <p style="color: #334155;">Status update for your emergency alert.</p>
      <div style="background-color: #f8fafc; padding: 15px; border-radius: 6px; margin: 15px 0;">
        <p style="margin: 5px 0;"><strong>Status:</strong> ${status}</p>
        <p style="margin: 5px 0;"><strong>Security Officer:</strong> ${responder || 'On-Duty Security'}</p>
        <p style="margin: 5px 0;"><strong>Timestamp:</strong> ${timestamp ? new Date(timestamp).toLocaleTimeString() : 'Just now'}</p>
      </div>
      <p style="font-size: 12px; color: #94a3b8;">ATITHI – Digital Society Visitor Management System</p>
    </div>
  `;

  return sendEmail({ eventId, to: recipientEmail, subject, text, html });
}
