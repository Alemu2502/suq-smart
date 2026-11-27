import type { PoolClient } from '@neondatabase/serverless';
import {
  customerPayloadSchema,
  expensePayloadSchema,
  paymentVerificationPayloadSchema,
  productPayloadSchema,
  salePayloadSchema,
  shopPayloadSchema,
} from '../schemas/sync.schema';

/**
 * High-Signal Architecture: Idempotent ON CONFLICT event claiming.
 * Prevents retried offline batches or network replays from double-applying ledger mutations.
 */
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

export async function upsertShop(
  client: PoolClient,
  deviceId: string,
  rawPayload: unknown
): Promise<void> {
  const p = shopPayloadSchema.parse(rawPayload);
  const referralCode = p.referralCode.trim().toUpperCase();
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`telegram-referral:${referralCode}`]);
  await client.query(
    `INSERT INTO shops (id, device_id, shop_name, sub_city, owner_phone, referral_code, tier)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (id) DO UPDATE SET
       shop_name = EXCLUDED.shop_name,
       sub_city = EXCLUDED.sub_city,
       tier = EXCLUDED.tier`,
    [p.id, p.deviceId ?? deviceId, p.shopName, p.subCity, p.ownerPhone, p.referralCode, p.tier]
  );

  const pendingTable = await client.query<{ exists: boolean }>(
    "SELECT to_regclass('public.telegram_pending_links') IS NOT NULL AS exists"
  );
  if (!pendingTable.rows[0]?.exists) return;

  const pending = await client.query<{ chat_id: string }>(
    `SELECT chat_id::text FROM telegram_pending_links
     WHERE referral_code = $1
     FOR UPDATE`,
    [referralCode]
  );
  const chatId = pending.rows[0]?.chat_id;
  if (!chatId) return;

  const linked = await client.query(
    `UPDATE shops AS target
     SET telegram_chat_id = $1::bigint
     WHERE target.id = $2::uuid
       AND UPPER(target.referral_code) = $3
       AND (target.telegram_chat_id IS NULL OR target.telegram_chat_id = $1::bigint)
       AND NOT EXISTS (
         SELECT 1 FROM shops AS other
         WHERE other.telegram_chat_id = $1::bigint AND other.id <> target.id
       )`,
    [chatId, p.id, referralCode]
  );
  if ((linked.rowCount ?? 0) > 0) {
    await client.query(
      'DELETE FROM telegram_pending_links WHERE referral_code = $1 AND chat_id = $2::bigint',
      [referralCode, chatId]
    );
    return;
  }

  await client.query(
    `DELETE FROM telegram_pending_links AS pending
     WHERE pending.referral_code = $1
       AND (
         EXISTS (SELECT 1 FROM shops WHERE id = $2::uuid AND telegram_chat_id IS NOT NULL)
         OR EXISTS (
           SELECT 1 FROM shops
           WHERE telegram_chat_id = pending.chat_id AND id <> $2::uuid
         )
       )`,
    [referralCode, p.id]
  );
}

export async function upsertProduct(client: PoolClient, rawPayload: unknown): Promise<void> {
  const p = productPayloadSchema.parse(rawPayload);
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

export async function upsertCustomer(client: PoolClient, rawPayload: unknown): Promise<void> {
  const p = customerPayloadSchema.parse(rawPayload);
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

export async function upsertSale(client: PoolClient, rawPayload: unknown): Promise<void> {
  const p = salePayloadSchema.parse(rawPayload);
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

export async function upsertExpense(client: PoolClient, rawPayload: unknown): Promise<void> {
  const p = expensePayloadSchema.parse(rawPayload);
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
  rawPayload: unknown
): Promise<void> {
  const p = paymentVerificationPayloadSchema.parse(rawPayload);
  await client.query(
    `INSERT INTO payment_verifications (
       id, shop_id, sale_id, provider, txn_ref, sender_phone, amount, verify_mode, received_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (id) DO NOTHING`,
    [
      p.id, p.shopId, p.saleId, p.provider, p.txnRef,
      p.senderPhone ?? null, p.amount.toFixed(2), p.verifyMode, p.receivedAt,
    ]
  );
}
