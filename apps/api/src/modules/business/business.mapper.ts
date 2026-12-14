import type { Business as BusinessDto } from '@bt/shared';
import type { Business, User } from '../../../generated/prisma/client.ts';
import { imageUrl } from '../../lib/storage.ts';

export const toBusiness = (b: Business & { owner: User }): BusinessDto => ({
  id: b.id,
  name: b.name,
  phone: b.phone,
  email: b.owner.email,
  logoUrl: imageUrl(b.logoPath),
  currency: b.currency,
  printReceipts: b.printReceipts,
  limits: { maxCategories: b.maxCategories, maxItemsPerCategory: b.maxItemsPerCategory },
});
