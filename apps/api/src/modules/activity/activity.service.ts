import type { MovementPage, SalesDay } from '@bt/shared';
import { prisma } from '../../lib/prisma.ts';
import { toMovement } from './activity.mapper.ts';
import type { MovementsQuery, SalesQuery } from './activity.schema.ts';

/** Stock history, newest first, one page at a time. Archived items are included so history is kept. */
export async function listMovements(businessId: string, query: MovementsQuery): Promise<MovementPage> {
  const rows = await prisma.stockMovement.findMany({
    where: {
      businessId,
      ...(query.itemId ? { itemId: query.itemId } : {}),
      createdAt: { gte: query.from ? new Date(query.from) : undefined, lt: query.to ? new Date(query.to) : undefined },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: query.limit + 1,
    ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    include: {
      item: { select: { id: true, name: true, imagePath: true } },
      bill: { select: { number: true, paidCash: true, paidUpi: true } },
    },
  });
  const page = rows.slice(0, query.limit);
  return {
    movements: page.map(toMovement),
    nextCursor: rows.length > query.limit ? (page.at(-1)?.id ?? null) : null,
  };
}

/**
 * Units and revenue per day, in the caller's time zone: for `from`..`to` when given,
 * otherwise for the last `days` days (today included).
 * Days without sales come back as zeros, so the chart has one bar per day.
 */
export function salesByDay(businessId: string, { days, from, to, tz }: SalesQuery) {
  return prisma.$queryRaw<SalesDay[]>`
    WITH days AS (
      SELECT g::date AS day
      FROM generate_series(
        COALESCE(${from ?? null}::date, (now() AT TIME ZONE ${tz})::date - (${days}::int - 1)),
        COALESCE(${to ?? null}::date, (now() AT TIME ZONE ${tz})::date),
        interval '1 day'
      ) AS g
    )
    SELECT to_char(days.day, 'YYYY-MM-DD') AS day,
           COALESCE(SUM(-m.quantity), 0)::int AS units,
           COALESCE(SUM(-m.quantity * m.unit_price), 0)::float8 AS revenue
    FROM days
    LEFT JOIN stock_movements m
      ON m.business_id = ${businessId}::uuid
     AND m.type = 'sale'
     AND (m.created_at AT TIME ZONE ${tz})::date = days.day
    GROUP BY days.day
    ORDER BY days.day`;
}
