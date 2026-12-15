import type { Business } from '../../../generated/prisma/client.ts';

/** False when the admin turned the business off, or its end date (active_until) has passed. */
export const hasAccess = (b: Pick<Business, 'isActive' | 'activeUntil'>, now = new Date()) =>
  b.isActive && (!b.activeUntil || now < b.activeUntil);
