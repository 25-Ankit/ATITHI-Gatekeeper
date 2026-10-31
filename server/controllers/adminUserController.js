import * as userService from '../services/userService.js';
import { success } from '../utils/response.js';

export async function listUsersHandler(req, res, next) {
  try {
    const filter = {
      role: req.query.role,
      isActive: req.query.isActive !== undefined ? req.query.isActive === 'true' : undefined,
      search: req.query.search,
    };
    const users = await userService.listUsers(filter);
    return success(res, users);
  } catch (err) {
    next(err);
  }
}

export async function getUserHandler(req, res, next) {
  try {
    const user = await userService.getUserById(req.params.id);
    return success(res, user);
  } catch (err) {
    next(err);
  }
}

export async function createUserHandler(req, res, next) {
  try {
    const user = await userService.createUser(req.body);
    return success(res, user, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateUserHandler(req, res, next) {
  try {
    const user = await userService.updateUser(req.params.id, req.body);
    return success(res, user);
  } catch (err) {
    next(err);
  }
}

export async function setUserStatusHandler(req, res, next) {
  try {
    const user = await userService.setUserStatus(req.params.id, req.body.isActive);
    return success(res, user);
  } catch (err) {
    next(err);
  }
}
