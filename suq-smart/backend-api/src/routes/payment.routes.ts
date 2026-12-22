import { Hono } from 'hono';
import type { AppEnv } from '../types/env';
import {
  getIncomingSmsController,
  getReceiverSettingsController,
  postReceiverSettingsController,
  postSmsWebhookController,
  postVerifyTransactionController,
} from '../controllers/payment.controller';

export const paymentRoutes = new Hono<AppEnv>();

paymentRoutes.post('/verify-tx', postVerifyTransactionController);
paymentRoutes.get('/incoming', getIncomingSmsController);
paymentRoutes.post('/sms-webhook', postSmsWebhookController);
paymentRoutes.get('/settings', getReceiverSettingsController);
paymentRoutes.post('/settings', postReceiverSettingsController);
