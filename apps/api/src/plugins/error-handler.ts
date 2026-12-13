import type { ApiError } from '@bt/shared';
import { Elysia, ValidationError } from 'elysia';
import { Prisma } from '../../generated/prisma/client.ts';
import { HttpError } from '../utils/http-error.ts';

/** Turns anything thrown in a route into a status code and a JSON body the app can show. */
export function toErrorResponse(error: unknown, elysiaCode: string | number): { status: number; body: ApiError } {
  if (error instanceof HttpError) {
    return { status: error.status, body: { error: error.message, code: error.code } };
  }
  if (error instanceof ValidationError) {
    const first = error.all[0];
    const field = first?.path ? String(first.path).replace(/^\//, '') : '';
    const message = first?.message ?? 'Invalid request';
    return { status: 400, body: { error: field ? `${field}: ${message}` : message, code: 'validation' } };
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const model = String(error.meta?.modelName ?? '').toLowerCase();
      return {
        status: 409,
        body: { error: `A ${model || 'record'} with this name already exists`, code: 'duplicate_name' },
      };
    }
    if (error.code === 'P2025') return { status: 404, body: { error: 'Not found', code: 'not_found' } };
  }
  if (elysiaCode === 'NOT_FOUND') return { status: 404, body: { error: 'Not found', code: 'not_found' } };
  if (elysiaCode === 'PARSE') return { status: 400, body: { error: 'Malformed request body', code: 'parse' } };

  console.error(error);
  return { status: 500, body: { error: 'Something went wrong. Please try again.', code: 'internal' } };
}

export const errorHandler = new Elysia({ name: 'error-handler' }).onError({ as: 'global' }, ({ error, code, set }) => {
  const { status, body } = toErrorResponse(error, code);
  set.status = status;
  return body;
});
