import { randomUUID } from 'crypto';
import EntryLog from '../models/EntryLog.js';
import Gate from '../models/Gate.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { realtimeEmitter } from '../realtime/eventEmitter.js';

export async function listGuardEntries(guard, filter = {}) {
  const query = {};

  // Restrict to guard's assigned gates
  const assignedIds = (guard.assignedGateIds || []).map((g) => String(g._id ?? g));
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
  if (filter.visitorType) {
    query.visitorType = filter.visitorType;
  }
  if (filter.entryMethod) {
    query.entryMethod = filter.entryMethod;
  }

  if (filter.date) {
    const start = new Date(filter.date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(filter.date);
    end.setHours(23, 59, 59, 999);
    query.entryAt = { $gte: start, $lte: end };
  }

  const limit = Math.min(filter.limit || 50, 100);
  const skip = filter.skip || 0;

  return EntryLog.find(query)
    .populate({
      path: 'residentId',
      select: 'fullName phone flatId',
      populate: { path: 'flatId', select: 'wing flatNumber' },
    })
    .populate('gateId', 'name code')
    .populate('guardId', 'fullName username')
    .populate('passId', 'visitorName purpose validFrom expiresAt')
    .sort({ entryAt: -1 })
    .skip(skip)
    .limit(limit);
}

export async function checkOutVisitor(guard, entryLogId) {
  const entry = await EntryLog.findById(entryLogId);
  if (!entry) {
    throw new ApiError(404, 'Entry record not found');
  }

  // Guard must be assigned to the gate where check-in occurred or where check-out happens
  const assignedIds = (guard.assignedGateIds || []).map((g) => String(g._id ?? g));
  if (entry.gateId && !assignedIds.includes(String(entry.gateId))) {
    throw new ApiError(403, 'Guard is not assigned to the gate of this entry record');
  }

  if (entry.decision !== 'APPROVED') {
    throw new ApiError(400, 'Cannot check out a visitor whose entry was not approved');
  }

  if (entry.exitAt !== null) {
    throw new ApiError(400, 'Visitor has already checked out');
  }

  entry.exitAt = new Date();
  await entry.save();

  return entry;
}

export async function createManualEntry(guard, payload) {
  // 1. Validate assigned gate using guard's DB records
  const assignedIds = (guard.assignedGateIds || []).map((g) => String(g._id ?? g));
  if (!assignedIds.includes(String(payload.gateId))) {
    throw new ApiError(403, 'Guard is not assigned to the requested gate');
  }

  const gate = await Gate.findById(payload.gateId);
  if (!gate || !gate.isActive) {
    throw new ApiError(400, 'Specified gate is invalid or inactive');
  }

  // 2. Validate resident destination and flat relationship
  const resident = await User.findById(payload.residentId).populate('flatId');
  if (!resident || resident.role !== 'RESIDENT' || !resident.isActive) {
    throw new ApiError(400, 'Specified resident is invalid, inactive, or not a resident');
  }

  if (!resident.flatId || !resident.flatId.isActive) {
    throw new ApiError(400, 'Resident has no valid active flat assigned');
  }

  if (payload.flatId) {
    const residentFlatId = resident.flatId._id ? resident.flatId._id.toString() : resident.flatId.toString();
    if (residentFlatId !== String(payload.flatId)) {
      throw new ApiError(400, 'Provided flat does not match resident flat');
    }
  }

  // 3. Validate actual entry timestamp
  const now = new Date();
  const entryDate = new Date(payload.entryAt);
  if (isNaN(entryDate.getTime())) {
    throw new ApiError(400, 'Invalid entry timestamp');
  }

  if (entryDate.getTime() > now.getTime()) {
    throw new ApiError(400, 'Entry timestamp cannot be in the future');
  }

  const MAX_RETROSPECTIVE_HOURS = 24;
  const MAX_RETROSPECTIVE_MS = MAX_RETROSPECTIVE_HOURS * 60 * 60 * 1000;
  if (now.getTime() - entryDate.getTime() > MAX_RETROSPECTIVE_MS) {
    throw new ApiError(400, `Entry timestamp cannot be older than ${MAX_RETROSPECTIVE_HOURS} hours`);
  }

  // 4. Require manual-entry reason & format reason
  if (!payload.manualEntryReason || !payload.manualEntryReason.trim()) {
    throw new ApiError(400, 'Reason for manual entry is required');
  }

  let fullReason = payload.manualEntryReason.trim();
  if (payload.additionalExplanation && payload.additionalExplanation.trim()) {
    fullReason = `${fullReason}: ${payload.additionalExplanation.trim()}`;
  }

  // 5. Prevent duplicate submissions
  const duplicateWindowMs = 60 * 1000;
  const duplicate = await EntryLog.findOne({
    guardId: guard._id,
    residentId: resident._id,
    gateId: gate._id,
    visitorName: { $regex: new RegExp(`^${payload.visitorName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    entryMethod: 'MANUAL_RETROSPECTIVE',
    entryAt: {
      $gte: new Date(entryDate.getTime() - duplicateWindowMs),
      $lte: new Date(entryDate.getTime() + duplicateWindowMs),
    },
  });

  if (duplicate) {
    throw new ApiError(409, 'A manual entry for this visitor and entry time was already recorded');
  }

  // 6. Create permanent EntryLog record (never trust guardId from payload, passId is null, exitAt is null)
  const entryLog = await EntryLog.create({
    visitorName: payload.visitorName.trim(),
    visitorPhone: payload.visitorPhone?.trim() || '',
    purpose: payload.purpose?.trim() || 'Visitor',
    residentId: resident._id,
    passId: null,
    guardId: guard._id,
    gateId: gate._id,
    visitorType: 'WALK_IN',
    entryMethod: 'MANUAL_RETROSPECTIVE',
    decision: 'APPROVED',
    entryAt: entryDate,
    recordedAt: now,
    exitAt: null,
    manualEntryReason: fullReason,
  });

  // 7. Populate safe response
  await entryLog.populate([
    {
      path: 'residentId',
      select: 'fullName phone flatId',
      populate: { path: 'flatId', select: 'wing flatNumber' },
    },
    { path: 'gateId', select: 'name code location' },
    { path: 'guardId', select: 'fullName username' },
  ]);

  // 8. Emit notification event only after successful database persistence
  realtimeEmitter.emit('visitor:manual-entry-recorded', {
    eventId: randomUUID(),
    entryId: entryLog._id.toString(),
    visitorName: entryLog.visitorName,
    purpose: entryLog.purpose,
    wing: resident.flatId?.wing || '',
    flatNumber: resident.flatId?.flatNumber || '',
    gateName: gate.name,
    entryAt: entryDate.toISOString(),
    guardName: guard.fullName || guard.username,
    recordedAt: now.toISOString(),
    manualEntryReason: fullReason,
    flatId: resident.flatId?._id ? resident.flatId._id.toString() : resident.flatId?.toString(),
    residentId: resident._id.toString(),
    residentEmail: resident.email,
  });

  return entryLog;
}

export async function listAdminEntries(filter = {}) {
  const query = {};

  if (filter.gateId) query.gateId = filter.gateId;
  if (filter.residentId) query.residentId = filter.residentId;
  if (filter.decision) query.decision = filter.decision;
  if (filter.visitorType) query.visitorType = filter.visitorType;
  if (filter.entryMethod) query.entryMethod = filter.entryMethod;

  if (filter.startDate || filter.endDate) {
    query.entryAt = {};
    if (filter.startDate) query.entryAt.$gte = new Date(filter.startDate);
    if (filter.endDate) query.entryAt.$lte = new Date(filter.endDate);
  }

  const limit = Math.min(filter.limit || 50, 200);
  const skip = filter.skip || 0;

  return EntryLog.find(query)
    .populate({
      path: 'residentId',
      select: 'fullName phone flatId',
      populate: { path: 'flatId', select: 'wing flatNumber' },
    })
    .populate('gateId', 'name code location')
    .populate('guardId', 'fullName username')
    .populate('passId', 'visitorName purpose')
    .sort({ entryAt: -1 })
    .skip(skip)
    .limit(limit);
}

export async function listResidentEntries(residentId, filter = {}) {
  const query = {
    residentId,
    decision: 'APPROVED',
  };

  if (filter.startDate || filter.endDate) {
    query.entryAt = {};
    if (filter.startDate) query.entryAt.$gte = new Date(filter.startDate);
    if (filter.endDate) query.entryAt.$lte = new Date(filter.endDate);
  }

  const limit = Math.min(filter.limit || 50, 100);
  const skip = filter.skip || 0;

  return EntryLog.find(query)
    .populate({
      path: 'residentId',
      select: 'fullName phone flatId',
      populate: { path: 'flatId', select: 'wing flatNumber' },
    })
    .populate('gateId', 'name code')
    .populate('guardId', 'fullName username')
    .populate('passId', 'visitorName purpose')
    .sort({ entryAt: -1 })
    .skip(skip)
    .limit(limit);
}

export async function getAdminAnalytics() {
  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  const weekStart = new Date(now);
  weekStart.setDate(weekStart.getDate() - 7);
  weekStart.setHours(0, 0, 0, 0);

  const [totalToday, totalWeek] = await Promise.all([
    EntryLog.countDocuments({
      decision: 'APPROVED',
      entryAt: { $gte: todayStart },
    }),
    EntryLog.countDocuments({
      decision: 'APPROVED',
      entryAt: { $gte: weekStart },
    }),
  ]);

  const hourlyAgg = await EntryLog.aggregate([
    { $match: { decision: 'APPROVED', entryAt: { $ne: null } } },
    {
      $group: {
        _id: { $hour: '$entryAt' },
        count: { $sum: 1 },
      },
    },
  ]);

  const hourlyMap = new Map();
  for (const item of hourlyAgg) {
    hourlyMap.set(item._id, item.count);
  }

  let maxHourCount = 0;
  let peakHourNum = -1;

  const hourlyDistribution = Array.from({ length: 24 }, (_, h) => {
    const count = hourlyMap.get(h) || 0;
    if (count > maxHourCount) {
      maxHourCount = count;
      peakHourNum = h;
    }
    return { hour: `${h}:00`, entries: count };
  });

  const peakHour = maxHourCount > 0 ? `${peakHourNum}:00 - ${peakHourNum + 1}:00` : '—';

  const categoryAgg = await EntryLog.aggregate([
    { $match: { decision: 'APPROVED' } },
    {
      $group: {
        _id: { $ifNull: ['$purpose', 'Guest'] },
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
  ]);

  const categoryColors = {
    'Food Delivery': '#f97316',
    Courier: '#3b82f6',
    Guest: '#10b981',
    'Plumber/Maintenance': '#a855f7',
    Other: '#64748b',
    Maid: '#06b6d4',
    Milkman: '#eab308',
    Driver: '#ec4899',
    Cook: '#14b8a6',
    Newspaper: '#6366f1',
  };

  const categoryDistribution = categoryAgg.map((item) => ({
    name: item._id,
    value: item.count,
    color: categoryColors[item._id] || '#64748b',
  }));

  const topCategory = categoryDistribution.length > 0 ? categoryDistribution[0].name : '—';

  return {
    totalToday,
    totalWeek,
    peakHour,
    topCategory,
    hourlyDistribution,
    categoryDistribution,
  };
}

export async function exportAdminEntriesCsv(filter = {}) {
  const entries = await listAdminEntries({ ...filter, limit: 1000 });

  const headers = ['Entry ID', 'Visitor Name', 'Purpose', 'Visitor Type', 'Gate', 'Resident', 'Entry Time', 'Exit Time', 'Status'];
  const rows = entries.map((e) => [
    e._id.toString(),
    `"${(e.visitorName || '').replace(/"/g, '""')}"`,
    `"${(e.purpose || '').replace(/"/g, '""')}"`,
    e.visitorType,
    e.gateId ? `"${e.gateId.name} (${e.gateId.code})"` : '—',
    e.residentId ? `"${e.residentId.fullName}"` : '—',
    e.entryAt ? e.entryAt.toISOString() : '—',
    e.exitAt ? e.exitAt.toISOString() : '—',
    e.decision,
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
