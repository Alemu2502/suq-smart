import { withDbClient, withTransaction } from '../db/client';
import {
  claimOutboxEvent,
  deleteShopRecord,
  fetchShopSnapshot,
  upsertCustomer,
  upsertExpense,
  upsertPaymentVerification,
  upsertProduct,
  upsertSale,
  upsertShop,
} from '../db/syncRepository';
import { AppError } from '../middleware/errorHandler';
import type { OutboxEventInput } from '../schemas/sync.schema';

export interface SyncBatchResult {
  status: 'ok';
  processedCount: number;
  skippedCount: number;
  serverTime: string;
}

function parsePayloadJson(rawJson: string): unknown {
  try {
    return JSON.parse(rawJson) as unknown;
  } catch {
    throw new AppError(400, 'INVALID_PAYLOAD_JSON', 'Event payloadJson is not valid JSON');
  }
}

export async function processSyncBatch(
  databaseUrl: string,
  shopId: string,
  deviceId: string,
  events: OutboxEventInput[]
): Promise<SyncBatchResult> {
  return withTransaction(databaseUrl, async (client) => {
    let processedCount = 0;
    let skippedCount = 0;

    for (const event of events) {
      const claimed = await claimOutboxEvent(client, event.id, deviceId, event.tableName);
      if (!claimed) {
        skippedCount += 1;
        continue;
      }

      const payload = parsePayloadJson(event.payloadJson);
      if (
        event.operation === 'DELETE' &&
        (event.tableName === 'products' || event.tableName === 'customers' || event.tableName === 'expenses')
      ) {
        await deleteShopRecord(client, shopId, event.tableName, payload);
        processedCount += 1;
        continue;
      }

      switch (event.tableName) {
        case 'shops':
          await upsertShop(client, shopId, payload);
          break;
        case 'products':
          await upsertProduct(client, shopId, payload);
          break;
        case 'customers':
          await upsertCustomer(client, shopId, payload);
          break;
        case 'sales':
          await upsertSale(client, shopId, payload);
          break;
        case 'expenses':
          await upsertExpense(client, shopId, payload);
          break;
        case 'payment_verifications':
          await upsertPaymentVerification(client, shopId, payload);
          break;
      }

      processedCount += 1;
    }

    return {
      status: 'ok',
      processedCount,
      skippedCount,
      serverTime: new Date().toISOString(),
    };
  });
}

export async function pullShopState(databaseUrl: string, shopId: string, includeProfit = true) {
  return withDbClient(databaseUrl, (client) => fetchShopSnapshot(client, shopId, includeProfit));
}
