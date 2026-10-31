import * as walkInService from '../services/walkInService.js';
import { success } from '../utils/response.js';

export async function createWalkInHandler(req, res, next) {
  try {
    const walkIn = await walkInService.createWalkInRequest(req.user, req.body);
    return success(res, walkIn, 201);
  } catch (err) {
    next(err);
  }
}

export async function listResidentWalkInsHandler(req, res, next) {
  try {
    const walkIns = await walkInService.listResidentWalkIns(req.user._id);
    return success(res, walkIns);
  } catch (err) {
    next(err);
  }
}

export async function approveWalkInHandler(req, res, next) {
  try {
    const walkIn = await walkInService.approveWalkIn(req.user._id, req.params.id);
    return success(res, walkIn);
  } catch (err) {
    next(err);
  }
}

export async function rejectWalkInHandler(req, res, next) {
  try {
    const walkIn = await walkInService.rejectWalkIn(
      req.user._id,
      req.params.id,
      req.body?.rejectionReason,
    );
    return success(res, walkIn);
  } catch (err) {
    next(err);
  }
}

export async function listGuardWalkInsHandler(req, res, next) {
  try {
    const walkIns = await walkInService.listGuardWalkIns(req.user, req.query);
    return success(res, walkIns);
  } catch (err) {
    next(err);
  }
}
