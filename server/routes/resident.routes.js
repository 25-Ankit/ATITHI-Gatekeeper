import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.validators.js';
import { createVisitorPassSchema } from '../validators/visitorPass.validators.js';
import { walkInDecisionSchema } from '../validators/walkIn.validators.js';
import {
  createRecurringPassSchema,
  updateRecurringPassSchema,
  recurringPassStatusSchema,
} from '../validators/recurringPass.validators.js';
import * as residentPassController from '../controllers/residentPassController.js';
import * as walkInController from '../controllers/walkInController.js';
import * as recurringPassController from '../controllers/recurringPassController.js';
import * as sosController from '../controllers/sosController.js';
import * as entryLogController from '../controllers/entryLogController.js';

const router = Router();

// Enforce authentication & RESIDENT role across all resident routes
router.use(requireAuth, requireRole('RESIDENT'));

// Resident Visitor Entry History
router.get('/entries', entryLogController.listResidentEntriesHandler);

// Visitor Passes
router.post(
  '/visitor-passes',
  validate(createVisitorPassSchema),
  residentPassController.createPassHandler,
);
router.get('/visitor-passes', residentPassController.listPassesHandler);
router.get(
  '/visitor-passes/:id',
  validate(idParamSchema, 'params'),
  residentPassController.getPassHandler,
);
router.post(
  '/visitor-passes/:id/revoke',
  validate(idParamSchema, 'params'),
  residentPassController.revokePassHandler,
);

// Walk-in Visitor Approval
router.get('/walk-ins', walkInController.listResidentWalkInsHandler);
router.post(
  '/walk-ins/:id/approve',
  validate(idParamSchema, 'params'),
  walkInController.approveWalkInHandler,
);
router.post(
  '/walk-ins/:id/reject',
  validate(idParamSchema, 'params'),
  validate(walkInDecisionSchema),
  walkInController.rejectWalkInHandler,
);

// Recurring Passes (Daily Staff)
router.post(
  '/recurring-passes',
  validate(createRecurringPassSchema),
  recurringPassController.createRecurringPassHandler,
);
router.get('/recurring-passes', recurringPassController.listResidentRecurringPassesHandler);
router.get(
  '/recurring-passes/:id',
  validate(idParamSchema, 'params'),
  recurringPassController.getResidentRecurringPassHandler,
);
router.patch(
  '/recurring-passes/:id',
  validate(idParamSchema, 'params'),
  validate(updateRecurringPassSchema),
  recurringPassController.updateRecurringPassHandler,
);
router.patch(
  '/recurring-passes/:id/status',
  validate(idParamSchema, 'params'),
  validate(recurringPassStatusSchema),
  recurringPassController.setRecurringPassStatusHandler,
);

// Emergency SOS Trigger
router.post('/sos', sosController.createResidentSosHandler);

export default router;
