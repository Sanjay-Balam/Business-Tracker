import { businessProfileSchema } from '@bt/shared';
import { Elysia } from 'elysia';
import { auth } from '../../plugins/auth.ts';
import { imageBody } from '../../utils/validation.ts';
import { toBusiness } from './business.mapper.ts';
import { setLogo, updateProfile } from './business.service.ts';

/** The signed-in owner's business profile: /me */
export const businessRoutes = new Elysia({ name: 'routes:business' })
  .use(auth)
  .get('/me', ({ business }) => toBusiness(business))
  .patch('/me', ({ business, body }) => updateProfile(business, body), { body: businessProfileSchema })
  .put('/me/logo', ({ business, body }) => setLogo(business, body.file), { body: imageBody });
