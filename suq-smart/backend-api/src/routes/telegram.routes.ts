import { Hono } from 'hono';
import type { AppEnv } from '../types/env';
import { sendTelegramReportHandler, telegramWebhookHandler } from '../controllers/telegram.controller';

export const telegramRoutes = new Hono<AppEnv>();

telegramRoutes.post('/webhook', telegramWebhookHandler);
telegramRoutes.post('/send-report', sendTelegramReportHandler);
