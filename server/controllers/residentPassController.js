import * as visitorPassService from '../services/visitorPassService.js';
import { success } from '../utils/response.js';

export async function createPassHandler(req, res, next) {
  try {
    const pass = await visitorPassService.createVisitorPass(req.user._id, req.body);
    return success(res, pass, 201);
  } catch (err) {
    next(err);
  }
}

export async function listPassesHandler(req, res, next) {
  try {
    const filter = { status: req.query.status };
    const passes = await visitorPassService.listResidentPasses(req.user._id, filter);
    return success(res, passes);
  } catch (err) {
    next(err);
  }
}

export async function getPassHandler(req, res, next) {
  try {
    const pass = await visitorPassService.getResidentPassById(req.user._id, req.params.id);
    return success(res, pass);
  } catch (err) {
    next(err);
  }
}

export async function revokePassHandler(req, res, next) {
  try {
    const pass = await visitorPassService.revokeVisitorPass(req.user._id, req.params.id);
    return success(res, pass);
  } catch (err) {
    next(err);
  }
}
