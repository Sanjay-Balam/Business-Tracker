import { Elysia } from 'elysia';
import { auth } from '../../plugins/auth.ts';
import { movementsQuery, salesQuery } from './model.ts';
import { listMovements, salesByDay } from './service.ts';

export const activityModule = new Elysia({ name: 'module:activity' })
  .use(auth)
  .get('/movements', ({ business, query }) => listMovements(business.id, query), { query: movementsQuery })
  .get('/sales', ({ business, query }) => salesByDay(business.id, query), { query: salesQuery });
