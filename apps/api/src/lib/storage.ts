import { IMAGE_MAX_BYTES, IMAGE_TYPES } from '@bt/shared';
import { env } from '../config/env.ts';
import { HttpError } from '../utils/http-error.ts';
import { detectImageType } from '../utils/image-type.ts';
import { supabase } from './supabase.ts';

const BUCKET = 'media';

/** Creates the public image bucket on first start, so there is no manual dashboard step. */
export async function ensureBucket() {
  const { error } = await supabase.storage.getBucket(BUCKET);
  if (!error) return;
  const { error: createError } = await supabase.storage.createBucket(BUCKET, {
    public: true,
    fileSizeLimit: IMAGE_MAX_BYTES,
    allowedMimeTypes: [...IMAGE_TYPES],
  });
  if (createError) throw createError;
}

export const imageUrl = (path: string | null) =>
  path ? `${env.SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}` : null;

async function upload(businessId: string, file: File) {
  if (file.size > IMAGE_MAX_BYTES) throw new HttpError(413, 'Image must be 5 MB or smaller', 'image_too_large');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) throw new HttpError(415, 'Use a JPEG, PNG or WebP image', 'image_type');

  // A new name per upload, so cached copies of the old image can never be served for the new one.
  const path = `${businessId}/${crypto.randomUUID()}.${type.split('/')[1]}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType: type, cacheControl: '31536000' });
  if (error) throw error;
  return path;
}

async function remove(path: string | null) {
  if (!path) return;
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  // A leftover file only costs storage, so the request still succeeds.
  if (error) console.error(`Could not delete image ${path}: ${error.message}`);
}

/** Uploads the new image, saves its path via `save`, then deletes the old one. */
export async function replaceImage<T>(
  businessId: string,
  file: File,
  oldPath: string | null,
  save: (path: string) => Promise<T>,
): Promise<T> {
  const path = await upload(businessId, file);
  let result: T;
  try {
    result = await save(path);
  } catch (error) {
    await remove(path);
    throw error;
  }
  await remove(oldPath);
  return result;
}
