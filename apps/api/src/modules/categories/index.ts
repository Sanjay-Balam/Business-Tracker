import { categoryInputSchema } from '@bt/shared';
import { Elysia } from 'elysia';
import { auth } from '../../plugins/auth.ts';
import { idParams, imageBody } from '../../utils/validation.ts';
import { archiveCategory, createCategory, listCategories, renameCategory, setCategoryImage } from './service.ts';

export const categoriesModule = new Elysia({ name: 'module:categories' })
  .use(auth)
  .get('/categories', ({ business }) => listCategories(business.id))
  .post(
    '/categories',
    async ({ business, body, set }) => {
      const category = await createCategory(business.id, body);
      set.status = 201;
      return category;
    },
    { body: categoryInputSchema },
  )
  .patch('/categories/:id', ({ business, params, body }) => renameCategory(business.id, params.id, body), {
    params: idParams,
    body: categoryInputSchema,
  })
  .delete(
    '/categories/:id',
    async ({ business, params }) => {
      await archiveCategory(business.id, params.id);
      return { ok: true };
    },
    { params: idParams },
  )
  .put('/categories/:id/image', ({ business, params, body }) => setCategoryImage(business.id, params.id, body.file), {
    params: idParams,
    body: imageBody,
  });
