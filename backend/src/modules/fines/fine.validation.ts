import { z } from 'zod';

export const fineListSchema = z.object({
  userId: z.string().uuid().optional(),
  isPaid: z.enum(['true', 'false']).optional(),
  reason: z.enum(['OVERDUE', 'DAMAGED', 'LOST']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(12),
});

