import { z } from 'zod';
import { objectIdSchema } from './common.validators.js';

export const verifyPinSchema = z.object({
  pin: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'PIN must be exactly 6 numeric digits'),
  gateId: objectIdSchema,
});

export const entryQuerySchema = z.object({
  date: z.string().optional(),
  gateId: objectIdSchema.optional(),
  decision: z.enum(['APPROVED', 'REJECTED', 'PENDING']).optional(),
  visitorType: z.enum(['EXPECTED', 'WALK_IN', 'RECURRING', 'MANUAL']).optional(),
  entryMethod: z.enum(['PRE_APPROVED', 'WALK_IN_APPROVAL', 'STAFF_RECURRING', 'MANUAL_RETROSPECTIVE']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  skip: z.coerce.number().int().min(0).default(0),
});

export const createManualEntrySchema = z.object({
  visitorName: z
    .string({ required_error: 'Visitor name is required' })
    .trim()
    .min(1, 'Visitor name is required')
    .max(100, 'Visitor name cannot exceed 100 characters'),
  visitorPhone: z
    .string()
    .trim()
    .max(20, 'Visitor phone cannot exceed 20 characters')
    .optional()
    .default(''),
  purpose: z
    .string({ required_error: 'Purpose of visit is required' })
    .trim()
    .min(1, 'Purpose of visit is required')
    .max(100, 'Purpose cannot exceed 100 characters'),
  residentId: objectIdSchema,
  flatId: objectIdSchema.optional(),
  gateId: objectIdSchema,
  entryAt: z
    .string({ required_error: 'Actual entry date and time is required' })
    .refine((val) => !isNaN(Date.parse(val)), {
      message: 'Actual entry timestamp must be a valid date and time',
    }),
  manualEntryReason: z
    .string({ required_error: 'Reason for manual entry is required' })
    .trim()
    .min(1, 'Reason for manual entry is required')
    .max(500, 'Manual entry reason cannot exceed 500 characters'),
  additionalExplanation: z
    .string()
    .trim()
    .max(500, 'Additional explanation cannot exceed 500 characters')
    .optional()
    .default(''),
});
