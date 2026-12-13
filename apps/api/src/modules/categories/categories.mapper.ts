import type { Category as CategoryDto } from '@bt/shared';
import type { Category } from '../../../generated/prisma/client.ts';
import { imageUrl } from '../../lib/storage.ts';

export const toCategory = (c: Category): CategoryDto => ({
  id: c.id,
  name: c.name,
  imageUrl: imageUrl(c.imagePath),
  createdAt: c.createdAt.toISOString(),
});
