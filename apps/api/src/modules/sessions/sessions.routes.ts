import { Elysia } from 'elysia';
import { z } from 'zod';
import { auth } from '../../plugins/auth.ts';
import { idParams } from '../../utils/validation.ts';
import { currentSession, endSession, getSession, listSessions, startSession } from './sessions.service.ts';

/** Daily sessions: start and end the trading day, and the history of ended ones. */
export const sessionsRoutes = new Elysia({ name: 'routes:sessions' })
  .use(auth)
  .get('/sessions/current', ({ business }) => currentSession(business.id))
  .post('/sessions', async ({ business, set }) => {
    const session = await startSession(business);
    set.status = 201;
    return session;
  })
  .post('/sessions/current/end', ({ business }) => endSession(business))
  .get('/sessions', ({ business, query }) => listSessions(business.id, query.cursor), {
    query: z.object({ cursor: z.uuid().optional() }),
  })
  .get('/sessions/:id', ({ business, params }) => getSession(business.id, params.id), { params: idParams });
