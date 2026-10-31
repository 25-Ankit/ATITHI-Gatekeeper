import { z } from 'zod';
import { objectIdSchema } from './common.validators.js';

export const createWalkInSchema = z.object({
  visitorName: z
    .string()
    .trim()
    .min(1, 'Visitor name is required')
    .max(100, 'Visitor name cannot exceed 100 characters'),
  visitorPhone: z
    .string()
    .trim()
    .max(20, 'Phone cannot exceed 20 characters')
    .optional()
    .default(''),
  residentId: objectIdSchema,
  gateId: objectIdSchema,
  purpose: z
    .string()
    .trim()
    .max(100, 'Purpose cannot exceed 100 characters')
    .optional()
    .default('Walk-in visitor'),
});

export const walkInDecisionSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .max(300, 'Reason cannot exceed 300 characters')
    .optional()
    .default(''),
});
