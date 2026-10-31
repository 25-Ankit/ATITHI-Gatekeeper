import * as visitorPassService from '../services/visitorPassService.js';
import { success } from '../utils/response.js';

export async function verifyPassHandler(req, res, next) {
  try {
    const result = await visitorPassService.verifyAndConsumePass(req.user, req.body);
    return success(res, result);
  } catch (err) {
    next(err);
  }
}
