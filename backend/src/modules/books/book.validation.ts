import { z } from 'zod';

const bookBaseFields = {
  isbn: z.string().trim().min(10).max(20),
  title: z.string().trim().min(1).max(255),
  description: z.string().optional(),
  publisher: z.string().trim().max(150).optional(),
  publishYear: z.coerce.number().int().min(1000).max(new Date().getFullYear()).optional(),
  pages: z.coerce.number().int().min(1).optional(),
  categoryIds: z.array(z.string().uuid()).min(1),
  authorIds: z.array(z.string().uuid()).min(1),
};

export const createBookSchema = z.object({
  ...bookBaseFields,
  language: z.string().trim().min(1).max(50).default('Tiếng Việt'),
});

export const updateBookSchema = z
  .object({
    ...bookBaseFields,
    language: z.string().trim().min(1).max(50),
  })
  .partial();

