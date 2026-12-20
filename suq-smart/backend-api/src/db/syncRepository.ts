import type { PoolClient } from '@neondatabase/serverless';
import { AppError } from '../middleware/errorHandler';
import {
  customerPayloadSchema,
  deleteRecordPayloadSchema,
  expensePayloadSchema,
  paymentVerificationPayloadSchema,
  productPayloadSchema,
  salePayloadSchema,
  shopPayloadSchema,
} from '../schemas/sync.schema';

export { fetchShopSnapshot } from './syncReaders';

export async function claimOutboxEvent(
  client: PoolClient,
  eventId: string,
  deviceId: string,
  tableName: string
): Promise<boolean> {
  const result = await client.query<{ id: string }>(
    `INSERT INTO processed_outbox_events (id, device_id, table_name)
     VALUES ($1, $2, $3)
     ON CONFLICT (id) DO NOTHING
     RETURNING id`,
    [eventId, deviceId, tableName]
  );
  return (result.rowCount ?? 0) > 0;
}

function assertShopOwnership(payloadShopId: string, sessionShopId: string): void {
  if (payloadShopId !== sessionShopId) {
    throw new AppError(403, 'FORBIDDEN_SHOP', 'Sync payload does not match the authenticated shop');
  }
}

export async function upsertShop(
  client: PoolClient,
  sessionShopId: string,
  rawPayload: unknown
): Promise<void> {
  const p = shopPayloadSchema.parse(rawPayload);
  assertShopOwnership(p.id, sessionShopId);
  await client.query(
    `UPDATE shops SET shop_name = $2, sub_city = $3 WHERE id = $1::uuid`,
    [p.id, p.shopName, p.subCity]
  );
}

export async function upsertProduct(
  client: PoolClient,
  sessionShopId: string,
  rawPayload: unknown
): Promise<void> {
  const p = productPayloadSchema.parse(rawPayload);
  assertShopOwnership(p.shopId, sessionShopId);
  await client.query(
    `INSERT INTO products (
       id, shop_id, barcode, name_am, name_en, unit,
       buying_cost, selling_price, stock_qty, min_stock_alert, updated_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     ON CONFLICT (id) DO UPDATE SET
       barcode = EXCLUDED.barcode,
       name_am = EXCLUDED.name_am,
       name_en = EXCLUDED.name_en,
       unit = EXCLUDED.unit,
       buying_cost = EXCLUDED.buying_cost,
       selling_price = EXCLUDED.selling_price,
       stock_qty = EXCLUDED.stock_qty,
       min_stock_alert = EXCLUDED.min_stock_alert,
       updated_at = EXCLUDED.updated_at`,
    [
      p.id, p.shopId, p.barcode ?? null, p.nameAm, p.nameEn ?? null, p.unit,
      p.buyingCost.toFixed(2), p.sellingPrice.toFixed(2), p.stockQty.toFixed(2),
      p.minStockAlert, p.updatedAt,
    ]
  );
}

export async function upsertCustomer(
  client: PoolClient,
  sessionShopId: string,
  rawPayload: unknown
): Promise<void> {
  const p = customerPayloadSchema.parse(rawPayload);
  assertShopOwnership(p.shopId, sessionShopId);
  await client.query(
    `INSERT INTO customers (id, shop_id, name, phone, total_debt, entries_json, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
     ON CONFLICT (id) DO UPDATE SET
       name = EXCLUDED.name,
       phone = EXCLUDED.phone,
       total_debt = EXCLUDED.total_debt,
       entries_json = EXCLUDED.entries_json,
       updated_at = EXCLUDED.updated_at`,
    [p.id, p.shopId, p.name, p.phone ?? null, p.totalDebt.toFixed(2), JSON.stringify(p.entries), p.updatedAt]
  );
}

export async function upsertSale(
  client: PoolClient,
  sessionShopId: string,
  rawPayload: unknown
): Promise<void> {
  const p = salePayloadSchema.parse(rawPayload);
  assertShopOwnership(p.shopId, sessionShopId);
  await client.query(
    `INSERT INTO sales (
       id, shop_id, user_id, customer_id, total_amount, total_profit,
       payment_method, status, items_json, created_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       total_amount = EXCLUDED.total_amount,
       total_profit = EXCLUDED.total_profit`,
    [
      p.id, p.shopId, p.userId, p.customerId ?? null,
      p.totalAmount.toFixed(2), p.totalProfit.toFixed(2),
      p.paymentMethod, p.status, JSON.stringify(p.items), p.createdAt,
    ]
  );
}

export async function upsertExpense(
  client: PoolClient,
  sessionShopId: string,
  rawPayload: unknown
): Promise<void> {
  const p = expensePayloadSchema.parse(rawPayload);
  assertShopOwnership(p.shopId, sessionShopId);
  await client.query(
    `INSERT INTO expenses (id, shop_id, label, amount, created_at)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (id) DO UPDATE SET
       label = EXCLUDED.label,
       amount = EXCLUDED.amount`,
    [p.id, p.shopId, p.label, p.amount.toFixed(2), p.createdAt]
  );
}

export async function upsertPaymentVerification(
  client: PoolClient,
  sessionShopId: string,
  rawPayload: unknown
): Promise<void> {
  const p = paymentVerificationPayloadSchema.parse(rawPayload);
  assertShopOwnership(p.shopId, sessionShopId);
  await client.query(
    `INSERT INTO payment_verifications (
       id, shop_id, sale_id, provider, txn_ref, sender_phone, amount, verify_mode, received_at
     )
     SELECT $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, $9
     WHERE EXISTS (
       SELECT 1 FROM sales WHERE id = $3::uuid AND shop_id = $2::uuid
     )
     ON CONFLICT (id) DO NOTHING`,
    [
      p.id, p.shopId, p.saleId, p.provider, p.txnRef,
      p.senderPhone ?? null, p.amount.toFixed(2), p.verifyMode, p.receivedAt,
    ]
  );
}

export async function deleteShopRecord(
  client: PoolClient,
  sessionShopId: string,
  tableName: 'products' | 'customers' | 'expenses',
  rawPayload: unknown
): Promise<void> {
  const p = deleteRecordPayloadSchema.parse(rawPayload);
  assertShopOwnership(p.shopId, sessionShopId);
  await client.query(
    `DELETE FROM ${tableName} WHERE id = $1::uuid AND shop_id = $2::uuid`,
    [p.id, p.shopId]
  );
}
