import { type Business as BusinessDto, themeSchema } from '@bt/shared';
import type { Business, User } from '../../../generated/prisma/client.ts';
import { imageUrl } from '../../lib/storage.ts';

export const toBusiness = (b: Business & { owner: User }): BusinessDto => ({
  id: b.id,
  name: b.name,
  phone: b.phone,
  foodLicense: b.foodLicense?.trim() || null,
  email: b.owner.email,
  logoUrl: imageUrl(b.logoPath),
  currency: b.currency,
  printReceipts: b.printReceipts,
  sessionsEnabled: b.sessionsEnabled,
  clearLeftovers: b.clearLeftovers,
  // A stored value that no longer passes the rules falls back to the default look.
  theme: themeSchema.safeParse(b.theme).data ?? null,
  limits: { maxCategories: b.maxCategories, maxItemsPerCategory: b.maxItemsPerCategory },
});
