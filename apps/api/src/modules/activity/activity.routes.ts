import { Elysia } from 'elysia';
import { auth } from '../../plugins/auth.ts';
import { movementsQuery, salesQuery } from './activity.schema.ts';
import { listMovements, salesByDay } from './activity.service.ts';

export const activityRoutes = new Elysia({ name: 'routes:activity' })
  .use(auth)
  .get('/movements', ({ business, query }) => listMovements(business.id, query), { query: movementsQuery })
  .get('/sales', ({ business, query }) => salesByDay(business.id, query), { query: salesQuery });
