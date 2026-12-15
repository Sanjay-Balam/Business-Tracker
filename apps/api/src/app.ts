import { Elysia } from 'elysia';
import { activityRoutes } from './modules/activity/activity.routes.ts';
import { billsRoutes } from './modules/bills/bills.routes.ts';
import { businessRoutes } from './modules/business/business.routes.ts';
import { categoriesRoutes } from './modules/categories/categories.routes.ts';
import { itemsRoutes } from './modules/items/items.routes.ts';
import { sessionsRoutes } from './modules/sessions/sessions.routes.ts';
import { errorHandler } from './plugins/error-handler.ts';

// Images are resized on the phone before upload; 6 MB leaves room for the 5 MB image limit.
export const app = new Elysia({ serve: { maxRequestBodySize: 6 * 1024 * 1024 } })
  .use(errorHandler)
  .get('/health', () => ({ ok: true }))
  .use(businessRoutes)
  .use(categoriesRoutes)
  .use(itemsRoutes)
  .use(billsRoutes)
  .use(activityRoutes)
  .use(sessionsRoutes);
