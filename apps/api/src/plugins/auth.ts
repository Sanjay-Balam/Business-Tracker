import { Elysia } from 'elysia';
import { supabase } from '../lib/supabase.ts';
import { findOrCreateBusiness } from '../modules/business/business.service.ts';
import { HttpError } from '../utils/http-error.ts';

/**
 * Verifies the Supabase sign-in token and loads the caller's business.
 * Every route behind this plugin gets `business`, and must scope its queries to `business.id`.
 */
export const auth = new Elysia({ name: 'auth' }).resolve({ as: 'scoped' }, async ({ headers }) => {
  const token = headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) throw new HttpError(401, 'Please sign in', 'unauthorized');

  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data) throw new HttpError(401, 'Your session has expired. Please sign in again.', 'unauthorized');

  return { business: await findOrCreateBusiness(data.claims) };
});
