import { Elysia } from 'elysia';
import { supabase } from '../lib/supabase.ts';
import { hasAccess } from '../modules/business/business.access.ts';
import { findOrCreateBusiness } from '../modules/business/business.service.ts';
import { HttpError } from '../utils/http-error.ts';

/**
 * Verifies the Supabase sign-in token and loads the caller's business, refusing businesses that are turned off.
 * Every route behind this plugin gets `business`, and must scope its queries to `business.id`.
 */
export const auth = new Elysia({ name: 'auth' }).resolve({ as: 'scoped' }, async ({ headers }) => {
  const token = headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) throw new HttpError(401, 'Please sign in', 'unauthorized');

  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data) throw new HttpError(401, 'Your session has expired. Please sign in again.', 'unauthorized');

  const business = await findOrCreateBusiness(data.claims);
  // Read on every request, so turning a business off takes effect immediately.
  if (!hasAccess(business)) {
    throw new HttpError(403, 'This account is not active. Please contact support.', 'account_inactive');
  }
  return { business };
});
