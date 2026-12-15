import { billInputSchema } from '@bt/shared';
import { Elysia } from 'elysia';
import { auth } from '../../plugins/auth.ts';
import { createBill } from './bills.service.ts';

export const billsRoutes = new Elysia({ name: 'routes:bills' }).use(auth).post(
  '/bills',
  async ({ business, body, set }) => {
    const bill = await createBill(business.id, body, business.sessionsEnabled);
    set.status = 201;
    return bill;
  },
  { body: billInputSchema },
);
