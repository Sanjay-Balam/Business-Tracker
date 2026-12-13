import { z } from 'zod';

const isTimeZone = (tz: string) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

export const movementsQuery = z.object({
  itemId: z.uuid().optional(),
  cursor: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
export type MovementsQuery = z.infer<typeof movementsQuery>;

export const salesQuery = z.object({
  days: z.coerce.number().int().min(1).max(90).default(7),
  tz: z.string().refine(isTimeZone, 'Unknown time zone').default('UTC'),
});
export type SalesQuery = z.infer<typeof salesQuery>;
