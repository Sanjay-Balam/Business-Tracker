import type { DaySession as DaySessionDto, DaySessionDetail } from '@bt/shared';
import type { DaySession, DaySessionItem } from '../../../generated/prisma/client.ts';
import { sessionCounts } from './sessions.summary.ts';

export const toSession = (s: DaySession, items: Pick<DaySessionItem, 'sold' | 'stockLeft'>[]): DaySessionDto => ({
  id: s.id,
  openedAt: s.openedAt.toISOString(),
  closedAt: s.closedAt?.toISOString() ?? null,
  leftoversCleared: s.leftoversCleared,
  ...sessionCounts(items),
});

export const toSessionDetail = (s: DaySession, items: DaySessionItem[]): DaySessionDetail => ({
  ...toSession(s, items),
  items: items.map((i) => ({
    itemId: i.itemId,
    name: i.name,
    price: i.price.toNumber(),
    sold: i.sold,
    restocked: i.restocked,
    adjusted: i.adjusted,
    stockLeft: i.stockLeft,
  })),
});
