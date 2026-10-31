import EntryLog from '../models/EntryLog.js';
import Gate from '../models/Gate.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { realtimeEmitter } from '../realtime/eventEmitter.js';
import { randomUUID } from 'crypto';

const WALK_IN_TTL_MS = 15 * 60 * 1000; // 15 minutes pending timeout

export async function createWalkInRequest(guard, {
  visitorName,
  visitorPhone,
  residentId,
  gateId,
  purpose = 'Walk-in visitor',
}) {
  // Guard must be assigned to requested gate
  const assignedIds = (guard.assignedGateIds || []).map((g) => String(g._id ?? g));
  if (!assignedIds.includes(String(gateId))) {
    throw new ApiError(403, 'Guard is not assigned to this gate');
  }

  const gate = await Gate.findById(gateId);
  if (!gate || !gate.isActive) {
    throw new ApiError(400, 'Specified gate is invalid or inactive');
  }

  const resident = await User.findById(residentId).populate('flatId', 'wing flatNumber');
  if (!resident || resident.role !== 'RESIDENT' || !resident.isActive) {
    throw new ApiError(400, 'Specified resident is invalid, inactive, or not a resident');
  }

  const walkIn = await EntryLog.create({
    visitorName: visitorName.trim(),
    visitorPhone: visitorPhone?.trim() ?? '',
    purpose: purpose?.trim() ?? 'Walk-in visitor',
    residentId,
    guardId: guard._id,
    gateId,
    visitorType: 'WALK_IN',
    decision: 'PENDING',
    entryAt: null,
  });

  // Emit walkin:requested domain event for real-time notification & email
  realtimeEmitter.emit('walkin:requested', {
    eventId: randomUUID(),
    requestId: walkIn._id.toString(),
    visitorName: walkIn.visitorName,
    purpose: walkIn.purpose,
    gateName: gate.name,
    createdAt: walkIn.createdAt.toISOString(),
    expiresAt: new Date(walkIn.createdAt.getTime() + WALK_IN_TTL_MS).toISOString(),
    flatId: resident.flatId?._id?.toString() || resident.flatId?.toString(),
    residentId: resident._id.toString(),
    residentEmail: resident.email,
  });

  return walkIn;
}

export async function listResidentWalkIns(residentId) {
  const cutoff = new Date(Date.now() - WALK_IN_TTL_MS);

  // Auto-expire old pending requests
  await EntryLog.updateMany(
    {
      residentId,
      visitorType: 'WALK_IN',
      decision: 'PENDING',
      createdAt: { $lt: cutoff },
    },
    {
      decision: 'REJECTED',
      rejectionReason: 'Request expired waiting for resident approval',
    },
  );

  return EntryLog.find({
    residentId,
    visitorType: 'WALK_IN',
  })
    .populate('gateId', 'name code')
    .populate('guardId', 'fullName username')
    .sort({ createdAt: -1 })
    .limit(50);
}

export async function approveWalkIn(residentId, requestId) {
  const walkIn = await EntryLog.findOne({
    _id: requestId,
    residentId,
    visitorType: 'WALK_IN',
  });

  if (!walkIn) {
    throw new ApiError(404, 'Walk-in request not found');
  }

  if (walkIn.decision !== 'PENDING') {
    throw new ApiError(400, `Walk-in request has already been ${walkIn.decision.toLowerCase()}`);
  }

  // Check TTL
  const age = Date.now() - new Date(walkIn.createdAt).getTime();
  if (age > WALK_IN_TTL_MS) {
    walkIn.decision = 'REJECTED';
    walkIn.rejectionReason = 'Request expired waiting for resident approval';
    await walkIn.save();
    throw new ApiError(400, 'Walk-in request has expired');
  }

  walkIn.decision = 'APPROVED';
  walkIn.entryMethod = 'WALK_IN_APPROVAL';
  walkIn.entryAt = new Date();
  walkIn.recordedAt = new Date();
  await walkIn.save();

  const resident = await User.findById(residentId);
  realtimeEmitter.emit('walkin:decided', {
    eventId: randomUUID(),
    requestId: walkIn._id.toString(),
    decision: 'APPROVED',
    visitorName: walkIn.visitorName,
    residentName: resident?.fullName || 'Resident',
    decidedAt: new Date().toISOString(),
    gateId: walkIn.gateId?.toString(),
  });

  return walkIn;
}

export async function rejectWalkIn(residentId, requestId, reason = '') {
  const walkIn = await EntryLog.findOne({
    _id: requestId,
    residentId,
    visitorType: 'WALK_IN',
  });

  if (!walkIn) {
    throw new ApiError(404, 'Walk-in request not found');
  }

  if (walkIn.decision !== 'PENDING') {
    throw new ApiError(400, `Walk-in request has already been ${walkIn.decision.toLowerCase()}`);
  }

  walkIn.decision = 'REJECTED';
  walkIn.rejectionReason = reason?.trim() || 'Rejected by resident';
  await walkIn.save();

  const resident = await User.findById(residentId);
  realtimeEmitter.emit('walkin:decided', {
    eventId: randomUUID(),
    requestId: walkIn._id.toString(),
    decision: 'REJECTED',
    visitorName: walkIn.visitorName,
    residentName: resident?.fullName || 'Resident',
    decidedAt: new Date().toISOString(),
    rejectionReason: walkIn.rejectionReason,
    gateId: walkIn.gateId?.toString(),
  });

  return walkIn;
}

export async function listGuardWalkIns(guard, filter = {}) {
  const assignedIds = (guard.assignedGateIds || []).map((g) => String(g._id ?? g));
  const query = {
    visitorType: 'WALK_IN',
  };

  if (filter.gateId) {
    if (!assignedIds.includes(String(filter.gateId))) {
      throw new ApiError(403, 'Guard is not assigned to the requested gate');
    }
    query.gateId = filter.gateId;
  } else {
    query.gateId = { $in: assignedIds };
  }

  if (filter.decision) {
    query.decision = filter.decision;
  }

  return EntryLog.find(query)
    .populate('residentId', 'fullName phone flatId')
    .populate('gateId', 'name code')
    .sort({ createdAt: -1 })
    .limit(50);
}
