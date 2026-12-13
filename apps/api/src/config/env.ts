import { z } from 'zod';

const parsed = z
  .object({
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.string().min(1),
    SUPABASE_URL: z.url(),
    SUPABASE_SECRET_KEY: z.string().min(1),
  })
  .safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid environment (see apps/api/.env.example):\n${z.prettifyError(parsed.error)}`);
}

export const env = parsed.data;
