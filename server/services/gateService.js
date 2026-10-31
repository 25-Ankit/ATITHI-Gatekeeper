import Gate from '../models/Gate.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export async function listGates() {
  return Gate.find().sort({ code: 1 });
}

export async function getGateById(gateId) {
  const gate = await Gate.findById(gateId);
  if (!gate) {
    throw new ApiError(404, 'Gate not found');
  }
  return gate;
}

export async function createGate({ name, code, location }) {
  const normalizedCode = code.trim().toUpperCase();

  const existing = await Gate.findOne({ code: normalizedCode });
  if (existing) {
    throw new ApiError(409, `Gate with code "${normalizedCode}" already exists`);
  }

  const gate = await Gate.create({
    name: name.trim(),
    code: normalizedCode,
    location: location?.trim() ?? '',
    isActive: true,
  });

  return gate;
}

export async function updateGate(gateId, { name, code, location }) {
  const gate = await getGateById(gateId);

  if (code) {
    const normalizedCode = code.trim().toUpperCase();
    if (normalizedCode !== gate.code) {
      const conflict = await Gate.findOne({
        code: normalizedCode,
        _id: { $ne: gateId },
      });
      if (conflict) {
        throw new ApiError(409, `Gate with code "${normalizedCode}" already exists`);
      }
      gate.code = normalizedCode;
    }
  }

  if (name !== undefined) {
    gate.name = name.trim();
  }

  if (location !== undefined) {
    gate.location = location.trim();
  }

  await gate.save();
  return gate;
}

export async function setGateStatus(gateId, isActive) {
  const gate = await getGateById(gateId);

  // If deactivating, check if active guards are assigned to this gate
  if (!isActive) {
    const assignedGuards = await User.countDocuments({
      role: 'GUARD',
      isActive: true,
      assignedGateIds: gateId,
    });
    if (assignedGuards > 0) {
      throw new ApiError(
        400,
        `Cannot deactivate gate "${gate.name}": ${assignedGuards} active guard(s) are currently assigned to it. Reassign guards first.`,
      );
    }
  }

  gate.isActive = isActive;
  await gate.save();
  return gate;
}
