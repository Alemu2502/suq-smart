import { withTransaction } from '../db/client';
import {
  claimOutboxEvent,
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
      switch (event.tableName) {
        case 'shops':
          await upsertShop(client, deviceId, payload);
          break;
        case 'products':
          await upsertProduct(client, payload);
          break;
        case 'customers':
          await upsertCustomer(client, payload);
          break;
        case 'sales':
          await upsertSale(client, payload);
          break;
        case 'expenses':
          await upsertExpense(client, payload);
          break;
        case 'payment_verifications':
          await upsertPaymentVerification(client, payload);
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
