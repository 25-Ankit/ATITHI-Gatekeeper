import RecurringPass from '../models/RecurringPass.js';
import EntryLog from '../models/EntryLog.js';
import Gate from '../models/Gate.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export async function createRecurringPass(residentId, {
  staffName,
  staffType,
  phone = '',
  validUntil = null,
}) {
  const pass = await RecurringPass.create({
    residentId,
    staffName: staffName.trim(),
    staffType: staffType.trim(),
    phone: phone?.trim() ?? '',
    validFrom: new Date(),
    validUntil: validUntil ? new Date(validUntil) : null,
    status: 'ACTIVE',
  });

  return pass;
}

export async function listResidentRecurringPasses(residentId, filter = {}) {
  const query = { residentId };
  if (filter.status) {
    query.status = filter.status;
  }
  return RecurringPass.find(query).sort({ createdAt: -1 });
}

export async function getResidentRecurringPass(residentId, passId) {
  const pass = await RecurringPass.findOne({ _id: passId, residentId });
  if (!pass) {
    throw new ApiError(404, 'Recurring pass not found');
  }
  return pass;
}

export async function updateRecurringPass(residentId, passId, updates) {
  const pass = await getResidentRecurringPass(residentId, passId);

  if (updates.staffName !== undefined) pass.staffName = updates.staffName.trim();
  if (updates.staffType !== undefined) pass.staffType = updates.staffType.trim();
  if (updates.phone !== undefined) pass.phone = updates.phone.trim();
  if (updates.validUntil !== undefined) {
    pass.validUntil = updates.validUntil ? new Date(updates.validUntil) : null;
  }

  await pass.save();
  return pass;
}

export async function setRecurringPassStatus(residentId, passId, status) {
  const pass = await getResidentRecurringPass(residentId, passId);
  pass.status = status;
  await pass.save();
  return pass;
}

export async function listGuardRecurringPasses(filter = {}) {
  const query = {};

  if (filter.status) {
    query.status = filter.status;
  } else {
    // Default to active passes for daily verification
    query.status = 'ACTIVE';
  }

  if (filter.search) {
    const regex = new RegExp(filter.search.trim(), 'i');
    query.$or = [{ staffName: regex }, { phone: regex }, { staffType: regex }];
  }

  return RecurringPass.find(query)
    .populate({
      path: 'residentId',
      select: 'fullName phone flatId isActive',
      populate: { path: 'flatId', select: 'wing flatNumber' },
    })
    .sort({ staffName: 1 })
    .limit(100);
}

export async function verifyRecurringPassEntry(guard, passId, gateId) {
  // Validate guard gate assignment
  const assignedIds = (guard.assignedGateIds || []).map((g) => String(g._id ?? g));
  if (!assignedIds.includes(String(gateId))) {
    throw new ApiError(403, 'Guard is not assigned to this gate');
  }

  const gate = await Gate.findById(gateId);
  if (!gate || !gate.isActive) {
    throw new ApiError(400, 'Specified gate is invalid or inactive');
  }

  const pass = await RecurringPass.findById(passId).populate({
    path: 'residentId',
    select: 'fullName phone flatId isActive',
    populate: { path: 'flatId', select: 'wing flatNumber isActive' },
  });

  if (!pass) {
    throw new ApiError(404, 'Recurring pass not found');
  }

  if (pass.status !== 'ACTIVE') {
    throw new ApiError(400, `Recurring pass is ${pass.status.toLowerCase()}`);
  }

  // Check validity dates
  const now = new Date();
  if (pass.validUntil && now > pass.validUntil) {
    pass.status = 'EXPIRED';
    await pass.save();
    throw new ApiError(400, 'Recurring pass has expired');
  }

  if (pass.validFrom && now < pass.validFrom) {
    throw new ApiError(400, 'Recurring pass is not yet valid');
  }

  // Validate resident and flat are active
  if (!pass.residentId || !pass.residentId.isActive) {
    throw new ApiError(400, 'The resident associated with this pass is inactive');
  }

  // Create entry log record
  const entryLog = await EntryLog.create({
    visitorName: pass.staffName,
    visitorPhone: pass.phone,
    purpose: `Daily Staff: ${pass.staffType}`,
    residentId: pass.residentId._id,
    guardId: guard._id,
    gateId,
    visitorType: 'RECURRING',
    entryMethod: 'STAFF_RECURRING',
    decision: 'APPROVED',
    entryAt: now,
    recordedAt: now,
  });

  return {
    verified: true,
    pass,
    entry: entryLog,
    resident: {
      fullName: pass.residentId.fullName,
      phone: pass.residentId.phone,
      flat: pass.residentId.flatId
        ? `${pass.residentId.flatId.wing}-${pass.residentId.flatId.flatNumber}`
        : null,
    },
  };
}
