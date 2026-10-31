import * as flatService from '../services/flatService.js';
import { success } from '../utils/response.js';

export async function listFlatsHandler(_req, res, next) {
  try {
    const flats = await flatService.listFlats();
    return success(res, flats);
  } catch (err) {
    next(err);
  }
}

export async function getFlatHandler(req, res, next) {
  try {
    const flat = await flatService.getFlatById(req.params.id);
    return success(res, flat);
  } catch (err) {
    next(err);
  }
}

export async function createFlatHandler(req, res, next) {
  try {
    const flat = await flatService.createFlat(req.body);
    return success(res, flat, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateFlatHandler(req, res, next) {
  try {
    const flat = await flatService.updateFlat(req.params.id, req.body);
    return success(res, flat);
  } catch (err) {
    next(err);
  }
}

export async function setFlatStatusHandler(req, res, next) {
  try {
    const flat = await flatService.setFlatStatus(req.params.id, req.body.isActive);
    return success(res, flat);
  } catch (err) {
    next(err);
  }
}
