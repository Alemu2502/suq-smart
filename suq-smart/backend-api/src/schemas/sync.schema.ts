import { z } from 'zod';

const uuidSchema = z.string().uuid();

export const deviceIdSchema = z.string().trim().min(8).max(128);

export const outboxTableSchema = z.enum([
  'shops',
  'products',
  'customers',
  'sales',
  'expenses',
  'payment_verifications',
]);

export const outboxEventSchema = z.object({
  id: uuidSchema,
  tableName: outboxTableSchema,
  recordId: uuidSchema,
  operation: z.enum(['INSERT', 'UPDATE', 'DELETE']),
  payloadJson: z.string().min(2).max(65536),
  createdAt: z.string().datetime({ offset: true }).or(z.string().min(10)),
  synced: z.union([z.literal(0), z.literal(1)]).optional(),
});

export const syncPushBodySchema = z.object({
  events: z.array(outboxEventSchema).min(1).max(100),
});

export const shopPayloadSchema = z.object({
  id: uuidSchema,
  deviceId: deviceIdSchema.optional(),
  shopName: z.string().min(1).max(150),
  subCity: z.string().min(1).max(80).default('Addis Ababa'),
  ownerPhone: z.string().min(8).max(20),
  referralCode: z.string().min(3).max(20).optional(),
  tier: z.enum(['starter', 'pro']).default('starter'),
});

export const productPayloadSchema = z.object({
  id: uuidSchema,
  shopId: uuidSchema,
  barcode: z.string().max(64).optional(),
  nameAm: z.string().min(1).max(150),
  nameEn: z.string().max(150).optional(),
  unit: z.enum(['pcs', 'kg', 'liter', 'tasa']).default('pcs'),
  buyingCost: z.number().nonnegative(),
  sellingPrice: z.number().positive(),
  stockQty: z.number().nonnegative(),
  minStockAlert: z.number().int().nonnegative().default(5),
  updatedAt: z.string(),
});

export const customerPayloadSchema = z.object({
  id: uuidSchema,
  shopId: uuidSchema,
  name: z.string().min(1).max(120),
  phone: z.string().max(20).optional(),
  totalDebt: z.number().nonnegative(),
  entries: z.array(z.record(z.unknown())).default([]),
  updatedAt: z.string(),
});

export const salePayloadSchema = z.object({
  id: uuidSchema,
  shopId: uuidSchema,
  userId: z.string().min(1).max(64),
  customerId: uuidSchema.optional(),
  totalAmount: z.number().nonnegative(),
  totalProfit: z.number(),
  paymentMethod: z.enum(['cash', 'telebirr', 'credit']),
  status: z.enum(['completed', 'voided']).default('completed'),
  items: z.array(z.record(z.unknown())).default([]),
  createdAt: z.string(),
});

export const expensePayloadSchema = z.object({
  id: uuidSchema,
  shopId: uuidSchema,
  label: z.string().min(1).max(160),
  amount: z.number().positive(),
  createdAt: z.string(),
});

export const paymentVerificationPayloadSchema = z.object({
  id: uuidSchema,
  shopId: uuidSchema,
  saleId: uuidSchema,
  provider: z.string().trim().min(2).max(40).regex(/^[a-z0-9_-]+$/),
  txnRef: z.string().min(3).max(64),
  senderPhone: z.string().max(20).optional(),
  amount: z.number().positive(),
  verifyMode: z.enum(['auto_sms', 'manual_override']),
  receivedAt: z.string(),
});

export const deleteRecordPayloadSchema = z.object({
  id: uuidSchema,
  shopId: uuidSchema,
});

export type OutboxEventInput = z.infer<typeof outboxEventSchema>;
export type OutboxTable = z.infer<typeof outboxTableSchema>;
