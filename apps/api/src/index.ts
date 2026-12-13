import { app } from './app.ts';
import { env } from './config/env.ts';
import { ensureBucket } from './lib/storage.ts';

await ensureBucket();
app.listen({ port: env.PORT, hostname: '0.0.0.0' });
console.log(`API listening on http://localhost:${env.PORT}`);
