import type { CategoryInput, Category as CategoryDto } from '@bt/shared';
import type { Category } from '../../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';
import { imageUrl, replaceImage } from '../../lib/storage.ts';
import { HttpError, notFound } from '../../utils/http-error.ts';
import { nameKey } from '../../utils/name-key.ts';
import { lockBusiness } from '../business/service.ts';

export const toCategory = (c: Category): CategoryDto => ({
  id: c.id,
  name: c.name,
  imageUrl: imageUrl(c.imagePath),
  createdAt: c.createdAt.toISOString(),
});

export async function listCategories(businessId: string) {
  const rows = await prisma.category.findMany({
    where: { businessId, archivedAt: null },
    orderBy: { createdAt: 'asc' },
  });
  return rows.map(toCategory);
}

export async function createCategory(businessId: string, input: CategoryInput) {
  const category = await prisma.$transaction(async (tx) => {
    const { maxCategories } = await lockBusiness(tx, businessId);
    const count = await tx.category.count({ where: { businessId, archivedAt: null } });
    if (count >= maxCategories) {
      throw new HttpError(422, `You can have up to ${maxCategories} categories. Delete one to add another.`, 'limit_reached');
    }
    return tx.category.create({ data: { businessId, name: input.name, nameKey: nameKey(input.name) } });
  });
  return toCategory(category);
}

export async function renameCategory(businessId: string, id: string, input: CategoryInput) {
  const category = await prisma.category.update({
    where: { id, businessId, archivedAt: null },
    data: { name: input.name, nameKey: nameKey(input.name) },
  });
  return toCategory(category);
}

/** Archive, not delete: past sales of these items stay in the history. */
export async function archiveCategory(businessId: string, id: string) {
  const archivedAt = new Date();
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.category.updateMany({ where: { id, businessId, archivedAt: null }, data: { archivedAt } });
    if (!count) throw notFound('Category');
    await tx.item.updateMany({ where: { categoryId: id, archivedAt: null }, data: { archivedAt } });
  });
}

export async function setCategoryImage(businessId: string, id: string, file: File) {
  const category = await prisma.category.findFirst({ where: { id, businessId, archivedAt: null } });
  if (!category) throw notFound('Category');
  return replaceImage(businessId, file, category.imagePath, async (imagePath) =>
    toCategory(await prisma.category.update({ where: { id }, data: { imagePath } })),
  );
}
