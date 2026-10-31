import { z } from 'zod';

export const createFlatSchema = z.object({
  wing: z
    .string()
    .trim()
    .min(1, 'Wing is required')
    .max(10, 'Wing cannot exceed 10 characters')
    .transform((val) => val.toUpperCase()),
  flatNumber: z
    .string()
    .trim()
    .min(1, 'Flat number is required')
    .max(20, 'Flat number cannot exceed 20 characters'),
});

export const updateFlatSchema = z
  .object({
    wing: z
      .string()
      .trim()
      .min(1, 'Wing must not be empty')
      .max(10, 'Wing cannot exceed 10 characters')
      .transform((val) => val.toUpperCase())
      .optional(),
    flatNumber: z
      .string()
      .trim()
      .min(1, 'Flat number must not be empty')
      .max(20, 'Flat number cannot exceed 20 characters')
      .optional(),
  })
  .refine((data) => data.wing !== undefined || data.flatNumber !== undefined, {
    message: 'At least one field (wing or flatNumber) must be provided for update',
  });

export const flatStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive boolean flag is required' }),
});
