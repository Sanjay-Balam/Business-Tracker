import type { Business as BusinessDto } from '@bt/shared';
import type { Business } from '../../../generated/prisma/client.ts';
import { imageUrl } from '../../lib/storage.ts';

export const toBusiness = (b: Business): BusinessDto => ({
  id: b.id,
  name: b.name,
  phone: b.phone,
  email: b.email,
  logoUrl: imageUrl(b.logoPath),
  currency: b.currency,
  limits: { maxCategories: b.maxCategories, maxItemsPerCategory: b.maxItemsPerCategory },
});
