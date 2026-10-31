import { z } from 'zod';

export const createRecurringPassSchema = z.object({
  staffName: z
    .string()
    .trim()
    .min(1, 'Staff name is required')
    .max(100, 'Staff name cannot exceed 100 characters'),
  staffType: z
    .string()
    .trim()
    .min(1, 'Staff type is required')
    .max(50, 'Staff type cannot exceed 50 characters'),
  phone: z
    .string()
    .trim()
    .max(20, 'Phone cannot exceed 20 characters')
    .optional()
    .default(''),
  validUntil: z
    .string()
    .datetime({ offset: true })
    .optional()
    .nullable()
    .transform((val) => (val ? new Date(val) : null)),
});

export const updateRecurringPassSchema = z.object({
  staffName: z
    .string()
    .trim()
    .min(1, 'Staff name must not be empty')
    .max(100, 'Staff name cannot exceed 100 characters')
    .optional(),
  staffType: z
    .string()
    .trim()
    .min(1, 'Staff type must not be empty')
    .max(50, 'Staff type cannot exceed 50 characters')
    .optional(),
  phone: z
    .string()
    .trim()
    .max(20, 'Phone cannot exceed 20 characters')
    .optional(),
  validUntil: z
    .string()
    .datetime({ offset: true })
    .optional()
    .nullable()
    .transform((val) => (val ? new Date(val) : null)),
});

export const recurringPassStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'EXPIRED'], {
    errorMap: () => ({ message: 'Status must be one of: ACTIVE, SUSPENDED, EXPIRED' }),
  }),
});
