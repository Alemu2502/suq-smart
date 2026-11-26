import { Hono } from 'hono';
import type { AppEnv } from '../types/env';
import { getHealthController } from '../controllers/health.controller';

export const healthRoutes = new Hono<AppEnv>();

healthRoutes.get('/', getHealthController);
