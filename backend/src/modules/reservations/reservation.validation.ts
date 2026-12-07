import { z } from 'zod';

export const createReservationSchema = z.object({
  bookId: z.string().uuid(),
});

export const reservationListSchema = z.object({
  userId: z.string().uuid().optional(),
  bookId: z.string().uuid().optional(),
  status: z.enum(['PENDING', 'READY', 'FULFILLED', 'CANCELLED', 'EXPIRED']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(12),
});

