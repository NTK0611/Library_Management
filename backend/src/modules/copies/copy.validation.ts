import { z } from 'zod';
import {
  optionalPositiveInt,
  optionalQueryBoolean,
  optionalQueryEnum,
  optionalQueryString,
} from '../../utils/query.util';

export const createCopySchema = z.object({
  bookId: z.string().min(1),
  barcode: z.string().trim().min(2).max(50),
  shelfLocation: z.string().trim().max(50).optional(),
  conditionStatus: z.enum(['GOOD', 'DAMAGED', 'LOST']).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const updateCopySchema = z.object({
  shelfLocation: z.string().trim().max(50).nullable().optional(),
  availabilityStatus: z.enum(['AVAILABLE', 'BORROWED', 'RESERVED', 'LOST', 'MAINTENANCE']).optional(),
  conditionStatus: z.enum(['GOOD', 'DAMAGED', 'LOST']).optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const copyListQuerySchema = z.object({
  bookId: optionalQueryString,
  availabilityStatus: optionalQueryEnum(['AVAILABLE', 'BORROWED', 'RESERVED', 'LOST', 'MAINTENANCE'] as const),
  conditionStatus: optionalQueryEnum(['GOOD', 'DAMAGED', 'LOST'] as const),
  keyword: optionalQueryString,
  includeDeleted: optionalQueryBoolean,
  page: optionalPositiveInt(),
  limit: optionalPositiveInt(100),
});
