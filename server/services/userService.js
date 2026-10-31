import User from '../models/User.js';
import Flat from '../models/Flat.js';
import Gate from '../models/Gate.js';
import { hashPassword } from '../utils/password.js';
import { revokeAllUserSessions } from './sessionService.js';
import { ApiError } from '../utils/ApiError.js';

export async function listUsers(filter = {}) {
  const query = {};

  if (filter.role) {
    query.role = filter.role;
  }
  if (filter.isActive !== undefined) {
    query.isActive = filter.isActive;
  }
  if (filter.search) {
    const regex = new RegExp(filter.search.trim(), 'i');
    query.$or = [{ fullName: regex }, { username: regex }, { phone: regex }];
  }

  return User.find(query)
    .populate('flatId', 'wing flatNumber')
    .populate('assignedGateIds', 'name code location')
    .sort({ createdAt: -1 });
}

export async function getUserById(userId) {
  const user = await User.findById(userId)
    .populate('flatId', 'wing flatNumber')
    .populate('assignedGateIds', 'name code location');

  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return user;
}

export async function createUser({
  fullName,
  username,
  password,
  role,
  email,
  phone = '',
  flatId,
  assignedGateIds = [],
}) {
  const normalizedUsername = username.trim().toLowerCase();

  const existingUsername = await User.findOne({ username: normalizedUsername });
  if (existingUsername) {
    throw new ApiError(409, `Username "${normalizedUsername}" is already taken`);
  }

  if (email && email.trim()) {
    const normalizedEmail = email.trim().toLowerCase();
    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      throw new ApiError(409, `Email "${normalizedEmail}" is already registered`);
    }
  }

  // Role-specific validation
  if (role === 'RESIDENT') {
    if (!flatId) {
      throw new ApiError(400, 'Resident must be assigned to a flat');
    }
    const flat = await Flat.findById(flatId);
    if (!flat) {
      throw new ApiError(404, 'Assigned flat not found');
    }
    if (!flat.isActive) {
      throw new ApiError(400, 'Cannot assign resident to a deactivated flat');
    }
  } else if (role === 'GUARD') {
    if (!assignedGateIds || assignedGateIds.length === 0) {
      throw new ApiError(400, 'Guard must be assigned to at least one gate');
    }
    const gateCount = await Gate.countDocuments({
      _id: { $in: assignedGateIds },
      isActive: true,
    });
    if (gateCount !== assignedGateIds.length) {
      throw new ApiError(400, 'One or more assigned gates do not exist or are inactive');
    }
  } else {
    throw new ApiError(400, 'Only RESIDENT and GUARD accounts can be created via this endpoint');
  }

  const passwordHash = await hashPassword(password);

  const user = await User.create({
    fullName: fullName.trim(),
    username: normalizedUsername,
    passwordHash,
    role,
    email: email ? email.trim().toLowerCase() : undefined,
    phone: phone?.trim() ?? '',
    flatId: role === 'RESIDENT' ? flatId : null,
    assignedGateIds: role === 'GUARD' ? assignedGateIds : [],
    isActive: true,
  });

  // If resident, also maintain the bi-directional reference on the flat
  if (role === 'RESIDENT' && flatId) {
    await Flat.findByIdAndUpdate(flatId, { $addToSet: { residentIds: user._id } });
  }

  return getUserById(user._id);
}

export async function updateUser(userId, updates) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (updates.email !== undefined && updates.email !== '') {
    const normalizedEmail = updates.email.trim().toLowerCase();
    if (normalizedEmail !== user.email) {
      const conflict = await User.findOne({ email: normalizedEmail, _id: { $ne: userId } });
      if (conflict) {
        throw new ApiError(409, `Email "${normalizedEmail}" is already in use`);
      }
      user.email = normalizedEmail;
    }
  }

  if (updates.fullName !== undefined) {
    user.fullName = updates.fullName.trim();
  }

  if (updates.phone !== undefined) {
    user.phone = updates.phone.trim();
  }

  if (updates.password) {
    user.passwordHash = await hashPassword(updates.password);
    // Revoke sessions so user must log in again with new password
    await revokeAllUserSessions(userId);
  }

  if (user.role === 'RESIDENT' && updates.flatId !== undefined) {
    const flat = await Flat.findById(updates.flatId);
    if (!flat) {
      throw new ApiError(404, 'Flat not found');
    }
    if (!flat.isActive) {
      throw new ApiError(400, 'Cannot reassign resident to an inactive flat');
    }

    // Remove from previous flat if changed
    if (user.flatId && String(user.flatId) !== String(updates.flatId)) {
      await Flat.findByIdAndUpdate(user.flatId, { $pull: { residentIds: user._id } });
    }
    user.flatId = updates.flatId;
    await Flat.findByIdAndUpdate(updates.flatId, { $addToSet: { residentIds: user._id } });
  }

  if (user.role === 'GUARD' && updates.assignedGateIds !== undefined) {
    const gateCount = await Gate.countDocuments({
      _id: { $in: updates.assignedGateIds },
      isActive: true,
    });
    if (gateCount !== updates.assignedGateIds.length) {
      throw new ApiError(400, 'One or more assigned gates do not exist or are inactive');
    }
    user.assignedGateIds = updates.assignedGateIds;
  }

  await user.save();
  return getUserById(userId);
}

export async function setUserStatus(userId, isActive) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Prevent admin from deactivating themselves
  if (user.role === 'ADMIN' && !isActive) {
    const adminCount = await User.countDocuments({ role: 'ADMIN', isActive: true });
    if (adminCount <= 1) {
      throw new ApiError(400, 'Cannot deactivate the sole active administrator account');
    }
  }

  user.isActive = isActive;
  await user.save();

  // If deactivated, revoke all active sessions immediately
  if (!isActive) {
    await revokeAllUserSessions(userId);
  }

  return getUserById(userId);
}
