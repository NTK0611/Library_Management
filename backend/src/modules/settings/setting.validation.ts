import { z } from 'zod';

export const updateSettingSchema = z.object({
  value: z.union([
    z.string().trim().min(1),
    z.number(),
    z.boolean(),
    z.record(z.string(), z.unknown()),
    z.array(z.unknown()),
  ]),
  description: z.string().max(500).optional(),
});
