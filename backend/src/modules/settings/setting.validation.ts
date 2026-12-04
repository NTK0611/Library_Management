import { z } from 'zod';

export const updateSettingSchema = z.object({
  value: z.union([z.string().min(1), z.number(), z.boolean()]),
  description: z.string().max(500).optional(),
});
