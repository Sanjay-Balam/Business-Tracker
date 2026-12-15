import { itemInputSchema, itemUpdateSchema, stockChangeSchema } from '@bt/shared';
import { Elysia } from 'elysia';
import { auth } from '../../plugins/auth.ts';
import { idParams, imageBody } from '../../utils/validation.ts';
import { archiveItem, changeStock, createItem, listItems, setItemImage, updateItem } from './items.service.ts';

export const itemsRoutes = new Elysia({ name: 'routes:items' })
  .use(auth)
  .get('/items', ({ business }) => listItems(business.id))
  .post(
    '/items',
    async ({ business, body, set }) => {
      const item = await createItem(business.id, body);
      set.status = 201;
      return item;
    },
    { body: itemInputSchema },
  )
  .patch('/items/:id', ({ business, params, body }) => updateItem(business.id, params.id, body), {
    params: idParams,
    body: itemUpdateSchema,
  })
  .delete(
    '/items/:id',
    async ({ business, params }) => {
      await archiveItem(business.id, params.id);
      return { ok: true };
    },
    { params: idParams },
  )
  .put('/items/:id/image', ({ business, params, body }) => setItemImage(business.id, params.id, body.file), {
    params: idParams,
    body: imageBody,
  })
  .post('/items/:id/stock', ({ business, params, body }) => changeStock(business.id, params.id, body, business.sessionsEnabled), {
    params: idParams,
    body: stockChangeSchema,
  });
