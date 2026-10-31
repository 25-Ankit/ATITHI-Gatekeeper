import Flat from '../models/Flat.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export async function listFlats() {
  return Flat.find()
    .populate('residentIds', 'fullName username email phone isActive')
    .sort({ wing: 1, flatNumber: 1 });
}

export async function getFlatById(flatId) {
  const flat = await Flat.findById(flatId).populate(
    'residentIds',
    'fullName username email phone isActive',
  );
  if (!flat) {
    throw new ApiError(404, 'Flat not found');
  }
  return flat;
}

export async function createFlat({ wing, flatNumber }) {
  const normalizedWing = wing.trim().toUpperCase();
  const normalizedNumber = flatNumber.trim();

  const existing = await Flat.findOne({ wing: normalizedWing, flatNumber: normalizedNumber });
  if (existing) {
    throw new ApiError(409, `Flat ${normalizedWing}-${normalizedNumber} already exists`);
  }

  const flat = await Flat.create({
    wing: normalizedWing,
    flatNumber: normalizedNumber,
    residentIds: [],
    isActive: true,
  });

  return flat;
}

export async function updateFlat(flatId, { wing, flatNumber }) {
  const flat = await getFlatById(flatId);

  const newWing = wing ? wing.trim().toUpperCase() : flat.wing;
  const newNumber = flatNumber ? flatNumber.trim() : flat.flatNumber;

  if (newWing !== flat.wing || newNumber !== flat.flatNumber) {
    const conflict = await Flat.findOne({
      wing: newWing,
      flatNumber: newNumber,
      _id: { $ne: flatId },
    });
    if (conflict) {
      throw new ApiError(409, `Flat ${newWing}-${newNumber} already exists`);
    }
  }

  flat.wing = newWing;
  flat.flatNumber = newNumber;
  await flat.save();

  return flat;
}

export async function setFlatStatus(flatId, isActive) {
  const flat = await getFlatById(flatId);

  // If deactivating, ensure active residents are warned or deactivation noted
  flat.isActive = isActive;
  await flat.save();

  return flat;
}
