import { z } from 'zod';
import { optionalPositiveInt, optionalQueryString } from '../../utils/query.util';

export const createAuthorSchema = z.object({
  name: z.string().trim().min(2).max(150),
  bio: z.string().trim().max(2000).optional(),
  nationality: z.string().trim().max(100).optional(),
  birthYear: z.number().int().min(1000).max(new Date().getFullYear()).optional(),
});

export const updateAuthorSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  bio: z.string().trim().max(2000).nullable().optional(),
  nationality: z.string().trim().max(100).nullable().optional(),
  birthYear: z.number().int().min(1000).max(new Date().getFullYear()).nullable().optional(),
});

export const authorListQuerySchema = z.object({
  keyword: optionalQueryString,
  page: optionalPositiveInt(),
  limit: optionalPositiveInt(100),
});
