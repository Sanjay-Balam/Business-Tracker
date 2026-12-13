import type { Item as ItemDto } from '@bt/shared';
import type { Item } from '../../../generated/prisma/client.ts';
import { imageUrl } from '../../lib/storage.ts';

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
