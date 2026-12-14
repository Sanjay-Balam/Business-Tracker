import type { Movement } from '@bt/shared';
import type { Bill, Item, StockMovement } from '../../../generated/prisma/client.ts';
import { imageUrl } from '../../lib/storage.ts';

export const toMovement = (
  m: StockMovement & {
    item: Pick<Item, 'id' | 'name' | 'imagePath'>;
    bill: Pick<Bill, 'number' | 'paidCash' | 'paidUpi'> | null;
  },
): Movement => ({
  id: m.id,
  type: m.type,
  quantity: m.quantity,
  unitPrice: m.unitPrice?.toNumber() ?? null,
  stockAfter: m.stockAfter,
  createdAt: m.createdAt.toISOString(),
  item: { id: m.item.id, name: m.item.name, imageUrl: imageUrl(m.item.imagePath) },
  bill: m.bill && { number: m.bill.number, paidCash: m.bill.paidCash.toNumber(), paidUpi: m.bill.paidUpi.toNumber() },
});
