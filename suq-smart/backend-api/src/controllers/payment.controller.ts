import type { AppContext } from '../types/env';
import { AppError } from '../middleware/errorHandler';
import { parseJsonBody, requireAuthenticatedShop } from '../middleware/session';
import { receiverSettingsSchema, smsWebhookBodySchema, verifyTxnBodySchema } from '../schemas/payment.schema';
import {
  getOrUpdateReceiverSettings,
  ingestAutoSmsWebhook,
  listUnmatchedIncomingPayments,
  verifyAndClaimTransaction,
} from '../services/paymentVerifier.service';

export async function postVerifyTransactionController(c: AppContext) {
  const { shop } = await requireAuthenticatedShop(c);
  const raw = await parseJsonBody(c);
  const input = verifyTxnBodySchema.parse(raw);
  const verification = await verifyAndClaimTransaction(c.env.DATABASE_URL, shop.id, input);
  return c.json({ ok: true, verification });
}

export async function getIncomingSmsController(c: AppContext) {
  const { shop } = await requireAuthenticatedShop(c);
  const incoming = await listUnmatchedIncomingPayments(c.env.DATABASE_URL, shop.id);
  return c.json({ ok: true, incoming });
}

export async function postSmsWebhookController(c: AppContext) {
  const rawText = await c.req.text();
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new AppError(400, 'INVALID_JSON', 'Webhook body must be valid JSON');
  }
  const input = smsWebhookBodySchema.parse(parsedJson);
  const sig = c.req.header('x-suq-signature');
  const result = await ingestAutoSmsWebhook(c.env.DATABASE_URL, sig, rawText, input);
  return c.json({ ok: true, ...result });
}

export async function getReceiverSettingsController(c: AppContext) {
  const { shop } = await requireAuthenticatedShop(c, 'owner');
  const settings = await getOrUpdateReceiverSettings(c.env.DATABASE_URL, shop.id);
  return c.json({ ok: true, settings });
}

export async function postReceiverSettingsController(c: AppContext) {
  const { shop } = await requireAuthenticatedShop(c, 'owner');
  const raw = await parseJsonBody(c);
  const patch = receiverSettingsSchema.parse(raw);
  const settings = await getOrUpdateReceiverSettings(c.env.DATABASE_URL, shop.id, patch);
  return c.json({ ok: true, settings });
}
