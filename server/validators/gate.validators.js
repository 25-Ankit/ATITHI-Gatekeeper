import { z } from 'zod';

export const createGateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Gate name is required')
    .max(100, 'Gate name cannot exceed 100 characters'),
  code: z
    .string()
    .trim()
    .min(1, 'Gate code is required')
    .max(20, 'Gate code cannot exceed 20 characters')
    .transform((val) => val.toUpperCase()),
  location: z
    .string()
    .trim()
    .max(200, 'Location cannot exceed 200 characters')
    .optional()
    .default(''),
});

export const updateGateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Gate name must not be empty')
      .max(100, 'Gate name cannot exceed 100 characters')
      .optional(),
    code: z
      .string()
      .trim()
      .min(1, 'Gate code must not be empty')
      .max(20, 'Gate code cannot exceed 20 characters')
      .transform((val) => val.toUpperCase())
      .optional(),
    location: z
      .string()
      .trim()
      .max(200, 'Location cannot exceed 200 characters')
      .optional(),
  })
  .refine(
    (data) => data.name !== undefined || data.code !== undefined || data.location !== undefined,
    { message: 'At least one field (name, code, or location) must be provided for update' },
  );

export const gateStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive boolean flag is required' }),
});
