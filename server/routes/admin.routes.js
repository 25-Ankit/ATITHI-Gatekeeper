import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.validators.js';
import {
  createFlatSchema,
  updateFlatSchema,
  flatStatusSchema,
} from '../validators/flat.validators.js';
import {
  createGateSchema,
  updateGateSchema,
  gateStatusSchema,
} from '../validators/gate.validators.js';
import {
  createUserSchema,
  updateUserSchema,
  userStatusSchema,
} from '../validators/user.validators.js';
import * as adminFlatController from '../controllers/adminFlatController.js';
import * as adminGateController from '../controllers/adminGateController.js';
import * as adminUserController from '../controllers/adminUserController.js';
import * as entryLogController from '../controllers/entryLogController.js';
import * as sosController from '../controllers/sosController.js';

const router = Router();

// Enforce authentication & ADMIN role across all admin routes
router.use(requireAuth, requireRole('ADMIN'));

// Flats
router.get('/flats', adminFlatController.listFlatsHandler);
router.post('/flats', validate(createFlatSchema), adminFlatController.createFlatHandler);
router.get('/flats/:id', validate(idParamSchema, 'params'), adminFlatController.getFlatHandler);
router.patch(
  '/flats/:id',
  validate(idParamSchema, 'params'),
  validate(updateFlatSchema),
  adminFlatController.updateFlatHandler,
);
router.patch(
  '/flats/:id/status',
  validate(idParamSchema, 'params'),
  validate(flatStatusSchema),
  adminFlatController.setFlatStatusHandler,
);

// Gates
router.get('/gates', adminGateController.listGatesHandler);
router.post('/gates', validate(createGateSchema), adminGateController.createGateHandler);
router.get('/gates/:id', validate(idParamSchema, 'params'), adminGateController.getGateHandler);
router.patch(
  '/gates/:id',
  validate(idParamSchema, 'params'),
  validate(updateGateSchema),
  adminGateController.updateGateHandler,
);
router.patch(
  '/gates/:id/status',
  validate(idParamSchema, 'params'),
  validate(gateStatusSchema),
  adminGateController.setGateStatusHandler,
);

// Users (Account Management)
router.get('/users', adminUserController.listUsersHandler);
router.post('/users', validate(createUserSchema), adminUserController.createUserHandler);
router.get('/users/:id', validate(idParamSchema, 'params'), adminUserController.getUserHandler);
router.patch(
  '/users/:id',
  validate(idParamSchema, 'params'),
  validate(updateUserSchema),
  adminUserController.updateUserHandler,
);
router.patch(
  '/users/:id/status',
  validate(idParamSchema, 'params'),
  validate(userStatusSchema),
  adminUserController.setUserStatusHandler,
);

// Society Entry Logs Report & Analytics
router.get('/entries', entryLogController.listAdminEntriesHandler);
router.get('/analytics', entryLogController.getAdminAnalyticsHandler);
router.get('/reports/export', entryLogController.exportAdminEntriesCsvHandler);

// Emergency SOS Historical Incident Logs
router.get('/sos', sosController.listAdminSosHandler);

export default router;
