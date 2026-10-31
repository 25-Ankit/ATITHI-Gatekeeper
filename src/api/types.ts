/**
 * ATITHI API Data Types
 */

export type Role = 'ADMIN' | 'RESIDENT' | 'GUARD';

export interface ApiUser {
  id: string;
  fullName: string;
  username: string;
  email?: string | null;
  phone?: string;
  role: Role;
  flatId?: {
    id: string;
    wing: string;
    flatNumber: string;
  } | string | null;
  assignedGateIds?: {
    id: string;
    name: string;
    code: string;
    location?: string;
  }[] | string[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiFlat {
  id: string;
  wing: string;
  flatNumber: string;
  residentIds?: ApiUser[] | string[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiGate {
  id: string;
  name: string;
  code: string;
  location?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type PassStatus = 'ACTIVE' | 'USED' | 'EXPIRED' | 'REVOKED';

export interface ApiVisitorPass {
  id: string;
  residentId: string | ApiUser;
  visitorName: string;
  visitorPhone?: string;
  purpose: string;
  status: PassStatus;
  validFrom: string;
  expiresAt: string;
  usedAt?: string | null;
  verifiedBy?: string | ApiUser | null;
  gateId?: string | ApiGate | null;
  pin?: string; // Only returned once on creation
  createdAt: string;
  updatedAt: string;
}

export type RecurringPassStatus = 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';

export interface ApiRecurringPass {
  id: string;
  residentId: string | ApiUser;
  staffName: string;
  staffType: string;
  phone?: string;
  validFrom: string;
  validUntil?: string | null;
  status: RecurringPassStatus;
  createdAt: string;
  updatedAt: string;
}

export type VisitorType = 'EXPECTED' | 'WALK_IN' | 'RECURRING' | 'MANUAL';
export type EntryDecision = 'APPROVED' | 'REJECTED' | 'PENDING';
export type EntryMethod = 'PRE_APPROVED' | 'WALK_IN_APPROVAL' | 'STAFF_RECURRING' | 'MANUAL_RETROSPECTIVE';

export interface ApiEntryLog {
  id: string;
  visitorName: string;
  visitorPhone?: string;
  purpose?: string;
  residentId?: ApiUser | string | null;
  passId?: ApiVisitorPass | string | null;
  guardId: ApiUser | string;
  gateId?: ApiGate | string | null;
  visitorType: VisitorType;
  entryMethod?: EntryMethod | null;
  decision: EntryDecision;
  entryAt: string | null;
  recordedAt?: string;
  exitAt: string | null;
  rejectionReason?: string;
  manualEntryReason?: string;
  createdAt: string;
  updatedAt: string;
}

export type SosStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';

export interface ApiSosAlert {
  id: string;
  residentId: ApiUser;
  status: SosStatus;
  acknowledgedBy?: ApiUser | string | null;
  acknowledgedAt?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiAnalytics {
  totalToday: number;
  totalWeek: number;
  peakHour: string;
  topCategory: string;
  hourlyDistribution: { hour: string; entries: number }[];
  categoryDistribution: { name: string; value: number; color: string }[];
}

export interface VerifyPassResponse {
  verified: boolean;
  pass: ApiVisitorPass;
  entry: ApiEntryLog;
  resident?: {
    fullName: string;
    phone?: string;
    flat?: string | null;
  } | null;
}
