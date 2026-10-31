import VisitorPass from '../models/VisitorPass.js';
import EntryLog from '../models/EntryLog.js';
import Gate from '../models/Gate.js';
import User from '../models/User.js';
import { generateSecurePin, hashPin } from '../utils/pin.js';
import { ApiError } from '../utils/ApiError.js';
import { realtimeEmitter } from '../realtime/eventEmitter.js';
import { randomUUID } from 'crypto';

export async function createVisitorPass(residentId, {
  visitorName,
  visitorPhone,
  purpose = 'Guest',
  validFrom = new Date(),
  expiresAt,
}) {
  const from = validFrom instanceof Date ? validFrom : new Date(validFrom);
  const expiry = expiresAt instanceof Date
    ? expiresAt
    : (expiresAt ? new Date(expiresAt) : new Date(from.getTime() + 24 * 60 * 60 * 1000));

  if (expiry <= from) {
    throw new ApiError(400, 'expiresAt must be after validFrom');
  }

  // Generate cryptographically secure 6-digit PIN and compute HMAC digest
  const pin = generateSecurePin();
  const pinDigest = hashPin(pin);

  const pass = await VisitorPass.create({
    residentId,
    visitorName: visitorName.trim(),
    visitorPhone: visitorPhone?.trim() ?? '',
    purpose: purpose?.trim() ?? 'Guest',
    pinDigest,
    status: 'ACTIVE',
    validFrom: from,
    expiresAt: expiry,
  });

  const passJson = pass.toJSON();
  // Return the plaintext PIN only once at creation time
  return {
    ...passJson,
    pin,
  };
}

export async function listResidentPasses(residentId, filter = {}) {
  const query = { residentId };

  if (filter.status) {
    query.status = filter.status;
  }

  return VisitorPass.find(query)
    .populate('verifiedBy', 'fullName username')
    .populate('gateId', 'name code')
    .sort({ createdAt: -1 });
}

export async function getResidentPassById(residentId, passId) {
  const pass = await VisitorPass.findOne({ _id: passId, residentId })
    .populate('verifiedBy', 'fullName username')
    .populate('gateId', 'name code');

  if (!pass) {
    throw new ApiError(404, 'Visitor pass not found');
  }
  return pass;
}

export async function revokeVisitorPass(residentId, passId) {
  const pass = await VisitorPass.findOne({ _id: passId, residentId });
  if (!pass) {
    throw new ApiError(404, 'Visitor pass not found');
  }

  if (pass.status === 'USED') {
    throw new ApiError(400, 'Cannot revoke a pass that has already been used');
  }
  if (pass.status === 'EXPIRED') {
    throw new ApiError(400, 'Cannot revoke an expired pass');
  }
  if (pass.status === 'REVOKED') {
    throw new ApiError(400, 'Pass is already revoked');
  }

  pass.status = 'REVOKED';
  await pass.save();
  return pass;
}

export async function verifyAndConsumePass(guard, { pin, gateId }) {
  // Validate guard gate assignment
  const isAssigned = guard.assignedGateIds.some(
    (gId) => String(gId._id ?? gId) === String(gateId),
  );
  if (!isAssigned) {
    throw new ApiError(403, 'Guard is not assigned to this gate');
  }

  // Validate gate exists and is active
  const gate = await Gate.findById(gateId);
  if (!gate || !gate.isActive) {
    throw new ApiError(400, 'Specified gate is invalid or inactive');
  }

  const pinDigest = hashPin(pin);
  const now = new Date();

  // Find pass matching pinDigest
  const pass = await VisitorPass.findOne({ pinDigest });
  if (!pass) {
    throw new ApiError(404, 'Invalid PIN');
  }

  // Detailed lifecycle rejections
  if (pass.status === 'USED') {
    throw new ApiError(400, 'Pass has already been used');
  }
  if (pass.status === 'REVOKED') {
    throw new ApiError(400, 'Pass has been revoked by the resident');
  }
  if (pass.status === 'EXPIRED' || now > pass.expiresAt) {
    // If not marked EXPIRED in DB yet, mark it
    if (pass.status === 'ACTIVE') {
      pass.status = 'EXPIRED';
      await pass.save();
    }
    throw new ApiError(400, 'Pass has expired');
  }
  if (now < pass.validFrom) {
    throw new ApiError(400, 'Pass is not yet valid (future validity date)');
  }
  if (pass.status !== 'ACTIVE') {
    throw new ApiError(400, 'Pass is not active');
  }

  // Atomic consumption to prevent race conditions & double-use
  const consumedPass = await VisitorPass.findOneAndUpdate(
    { _id: pass._id, status: 'ACTIVE' },
    {
      status: 'USED',
      usedAt: now,
      verifiedBy: guard._id,
      gateId,
    },
    { returnDocument: 'after' },
  );

  if (!consumedPass) {
    throw new ApiError(409, 'Pass was already verified or is being processed concurrently');
  }

  // Record check-in in EntryLog
  const entryLog = await EntryLog.create({
    visitorName: consumedPass.visitorName,
    residentId: consumedPass.residentId,
    passId: consumedPass._id,
    guardId: guard._id,
    gateId,
    visitorType: 'EXPECTED',
    entryMethod: 'PRE_APPROVED',
    decision: 'APPROVED',
    entryAt: now,
    recordedAt: now,
  });

  // Fetch resident and flat details for safe display on guard tablet
  const resident = await User.findById(consumedPass.residentId).populate('flatId', 'wing flatNumber');

  // Emit domain event for real-time socket delivery & email notice
  realtimeEmitter.emit('visitor:verified', {
    eventId: randomUUID(),
    visitorName: consumedPass.visitorName,
    purpose: consumedPass.purpose,
    wing: resident?.flatId?.wing || '',
    flatNumber: resident?.flatId?.flatNumber || '',
    gateName: gate.name,
    entryAt: now.toISOString(),
    flatId: resident?.flatId?._id?.toString() || resident?.flatId?.toString(),
    residentId: consumedPass.residentId.toString(),
    residentEmail: resident?.email,
  });

  return {
    verified: true,
    pass: consumedPass,
    entry: entryLog,
    resident: resident
      ? {
          fullName: resident.fullName,
          phone: resident.phone,
          flat: resident.flatId ? `${resident.flatId.wing}-${resident.flatId.flatNumber}` : null,
        }
      : null,
  };
}
