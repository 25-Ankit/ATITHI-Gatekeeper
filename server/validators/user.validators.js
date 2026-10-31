import { z } from 'zod';
import { objectIdSchema } from './common.validators.js';

export const createUserSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name cannot exceed 100 characters'),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, 'Username must be at least 3 characters')
      .max(50, 'Username cannot exceed 50 characters')
      .regex(/^[a-z0-9_.-]+$/, 'Username may only contain letters, numbers, dots, dashes, and underscores'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(200, 'Password cannot exceed 200 characters'),
    role: z.enum(['RESIDENT', 'GUARD'], {
      errorMap: () => ({ message: 'Role must be either RESIDENT or GUARD' }),
    }),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Invalid email address')
      .optional()
      .or(z.literal('')),
    phone: z
      .string()
      .trim()
      .max(20, 'Phone cannot exceed 20 characters')
      .optional()
      .default(''),
    flatId: objectIdSchema.optional(),
    assignedGateIds: z.array(objectIdSchema).optional().default([]),
  })
  .refine(
    (data) => {
      if (data.role === 'RESIDENT') {
        return !!data.flatId;
      }
      return true;
    },
    { message: 'Residents must be assigned to a valid flat (flatId is required)', path: ['flatId'] },
  )
  .refine(
    (data) => {
      if (data.role === 'GUARD') {
        return Array.isArray(data.assignedGateIds) && data.assignedGateIds.length > 0;
      }
      return true;
    },
    { message: 'Guards must be assigned to at least one gate (assignedGateIds is required)', path: ['assignedGateIds'] },
  );

export const updateUserSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name cannot exceed 100 characters')
    .optional(),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Invalid email address')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .trim()
    .max(20, 'Phone cannot exceed 20 characters')
    .optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(200, 'Password cannot exceed 200 characters')
    .optional(),
  flatId: objectIdSchema.optional(),
  assignedGateIds: z.array(objectIdSchema).optional(),
});

export const userStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive boolean flag is required' }),
});
