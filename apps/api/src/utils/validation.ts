import { t } from 'elysia';
import { z } from 'zod';

/** `:id` route params. Rejecting non-UUIDs here keeps bad ids from reaching the database. */
export const idParams = z.object({ id: z.uuid('Invalid id') });

/** Multipart body with one image file; type and size are checked in lib/storage.ts. */
export const imageBody = t.Object({ file: t.File() });
