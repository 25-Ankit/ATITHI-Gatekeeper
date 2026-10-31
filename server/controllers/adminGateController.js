import * as gateService from '../services/gateService.js';
import { success } from '../utils/response.js';

export async function listGatesHandler(_req, res, next) {
  try {
    const gates = await gateService.listGates();
    return success(res, gates);
  } catch (err) {
    next(err);
  }
}

export async function getGateHandler(req, res, next) {
  try {
    const gate = await gateService.getGateById(req.params.id);
    return success(res, gate);
  } catch (err) {
    next(err);
  }
}

export async function createGateHandler(req, res, next) {
  try {
    const gate = await gateService.createGate(req.body);
    return success(res, gate, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateGateHandler(req, res, next) {
  try {
    const gate = await gateService.updateGate(req.params.id, req.body);
    return success(res, gate);
  } catch (err) {
    next(err);
  }
}

export async function setGateStatusHandler(req, res, next) {
  try {
    const gate = await gateService.setGateStatus(req.params.id, req.body.isActive);
    return success(res, gate);
  } catch (err) {
    next(err);
  }
}
