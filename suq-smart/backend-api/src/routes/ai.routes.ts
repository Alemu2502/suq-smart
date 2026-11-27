import { Hono } from 'hono';
import type { AppEnv } from '../types/env';
import { scanLedgerHandler } from '../controllers/ai.controller';

export const aiRoutes = new Hono<AppEnv>();

aiRoutes.post('/scan-ledger', scanLedgerHandler);
