import type { ItemInput, ItemUpdateInput, Item as ItemDto, StockChangeInput } from '@bt/shared';
import type { Item } from '../../../generated/prisma/client.ts';
import { prisma, type Tx } from '../../lib/prisma.ts';
import { imageUrl, replaceImage } from '../../lib/storage.ts';
import { HttpError, notFound } from '../../utils/http-error.ts';
import { nameKey } from '../../utils/name-key.ts';
import { lockBusiness } from '../business/service.ts';

export const toItem = (i: Item): ItemDto => ({
  id: i.id,
  categoryId: i.categoryId,
  name: i.name,
  imageUrl: imageUrl(i.imagePath),
  price: i.price.toNumber(),
  stock: i.stock,
  lowStockThreshold: i.lowStockThreshold,
  createdAt: i.createdAt.toISOString(),
});

/** Call with the business row already locked (lockBusiness), so the count cannot change underneath. */
async function assertCategoryHasRoom(tx: Tx, businessId: string, categoryId: string, max: number) {
  const category = await tx.category.findFirst({
    where: { id: categoryId, businessId, archivedAt: null },
    select: { id: true },
  });
  if (!category) throw notFound('Category');
  const count = await tx.item.count({ where: { categoryId, archivedAt: null } });
  if (count >= max) {
    throw new HttpError(422, `A category can hold up to ${max} items. Delete one or use another category.`, 'limit_reached');
  }
}

/** Every active item at once: the caps keep this at most 20 × 50 rows, so the app filters locally. */
export async function listItems(businessId: string) {
  const rows = await prisma.item.findMany({
    where: { businessId, archivedAt: null },
    orderBy: { name: 'asc' },
  });
  return rows.map(toItem);
}

export async function createItem(businessId: string, input: ItemInput) {
  const item = await prisma.$transaction(async (tx) => {
    const { maxItemsPerCategory } = await lockBusiness(tx, businessId);
    await assertCategoryHasRoom(tx, businessId, input.categoryId, maxItemsPerCategory);
    return tx.item.create({ data: { ...input, businessId, nameKey: nameKey(input.name) } });
  });
  return toItem(item);
}

export async function updateItem(businessId: string, id: string, input: ItemUpdateInput) {
  const item = await prisma.$transaction(async (tx) => {
    const current = await tx.item.findFirst({ where: { id, businessId, archivedAt: null } });
    if (!current) throw notFound('Item');
    if (input.categoryId && input.categoryId !== current.categoryId) {
      const { maxItemsPerCategory } = await lockBusiness(tx, businessId);
      await assertCategoryHasRoom(tx, businessId, input.categoryId, maxItemsPerCategory);
    }
    return tx.item.update({
      where: { id: current.id },
      data: { ...input, ...(input.name ? { nameKey: nameKey(input.name) } : {}) },
    });
  });
  return toItem(item);
}

/** Archive, not delete: past sales of this item stay in the history. */
export async function archiveItem(businessId: string, id: string) {
  const { count } = await prisma.item.updateMany({
    where: { id, businessId, archivedAt: null },
    data: { archivedAt: new Date() },
  });
  if (!count) throw notFound('Item');
}

export async function setItemImage(businessId: string, id: string, file: File) {
  const item = await prisma.item.findFirst({ where: { id, businessId, archivedAt: null } });
  if (!item) throw notFound('Item');
  return replaceImage(businessId, file, item.imagePath, async (imagePath) =>
    toItem(await prisma.item.update({ where: { id: item.id }, data: { imagePath } })),
  );
}

/** Sell, restock or set an exact count, and record the movement in the same transaction. */
export async function changeStock(businessId: string, id: string, input: StockChangeInput) {
  const item = await prisma.$transaction(async (tx) => {
    // Row lock: two sales at the same moment are applied one after the other.
    const [row] = await tx.$queryRaw<{ stock: number }[]>`
      SELECT stock FROM items
      WHERE id = ${id}::uuid AND business_id = ${businessId}::uuid AND archived_at IS NULL
      FOR UPDATE`;
    if (!row) throw notFound('Item');

    const delta =
      input.type === 'sale' ? -input.quantity : input.type === 'restock' ? input.quantity : input.quantity - row.stock;
    if (row.stock + delta < 0) {
      throw new HttpError(
        409,
        row.stock === 0 ? 'This item is sold out' : `Only ${row.stock} left in stock`,
        'insufficient_stock',
      );
    }

    const updated = await tx.item.update({ where: { id }, data: { stock: { increment: delta } } });
    if (delta !== 0) {
      await tx.stockMovement.create({
        data: {
          businessId,
          itemId: updated.id,
          type: input.type,
          quantity: delta,
          unitPrice: input.type === 'sale' ? updated.price : null,
          stockAfter: updated.stock,
        },
      });
    }
    return updated;
  });
  return toItem(item);
}
