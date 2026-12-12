import { z } from 'zod';
import { AppError } from '../common/errors/app-error';
import { ErrorCode } from '../common/errors/error-code';

const emptyToUndefined = (value: unknown): unknown => {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'string' && value.trim() === '') return undefined;
  return value;
};

export const optionalQueryString = z.preprocess(
  emptyToUndefined,
  z.string().trim().optional(),
);

export const optionalPositiveInt = (max?: number) => {
  const numSchema = max !== undefined ? z.number().int().min(1).max(max) : z.number().int().min(1);
  return z.preprocess((value) => {
    const normalized = emptyToUndefined(value);
    if (normalized === undefined) return undefined;
    if (typeof normalized === 'number') return normalized;
    if (typeof normalized === 'string' && /^\d+$/.test(normalized.trim())) {
      return Number(normalized.trim());
    }
    return Number.NaN;
  }, numSchema.optional());
};

export const optionalQueryEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(emptyToUndefined, z.enum(values).optional());

export const optionalQueryBoolean = z.preprocess((value) => {
  const normalized = emptyToUndefined(value);
  if (normalized === undefined) return undefined;
  if (normalized === true || normalized === 'true') return true;
  if (normalized === false || normalized === 'false') return false;
  return normalized;
}, z.boolean().optional());

/**
 * Parses an optional date query parameter.
 * Date-only strings (`YYYY-MM-DD`) are expanded to UTC start-of-day or end-of-day bounds.
 */
export const optionalQueryDate = (bound: 'start' | 'end' = 'start') =>
  z.preprocess((value) => {
    const normalized = emptyToUndefined(value);
    if (normalized === undefined) return undefined;
    if (normalized instanceof Date) return normalized;
    if (typeof normalized !== 'string') return 'INVALID';
    const trimmed = normalized.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const iso = bound === 'end' ? `${trimmed}T23:59:59.999Z` : `${trimmed}T00:00:00.000Z`;
      return new Date(iso);
    }
    return new Date(trimmed);
  }, z.date().refine((d) => !Number.isNaN(d.getTime()), { message: 'Invalid date format' }).optional());

/**
 * Validates Express query parameters against a Zod schema and throws a 400 `AppError` on failure.
 */
export function parseQuery<T>(schema: z.ZodType<T>, query: unknown): T {
  const result = schema.safeParse(query);
  if (!result.success) {
    const message = result.error.issues
      .map((issue) => (issue.path.length ? `${issue.path.join('.')}: ${issue.message}` : issue.message))
      .join(', ');
    throw new AppError(400, ErrorCode.VALIDATION_ERROR, message);
  }
  return result.data;
}
