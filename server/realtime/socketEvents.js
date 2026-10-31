import { randomUUID } from 'crypto';
import { realtimeEmitter } from './eventEmitter.js';
import * as emailService from '../services/emailService.js';
import logger from '../utils/logger.js';

/**
 * Registers domain event listeners to broadcast Socket.IO events and dispatch emails.
 * @param {import('socket.io').Server} io
 */
export function registerSocketEvents(io) {
  // 1. Visitor PIN verified
  realtimeEmitter.on('visitor:verified', (data) => {
    const eventId = data.eventId || randomUUID();
    const payload = {
      eventId,
      type: 'visitor:verified',
      visitorName: data.visitorName,
      purpose: data.purpose,
      wing: data.wing,
      flatNumber: data.flatNumber,
      gateName: data.gateName,
      entryAt: data.entryAt || new Date().toISOString(),
    };

    const targets = [];
    if (data.flatId) targets.push(`flat:${data.flatId}`);
    if (data.residentId) targets.push(`user:${data.residentId}`);

    if (targets.length > 0) {
      io.to(targets).emit('visitor:verified', payload);
    }

    if (data.residentEmail) {
      emailService.sendVisitorVerifiedEmail(data.residentEmail, payload).catch((err) => {
        logger.error(`[realtime] Email dispatch error: ${err.message}`);
      });
    }
  });

  // 2. Walk-in requested
  realtimeEmitter.on('walkin:requested', (data) => {
    const eventId = data.eventId || randomUUID();
    const payload = {
      eventId,
      type: 'walkin:requested',
      requestId: data.requestId,
      visitorName: data.visitorName,
      purpose: data.purpose,
      gateName: data.gateName,
      createdAt: data.createdAt || new Date().toISOString(),
      expiresAt: data.expiresAt,
    };

    const targets = [];
    if (data.flatId) targets.push(`flat:${data.flatId}`);
    if (data.residentId) targets.push(`user:${data.residentId}`);

    if (targets.length > 0) {
      io.to(targets).emit('walkin:requested', payload);
    }

    if (data.residentEmail) {
      emailService.sendWalkInRequestedEmail(data.residentEmail, payload).catch((err) => {
        logger.error(`[realtime] Email dispatch error: ${err.message}`);
      });
    }
  });

  // 3. Walk-in decided (approved or rejected)
  realtimeEmitter.on('walkin:decided', (data) => {
    const eventId = data.eventId || randomUUID();
    const payload = {
      eventId,
      type: 'walkin:decided',
      requestId: data.requestId,
      decision: data.decision,
      visitorName: data.visitorName,
      residentName: data.residentName,
      decidedAt: data.decidedAt || new Date().toISOString(),
      rejectionReason: data.rejectionReason || '',
    };

    // Deliver strictly to the specific gate room so guards at unrelated gates do not receive it
    const targets = data.gateId ? [`gate:${data.gateId}`] : ['role:guard'];

    io.to(targets).emit('walkin:decided', payload);
  });

  // 4. SOS triggered
  realtimeEmitter.on('sos:triggered', (data) => {
    const eventId = data.eventId || randomUUID();
    const payload = {
      eventId,
      type: 'sos:triggered',
      alertId: data.alertId,
      residentName: data.residentName,
      wing: data.wing,
      flatNumber: data.flatNumber,
      status: 'OPEN',
      createdAt: data.createdAt || new Date().toISOString(),
    };

    // Alert all on-duty security guards and society admins
    io.to(['role:guard', 'role:admin']).emit('sos:triggered', payload);

    if (data.alertEmails && data.alertEmails.length > 0) {
      emailService.sendSosTriggeredEmail(data.alertEmails, payload).catch((err) => {
        logger.error(`[realtime] SOS email error: ${err.message}`);
      });
    }
  });

  // 5. SOS acknowledged
  realtimeEmitter.on('sos:acknowledged', (data) => {
    const eventId = data.eventId || randomUUID();
    const payload = {
      eventId,
      type: 'sos:acknowledged',
      alertId: data.alertId,
      acknowledgedBy: data.acknowledgedBy,
      acknowledgedAt: data.acknowledgedAt || new Date().toISOString(),
      status: 'ACKNOWLEDGED',
    };

    const targets = ['role:guard', 'role:admin'];
    if (data.residentId) targets.push(`user:${data.residentId}`);

    io.to(targets).emit('sos:acknowledged', payload);

    if (data.residentEmail) {
      emailService.sendSosStatusUpdateEmail(data.residentEmail, payload, 'ACKNOWLEDGED').catch((err) => {
        logger.error(`[realtime] SOS ack email error: ${err.message}`);
      });
    }
  });

  // 6. SOS resolved
  realtimeEmitter.on('sos:resolved', (data) => {
    const eventId = data.eventId || randomUUID();
    const payload = {
      eventId,
      type: 'sos:resolved',
      alertId: data.alertId,
      resolvedBy: data.resolvedBy,
      resolvedAt: data.resolvedAt || new Date().toISOString(),
      status: 'RESOLVED',
    };

    const targets = ['role:guard', 'role:admin'];
    if (data.residentId) targets.push(`user:${data.residentId}`);

    io.to(targets).emit('sos:resolved', payload);

    if (data.residentEmail) {
      emailService.sendSosStatusUpdateEmail(data.residentEmail, payload, 'RESOLVED').catch((err) => {
        logger.error(`[realtime] SOS resolved email error: ${err.message}`);
      });
    }
  });

  // 7. Manual retrospective entry recorded
  realtimeEmitter.on('visitor:manual-entry-recorded', (data) => {
    const eventId = data.eventId || randomUUID();
    const payload = {
      eventId,
      type: 'visitor:manual-entry-recorded',
      entryId: data.entryId,
      visitorName: data.visitorName,
      purpose: data.purpose,
      wing: data.wing,
      flatNumber: data.flatNumber,
      gateName: data.gateName,
      entryAt: data.entryAt,
      guardName: data.guardName,
      recordedAt: data.recordedAt || new Date().toISOString(),
      manualEntryReason: data.manualEntryReason,
    };

    const targets = ['role:admin'];
    if (data.flatId) targets.push(`flat:${data.flatId}`);
    if (data.residentId) targets.push(`user:${data.residentId}`);

    io.to(targets).emit('visitor:manual-entry-recorded', payload);

    if (data.residentEmail) {
      emailService.sendManualEntryRecordedEmail(data.residentEmail, payload).catch((err) => {
        logger.error(`[realtime] Email dispatch error: ${err.message}`);
      });
    }
  });
}
