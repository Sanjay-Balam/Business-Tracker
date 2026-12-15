import type { DaySessionDetail, DaySessionPage } from '@bt/shared';
import { type Business, Prisma } from '../../../generated/prisma/client.ts';
import { prisma, type Tx } from '../../lib/prisma.ts';
import { HttpError, notFound } from '../../utils/http-error.ts';
import { lockBusiness } from '../business/business.service.ts';
import { toSession, toSessionDetail } from './sessions.mapper.ts';
import { totalsByItem } from './sessions.summary.ts';

const PAGE_SIZE = 10;

/**
 * With daily sessions on, stock changes need an open session.
 * Call inside the change's transaction, after its locks, so it sees a session that just ended.
 */
export async function assertSessionOpen(tx: Tx, businessId: string) {
  const open = await tx.daySession.findFirst({ where: { businessId, closedAt: null }, select: { id: true } });
  if (!open) throw new HttpError(409, "Start today's session first", 'no_open_session');
}

export async function currentSession(businessId: string) {
  const open = await prisma.daySession.findFirst({ where: { businessId, closedAt: null } });
  return { session: open ? toSession(open, []) : null };
}

export async function startSession(business: Business) {
  if (!business.sessionsEnabled) {
    throw new HttpError(422, 'Turn on daily sessions in Profile first', 'sessions_off');
  }
  try {
    return toSession(await prisma.daySession.create({ data: { businessId: business.id } }), []);
  } catch (error) {
    // The partial unique index allows one open session per business.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(409, 'A session is already open', 'session_open');
    }
    throw error;
  }
}

/**
 * Records every item's stock and what happened to it since the session started, then
 * (when the business clears leftovers) sets leftover stock to 0. All or nothing.
 */
export async function endSession(business: Business): Promise<DaySessionDetail> {
  const businessId = business.id;
  return prisma.$transaction(
    async (tx) => {
      // Bills take this lock too, so none can land halfway through the snapshot.
      await lockBusiness(tx, businessId);
      const open = await tx.daySession.findFirst({ where: { businessId, closedAt: null } });
      if (!open) throw new HttpError(409, 'No session is open', 'no_open_session');

      // Item row locks: a stock change waiting on one re-checks the session after this commits.
      await tx.$queryRaw`SELECT id FROM items WHERE business_id = ${businessId}::uuid AND archived_at IS NULL FOR UPDATE`;
      const items = await tx.item.findMany({ where: { businessId, archivedAt: null }, orderBy: { name: 'asc' } });
      const sums = await tx.stockMovement.groupBy({
        by: ['itemId', 'type'],
        where: { businessId, createdAt: { gte: open.openedAt } },
        _sum: { quantity: true },
      });
      const totals = totalsByItem(sums.map((s) => ({ itemId: s.itemId, type: s.type, quantity: s._sum.quantity ?? 0 })));

      const rows = items.map((i) => ({
        sessionId: open.id,
        itemId: i.id,
        name: i.name,
        price: i.price,
        ...(totals.get(i.id) ?? { sold: 0, restocked: 0, adjusted: 0 }),
        stockLeft: i.stock,
      }));
      await tx.daySessionItem.createMany({ data: rows });

      const leftovers = business.clearLeftovers ? items.filter((i) => i.stock > 0) : [];
      if (leftovers.length) {
        await tx.item.updateMany({ where: { id: { in: leftovers.map((i) => i.id) } }, data: { stock: 0 } });
        await tx.stockMovement.createMany({
          data: leftovers.map((i) => ({ businessId, itemId: i.id, type: 'clear' as const, quantity: -i.stock, stockAfter: 0 })),
        });
      }

      const closed = await tx.daySession.update({
        where: { id: open.id },
        data: { closedAt: new Date(), leftoversCleared: business.clearLeftovers },
      });
      return toSessionDetail(closed, rows);
    },
    // One row per item (up to 20 × 50) plus the clearing; the 5 s default is tight for that.
    { timeout: 15_000 },
  );
}

/** Ended sessions, newest first, one page at a time. */
export async function listSessions(businessId: string, cursor?: string): Promise<DaySessionPage> {
  const rows = await prisma.daySession.findMany({
    where: { businessId, closedAt: { not: null } },
    orderBy: [{ openedAt: 'desc' }, { id: 'desc' }],
    take: PAGE_SIZE + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    include: { items: { select: { sold: true, stockLeft: true } } },
  });
  const page = rows.slice(0, PAGE_SIZE);
  return {
    sessions: page.map((s) => toSession(s, s.items)),
    nextCursor: rows.length > PAGE_SIZE ? (page.at(-1)?.id ?? null) : null,
  };
}

export async function getSession(businessId: string, id: string) {
  const session = await prisma.daySession.findFirst({
    where: { id, businessId, closedAt: { not: null } },
    include: { items: { orderBy: { name: 'asc' } } },
  });
  if (!session) throw notFound('Session');
  return toSessionDetail(session, session.items);
}
