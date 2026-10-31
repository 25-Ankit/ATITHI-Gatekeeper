import { z } from 'zod';

export const createVisitorPassSchema = z.object({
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
  purpose: z
    .string()
    .trim()
    .max(100, 'Purpose cannot exceed 100 characters')
    .optional()
    .default('Guest'),
  validFrom: z
    .string()
    .datetime({ offset: true })
    .optional()
    .transform((val) => (val ? new Date(val) : new Date())),
  expiresAt: z
    .string()
    .datetime({ offset: true })
    .optional()
    .transform((val) => (val ? new Date(val) : undefined)),
});
