import { z } from 'zod';

export const createBorrowSchema = z.object({
  borrowerId: z.string().uuid(),
  copyIds: z.array(z.string().uuid()).min(1).max(10),
});

export const returnBorrowSchema = z.object({
  details: z.array(z.object({
    copyId: z.string().uuid(),
    conditionStatus: z.enum(['GOOD', 'DAMAGED', 'LOST']),
    damageFineAmount: z.coerce.number().min(0).optional(),
    lostFineAmount: z.coerce.number().min(0).optional(),
  })).min(1),
});

export const renewSchema = z.object({
  detailId: z.string().uuid(),
});

