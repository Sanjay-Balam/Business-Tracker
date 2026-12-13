import { Elysia } from 'elysia';
import { activityModule } from './modules/activity/index.ts';
import { businessModule } from './modules/business/index.ts';
import { categoriesModule } from './modules/categories/index.ts';
import { itemsModule } from './modules/items/index.ts';
import { errorHandler } from './plugins/error-handler.ts';

// Images are resized on the phone before upload; 6 MB leaves room for the 5 MB image limit.
export const app = new Elysia({ serve: { maxRequestBodySize: 6 * 1024 * 1024 } })
  .use(errorHandler)
  .get('/health', () => ({ ok: true }))
  .use(businessModule)
  .use(categoriesModule)
  .use(itemsModule)
  .use(activityModule);
