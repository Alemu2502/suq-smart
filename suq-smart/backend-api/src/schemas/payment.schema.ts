import { z } from 'zod';

export const verifyTxnBodySchema = z.object({
  provider: z.string().trim().min(2).max(40),
  txnRef: z.string().trim().min(6).max(64),
  expectedAmount: z.number().positive(),
  allowPartial: z.boolean().default(true),
  smsText: z.string().trim().max(1000).optional(),
});

export const smsWebhookBodySchema = z.object({
  shopId: z.string().uuid(),
  sender: z.string().trim().min(2).max(32),
  body: z.string().trim().min(10).max(1000),
  receivedAt: z.string().datetime({ offset: true }).optional(),
});

export const receiverSettingsSchema = z.object({
  cbeAccount: z.string().trim().regex(/^\d{10,16}$/, 'CBE account must be 10–16 digits').optional().nullable(),
  cbeAccountName: z.string().trim().min(2).max(150).optional().nullable(),
  rotateWebhookSecret: z.boolean().optional(),
});

export type VerifyTxnInput = z.infer<typeof verifyTxnBodySchema>;
export type SmsWebhookInput = z.infer<typeof smsWebhookBodySchema>;
export type ReceiverSettingsInput = z.infer<typeof receiverSettingsSchema>;
