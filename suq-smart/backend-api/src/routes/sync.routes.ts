import { Hono } from 'hono';
import type { AppEnv } from '../types/env';
import { postSyncPushController } from '../controllers/sync.controller';

export const syncRoutes = new Hono<AppEnv>();

syncRoutes.post('/push', postSyncPushController);
