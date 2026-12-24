import { z } from 'zod';

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function parse(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (result.success) return result.data;
  const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  throw new HttpError(400, 'Validation failed', details);
}

export const idSchema = z.coerce.number().int().positive().max(2147483647);
export const text = (max = 200) => z.string().trim().min(1, 'Required').max(max);
