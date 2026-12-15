import type { Bill, BillInput } from '@bt/shared';
import { Prisma } from '../../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';
import { HttpError, notFound } from '../../utils/http-error.ts';
import { lockBusiness } from '../business/business.service.ts';
import { assertSessionOpen } from '../sessions/sessions.service.ts';
import { toBill } from './bills.mapper.ts';
import { MAX_TOTAL_PAISE, splitPayment, toRupees } from './bills.payment.ts';

/** Sells every line, records the payment and numbers the bill, all or nothing. */
export async function createBill(businessId: string, input: BillInput, requireSession = false): Promise<Bill> {
  return prisma.$transaction(
    async (tx) => {
      // One bill at a time per business, so bill numbers never clash.
      await lockBusiness(tx, businessId);
      if (requireSession) await assertSessionOpen(tx, businessId);

      const ids = input.lines.map((l) => l.itemId);
      // Same row locks as changeStock: a sale elsewhere waits until this bill is done.
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM items
        WHERE id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))})
          AND business_id = ${businessId}::uuid AND archived_at IS NULL
        ORDER BY id FOR UPDATE`;
      if (locked.length !== ids.length) throw notFound('Item');
      const items = new Map((await tx.item.findMany({ where: { id: { in: ids } } })).map((i) => [i.id, i]));

      let totalPaise = 0;
      for (const line of input.lines) {
        const item = items.get(line.itemId)!;
        if (item.stock < line.quantity) {
          throw new HttpError(
            409,
            item.stock === 0 ? `${item.name} is sold out` : `Only ${item.stock} ${item.name} left in stock`,
            'insufficient_stock',
          );
        }
        totalPaise += item.price.mul(100).toNumber() * line.quantity;
      }
      if (totalPaise > MAX_TOTAL_PAISE) throw new HttpError(422, 'This bill is too large', 'bill_too_large');
      const paid = splitPayment(totalPaise, input.payment);

      const last = await tx.bill.aggregate({ where: { businessId }, _max: { number: true } });
      const bill = await tx.bill.create({
        data: {
          businessId,
          number: (last._max.number ?? 0) + 1,
          total: toRupees(totalPaise),
          paidCash: toRupees(paid.cash),
          paidUpi: toRupees(paid.upi),
        },
      });

      for (const line of input.lines) {
        await tx.item.update({ where: { id: line.itemId }, data: { stock: { decrement: line.quantity } } });
      }
      await tx.stockMovement.createMany({
        data: input.lines.map((line) => {
          const item = items.get(line.itemId)!;
          return {
            businessId,
            itemId: item.id,
            billId: bill.id,
            type: 'sale' as const,
            quantity: -line.quantity,
            unitPrice: item.price,
            // The row is locked, so this is exactly the stock after the update above.
            stockAfter: item.stock - line.quantity,
          };
        }),
      });

      return toBill(
        bill,
        input.lines.map((line) => {
          const item = items.get(line.itemId)!;
          return { itemId: item.id, name: item.name, quantity: line.quantity, unitPrice: item.price.toNumber() };
        }),
      );
    },
    // A big bill is a few dozen statements over the network; the 5 s default is tight for that.
    { timeout: 15_000 },
  );
}
