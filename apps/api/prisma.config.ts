import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'src/prisma/schema.prisma',
  migrations: { path: 'src/prisma/migrations' },
  // Migrations need a session connection (DIRECT_URL); the transaction pooler in DATABASE_URL is for the running API.
  // process.env instead of env() so `prisma generate` works without any URL set.
  datasource: { url: (process.env.DIRECT_URL ?? process.env.DATABASE_URL)! },
});
