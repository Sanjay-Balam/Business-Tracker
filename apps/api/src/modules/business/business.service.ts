import { businessProfileSchema, type BusinessUpdateInput } from '@bt/shared';
import { type Business, Prisma } from '../../../generated/prisma/client.ts';
import { prisma, type Tx } from '../../lib/prisma.ts';
import { replaceImage } from '../../lib/storage.ts';
import { HttpError, notFound } from '../../utils/http-error.ts';
import { toBusiness } from './business.mapper.ts';

type Claims = { sub: string; email?: string; user_metadata?: Record<string, unknown> };

/**
 * The caller's business. On the first signed-in request after sign-up it does not exist yet,
 * so it is created from the details given at sign-up (stored as Supabase user metadata).
 */
export async function findOrCreateBusiness({ sub: ownerId, email, user_metadata: meta }: Claims) {
  const existing = await prisma.business.findUnique({ where: { ownerId }, include: { owner: true } });
  if (existing) return existing;

  const profile = businessProfileSchema.safeParse({ name: meta?.business_name, phone: meta?.phone });
  if (!profile.success || !email) {
    throw new HttpError(409, 'This account has no business profile. Please sign up again.', 'no_business');
  }
  // Two plain upserts (no nested write, no include) so Prisma runs each as one atomic
  // INSERT ... ON CONFLICT: the app's first screen sends several requests at once.
  const owner = await prisma.user.upsert({ where: { id: ownerId }, update: {}, create: { id: ownerId, email } });
  const business = await prisma.business.upsert({ where: { ownerId }, update: {}, create: { ownerId, ...profile.data } });
  return { ...business, owner };
}

export async function updateProfile(business: Business, { theme, ...input }: BusinessUpdateInput) {
  // A JSON column needs DbNull to store SQL NULL (reset to the default colors).
  const data = theme === undefined ? input : { ...input, theme: theme ?? Prisma.DbNull };
  return toBusiness(await prisma.business.update({ where: { id: business.id }, data, include: { owner: true } }));
}

export function setLogo(business: Business, file: File) {
  return replaceImage(business.id, file, business.logoPath, async (logoPath) =>
    toBusiness(
      await prisma.business.update({ where: { id: business.id }, data: { logoPath }, include: { owner: true } }),
    ),
  );
}

/**
 * Locks the business row for the rest of the transaction, so two requests at the same
 * moment cannot both pass a cap check. Returns the current caps.
 */
export async function lockBusiness(tx: Tx, businessId: string) {
  const [caps] = await tx.$queryRaw<{ maxCategories: number; maxItemsPerCategory: number }[]>`
    SELECT max_categories AS "maxCategories", max_items_per_category AS "maxItemsPerCategory"
    FROM businesses WHERE id = ${businessId}::uuid FOR UPDATE`;
  if (!caps) throw notFound('Business');
  return caps;
}
