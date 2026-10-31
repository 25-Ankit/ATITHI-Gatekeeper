import { ApiError } from '../utils/ApiError.js';

/**
 * Express middleware factory to validate req.body, req.query, or req.params using a Zod schema.
 * @param {import('zod').ZodSchema} schema
 * @param {'body' | 'query' | 'params'} source
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const issues = result.error.issues || result.error.errors || [];
      const firstError = issues[0]?.message || 'Validation error';
      return next(new ApiError(400, firstError));
    }
    // Replace with parsed/sanitized data (strip unknown keys)
    req[source] = result.data;
    next();
  };
}
