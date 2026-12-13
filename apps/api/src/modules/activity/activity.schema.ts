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
  /** Only movements at or after this instant (the phone sends the start of the first day). */
  from: z.iso.datetime({ offset: true }).optional(),
  /** Only movements before this instant (the start of the day after the last day). */
  to: z.iso.datetime({ offset: true }).optional(),
});
export type MovementsQuery = z.infer<typeof movementsQuery>;

const MAX_RANGE_DAYS = 731; // two years of daily rows
const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

/** Either the last `days` days, or the calendar days `from`..`to` (both included, in `tz`). */
export const salesQuery = z
  .object({
    days: z.coerce.number().int().min(1).max(90).default(7),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    tz: z.string().refine(isTimeZone, 'Unknown time zone').default('UTC'),
  })
  .refine((q) => !q.from === !q.to, 'Send both from and to, or neither')
  .refine(
    (q) => !q.from || !q.to || (q.from <= q.to && daysBetween(q.from, q.to) < MAX_RANGE_DAYS),
    'Pick a date range of up to 2 years, with the start before the end',
  );
export type SalesQuery = z.infer<typeof salesQuery>;
