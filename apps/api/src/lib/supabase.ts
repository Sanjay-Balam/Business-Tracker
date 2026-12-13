import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.ts';

/** Server-only client (secret key). Used to verify sign-in tokens and to manage image storage. */
export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
