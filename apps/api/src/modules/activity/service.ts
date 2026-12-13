import type { Movement, MovementPage, SalesDay } from '@bt/shared';
import type { Item, StockMovement } from '../../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';
import { imageUrl } from '../../lib/storage.ts';
import type { MovementsQuery, SalesQuery } from './model.ts';

export const toMovement = (m: StockMovement & { item: Pick<Item, 'id' | 'name' | 'imagePath'> }): Movement => ({
  id: m.id,
  type: m.type,
  quantity: m.quantity,
  unitPrice: m.unitPrice?.toNumber() ?? null,
  stockAfter: m.stockAfter,
  createdAt: m.createdAt.toISOString(),
  item: { id: m.item.id, name: m.item.name, imageUrl: imageUrl(m.item.imagePath) },
});

/** Stock history, newest first, one page at a time. Archived items are included so history is kept. */
export async function listMovements(businessId: string, query: MovementsQuery): Promise<MovementPage> {
  const rows = await prisma.stockMovement.findMany({
    where: { businessId, ...(query.itemId ? { itemId: query.itemId } : {}) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: query.limit + 1,
    ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    include: { item: { select: { id: true, name: true, imagePath: true } } },
  });
  const page = rows.slice(0, query.limit);
  return {
    movements: page.map(toMovement),
    nextCursor: rows.length > query.limit ? (page.at(-1)?.id ?? null) : null,
  };
}

/**
 * Units and revenue per day for the last `days` days (today included), in the caller's time zone.
 * Days without sales come back as zeros, so the chart always has `days` bars.
 */
export function salesByDay(businessId: string, { days, tz }: SalesQuery) {
  return prisma.$queryRaw<SalesDay[]>`
    WITH days AS (
      SELECT (now() AT TIME ZONE ${tz})::date - g AS day
      FROM generate_series(0, ${days}::int - 1) AS g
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
