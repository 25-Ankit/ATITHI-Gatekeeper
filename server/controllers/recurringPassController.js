import * as recurringPassService from '../services/recurringPassService.js';
import { success } from '../utils/response.js';

export async function createRecurringPassHandler(req, res, next) {
  try {
    const pass = await recurringPassService.createRecurringPass(req.user._id, req.body);
    return success(res, pass, 201);
  } catch (err) {
    next(err);
  }
}

export async function listResidentRecurringPassesHandler(req, res, next) {
  try {
    const filter = { status: req.query.status };
    const passes = await recurringPassService.listResidentRecurringPasses(req.user._id, filter);
    return success(res, passes);
  } catch (err) {
    next(err);
  }
}

export async function getResidentRecurringPassHandler(req, res, next) {
  try {
    const pass = await recurringPassService.getResidentRecurringPass(req.user._id, req.params.id);
    return success(res, pass);
  } catch (err) {
    next(err);
  }
}

export async function updateRecurringPassHandler(req, res, next) {
  try {
    const pass = await recurringPassService.updateRecurringPass(
      req.user._id,
      req.params.id,
      req.body,
    );
    return success(res, pass);
  } catch (err) {
    next(err);
  }
}

export async function setRecurringPassStatusHandler(req, res, next) {
  try {
    const pass = await recurringPassService.setRecurringPassStatus(
      req.user._id,
      req.params.id,
      req.body.status,
    );
    return success(res, pass);
  } catch (err) {
    next(err);
  }
}

export async function listGuardRecurringPassesHandler(req, res, next) {
  try {
    const passes = await recurringPassService.listGuardRecurringPasses(req.query);
    return success(res, passes);
  } catch (err) {
    next(err);
  }
}

export async function verifyRecurringPassEntryHandler(req, res, next) {
  try {
    const result = await recurringPassService.verifyRecurringPassEntry(
      req.user,
      req.params.id,
      req.body.gateId,
    );
    return success(res, result);
  } catch (err) {
    next(err);
  }
}
