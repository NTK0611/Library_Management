import { z } from 'zod';

export const createBookSchema = z.object({
  isbn: z.string().min(10).max(20),
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  publisher: z.string().optional(),
  publishYear: z.coerce.number().min(1000).max(new Date().getFullYear()).optional(),
  language: z.string().default('Tiếng Việt'),
  pages: z.coerce.number().min(1).optional(),
  categoryIds: z.array(z.string().uuid()).min(1),
  authorIds: z.array(z.string().uuid()).min(1),
});

export const updateBookSchema = createBookSchema.partial();

