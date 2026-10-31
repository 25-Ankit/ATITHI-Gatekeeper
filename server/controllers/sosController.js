import * as sosService from '../services/sosService.js';
import { success } from '../utils/response.js';

export async function createResidentSosHandler(req, res, next) {
  try {
    const alert = await sosService.createSosAlert(req.user);
    return success(res, alert, 201);
  } catch (err) {
    next(err);
  }
}

export async function listGuardSosHandler(req, res, next) {
  try {
    const alerts = await sosService.listGuardSosAlerts(req.query);
    return success(res, alerts);
  } catch (err) {
    next(err);
  }
}

export async function acknowledgeSosHandler(req, res, next) {
  try {
    const alert = await sosService.acknowledgeSosAlert(req.user._id, req.params.id);
    return success(res, alert);
  } catch (err) {
    next(err);
  }
}

export async function resolveSosHandler(req, res, next) {
  try {
    const alert = await sosService.resolveSosAlert(req.params.id);
    return success(res, alert);
  } catch (err) {
    next(err);
  }
}

export async function listAdminSosHandler(req, res, next) {
  try {
    const alerts = await sosService.listAdminSosHistory(req.query);
    return success(res, alerts);
  } catch (err) {
    next(err);
  }
}
