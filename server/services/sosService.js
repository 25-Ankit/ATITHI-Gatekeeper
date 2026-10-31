import SosAlert from '../models/SosAlert.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { realtimeEmitter } from '../realtime/eventEmitter.js';
import { randomUUID } from 'crypto';

export async function createSosAlert(resident) {
  if (resident.role !== 'RESIDENT') {
    throw new ApiError(403, 'Only residents can trigger emergency SOS alerts');
  }

  const alert = await SosAlert.create({
    residentId: resident._id,
    status: 'OPEN',
    acknowledgedBy: null,
    acknowledgedAt: null,
    resolvedAt: null,
  });

  const populated = await SosAlert.findById(alert._id).populate({
    path: 'residentId',
    select: 'fullName phone email flatId',
    populate: { path: 'flatId', select: 'wing flatNumber' },
  });

  // Query responders (guards and admins) with email addresses for notification
  const responders = await User.find({ role: { $in: ['GUARD', 'ADMIN'] }, isActive: true }).select('email');
  const alertEmails = responders.map((r) => r.email).filter(Boolean);

  // Emit domain event for real-time socket delivery & emails
  realtimeEmitter.emit('sos:triggered', {
    eventId: randomUUID(),
    alertId: alert._id.toString(),
    residentName: populated.residentId?.fullName || resident.fullName,
    wing: populated.residentId?.flatId?.wing || '',
    flatNumber: populated.residentId?.flatId?.flatNumber || '',
    createdAt: alert.createdAt.toISOString(),
    alertEmails,
  });

  return populated;
}

export async function listGuardSosAlerts(filter = {}) {
  const query = {};
  if (filter.status) {
    query.status = filter.status;
  }

  return SosAlert.find(query)
    .populate({
      path: 'residentId',
      select: 'fullName phone flatId',
      populate: { path: 'flatId', select: 'wing flatNumber' },
    })
    .populate('acknowledgedBy', 'fullName username phone')
    .sort({ createdAt: -1 })
    .limit(50);
}

export async function acknowledgeSosAlert(guardId, alertId) {
  const alert = await SosAlert.findById(alertId);
  if (!alert) {
    throw new ApiError(404, 'SOS alert not found');
  }

  if (alert.status === 'ACKNOWLEDGED') {
    throw new ApiError(400, 'SOS alert has already been acknowledged');
  }

  if (alert.status === 'RESOLVED') {
    throw new ApiError(400, 'Cannot acknowledge a resolved SOS alert');
  }

  alert.status = 'ACKNOWLEDGED';
  alert.acknowledgedBy = guardId;
  alert.acknowledgedAt = new Date();
  await alert.save();

  const updated = await SosAlert.findById(alertId)
    .populate({
      path: 'residentId',
      select: 'fullName phone email flatId',
      populate: { path: 'flatId', select: 'wing flatNumber' },
    })
    .populate('acknowledgedBy', 'fullName username phone');

  const guard = await User.findById(guardId).select('fullName');

  realtimeEmitter.emit('sos:acknowledged', {
    eventId: randomUUID(),
    alertId: alert._id.toString(),
    acknowledgedBy: guard?.fullName || 'Security Officer',
    acknowledgedAt: alert.acknowledgedAt.toISOString(),
    residentId: alert.residentId?._id?.toString() || alert.residentId?.toString(),
    residentEmail: updated.residentId?.email,
  });

  return updated;
}

export async function resolveSosAlert(alertId) {
  const alert = await SosAlert.findById(alertId);
  if (!alert) {
    throw new ApiError(404, 'SOS alert not found');
  }

  if (alert.status === 'RESOLVED') {
    throw new ApiError(400, 'SOS alert is already resolved');
  }

  alert.status = 'RESOLVED';
  alert.resolvedAt = new Date();
  await alert.save();

  const updated = await SosAlert.findById(alertId)
    .populate({
      path: 'residentId',
      select: 'fullName phone email flatId',
      populate: { path: 'flatId', select: 'wing flatNumber' },
    })
    .populate('acknowledgedBy', 'fullName username phone');

  realtimeEmitter.emit('sos:resolved', {
    eventId: randomUUID(),
    alertId: alert._id.toString(),
    resolvedBy: updated.acknowledgedBy?.fullName || 'Security Officer',
    resolvedAt: alert.resolvedAt.toISOString(),
    residentId: alert.residentId?._id?.toString() || alert.residentId?.toString(),
    residentEmail: updated.residentId?.email,
  });

  return updated;
}

export async function listAdminSosHistory(filter = {}) {
  const query = {};
  if (filter.status) {
    query.status = filter.status;
  }

  return SosAlert.find(query)
    .populate({
      path: 'residentId',
      select: 'fullName phone email flatId',
      populate: { path: 'flatId', select: 'wing flatNumber' },
    })
    .populate('acknowledgedBy', 'fullName username phone')
    .sort({ createdAt: -1 })
    .limit(100);
}
