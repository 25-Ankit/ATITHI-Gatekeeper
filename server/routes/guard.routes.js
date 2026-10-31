import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.validators.js';
import { verifyPinSchema, entryQuerySchema, createManualEntrySchema } from '../validators/guard.validators.js';
import { createWalkInSchema } from '../validators/walkIn.validators.js';
import * as guardPassController from '../controllers/guardPassController.js';
import * as entryLogController from '../controllers/entryLogController.js';
import * as walkInController from '../controllers/walkInController.js';
import * as recurringPassController from '../controllers/recurringPassController.js';
import * as sosController from '../controllers/sosController.js';

const router = Router();

// Enforce authentication & GUARD role across all guard routes
router.use(requireAuth, requireRole('GUARD'));

// Visitor Pass PIN Verification
router.post(
  '/visitor-passes/verify',
  validate(verifyPinSchema),
  guardPassController.verifyPassHandler,
);

// Entry and Exit Logging
router.get('/entries', validate(entryQuerySchema, 'query'), entryLogController.listGuardEntriesHandler);
router.post(
  '/entries/manual',
  validate(createManualEntrySchema),
  entryLogController.createManualEntryHandler,
);
router.post(
  '/entries/:id/check-out',
  validate(idParamSchema, 'params'),
  entryLogController.checkOutVisitorHandler,
);

// Walk-in Registration & Tracking
router.post('/walk-ins', validate(createWalkInSchema), walkInController.createWalkInHandler);
router.get('/walk-ins', walkInController.listGuardWalkInsHandler);

// Recurring Staff Pass Verification
router.get('/recurring-passes', recurringPassController.listGuardRecurringPassesHandler);
router.post(
  '/recurring-passes/:id/verify',
  validate(idParamSchema, 'params'),
  recurringPassController.verifyRecurringPassEntryHandler,
);

// Emergency SOS Alert Management
router.get('/sos', sosController.listGuardSosHandler);
router.post(
  '/sos/:id/acknowledge',
  validate(idParamSchema, 'params'),
  sosController.acknowledgeSosHandler,
);
router.post(
  '/sos/:id/resolve',
  validate(idParamSchema, 'params'),
  sosController.resolveSosHandler,
);

export default router;
