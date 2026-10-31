/**
 * Real-Time Socket Event Names and Payload Types
 */

export const SOCKET_EVENTS = {
  VISITOR_VERIFIED: 'visitor:verified',
  VISITOR_MANUAL_ENTRY_RECORDED: 'visitor:manual-entry-recorded',
  WALKIN_REQUESTED: 'walkin:requested',
  WALKIN_DECIDED: 'walkin:decided',
  SOS_TRIGGERED: 'sos:triggered',
  SOS_ACKNOWLEDGED: 'sos:acknowledged',
  SOS_RESOLVED: 'sos:resolved',
} as const;

export interface VisitorVerifiedPayload {
  eventId: string;
  type: 'visitor:verified';
  visitorName: string;
  purpose: string;
  wing: string;
  flatNumber: string;
  gateName: string;
  entryAt: string;
}

export interface VisitorManualEntryPayload {
  eventId: string;
  type: 'visitor:manual-entry-recorded';
  entryId?: string;
  visitorName: string;
  purpose: string;
  wing: string;
  flatNumber: string;
  gateName: string;
  entryAt: string;
  guardName: string;
  recordedAt: string;
  manualEntryReason: string;
}

export interface WalkInRequestedPayload {
  eventId: string;
  type: 'walkin:requested';
  requestId: string;
  visitorName: string;
  purpose: string;
  gateName: string;
  createdAt: string;
  expiresAt: string;
}

export interface WalkInDecidedPayload {
  eventId: string;
  type: 'walkin:decided';
  requestId: string;
  decision: 'APPROVED' | 'REJECTED';
  visitorName: string;
  residentName: string;
  decidedAt: string;
  rejectionReason?: string;
}

export interface SosTriggeredPayload {
  eventId: string;
  type: 'sos:triggered';
  alertId: string;
  residentName: string;
  wing: string;
  flatNumber: string;
  status: 'OPEN';
  createdAt: string;
}

export interface SosStatusPayload {
  eventId: string;
  type: 'sos:acknowledged' | 'sos:resolved';
  alertId: string;
  acknowledgedBy?: string;
  resolvedBy?: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  status: 'ACKNOWLEDGED' | 'RESOLVED';
}
