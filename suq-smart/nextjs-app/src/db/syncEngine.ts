import { DEMO_SHOP_ID, OutboxEvent, OutboxTableName } from '@/types/pos';
import { idbGetAll, idbGetMeta, idbPut, idbReplaceAll, idbSetMeta } from './idbStorage';

let activeFlush: Promise<{ pushed: number; skipped: number }> | null = null;

export const makeUuid = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

export async function getOrCreateDeviceId(): Promise<string> {
  let deviceId = await idbGetMeta<string>('device_id');
  if (!deviceId) {
    deviceId = makeUuid();
    await idbSetMeta('device_id', deviceId);
  }
  return deviceId;
}

export async function readOutbox(): Promise<OutboxEvent[]> {
  return idbGetAll<OutboxEvent>('outbox');
}

export async function enqueueOutboxEvent(
  tableName: OutboxTableName,
  recordId: string,
  operation: 'INSERT' | 'UPDATE',
  payload: Record<string, unknown>
): Promise<OutboxEvent> {
  const event: OutboxEvent = {
    id: makeUuid(),
    tableName,
    recordId,
    operation,
    payloadJson: JSON.stringify(payload),
    synced: 0,
    createdAt: new Date().toISOString(),
  };
  await idbPut('outbox', event);
  return event;
}

function belongsToShop(event: OutboxEvent, shopId: string): boolean {
  try {
    const payload = JSON.parse(event.payloadJson) as { id?: unknown; shopId?: unknown };
    return payload.shopId === shopId || (event.tableName === 'shops' && payload.id === shopId);
  } catch {
    return false;
  }
}

export async function getUnsyncedCountForShop(shopId: string): Promise<number> {
  const all = await readOutbox();
  return all.filter((event) => event.synced === 0 && belongsToShop(event, shopId)).length;
}

export async function flushOutboxBatch(
  shopId: string,
  apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || ''
): Promise<{ pushed: number; skipped: number }> {
  if (shopId === DEMO_SHOP_ID) return { pushed: 0, skipped: 0 };
  if (!apiBaseUrl || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return { pushed: 0, skipped: 0 };
  }
  if (activeFlush) return activeFlush;

  activeFlush = (async () => {
    const all = await readOutbox();
    const pending = all
      .filter((item) => item.synced === 0 && belongsToShop(item, shopId))
      .slice(0, 50);
    if (pending.length === 0) return { pushed: 0, skipped: 0 };

    const deviceId = await getOrCreateDeviceId();
    const response = await fetch('/api/backend/sync/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Device-Id': deviceId,
      },
      body: JSON.stringify({ events: pending }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`Sync failed (${response.status})`);
    }

    const result = (await response.json()) as {
      processedCount?: number;
      skippedCount?: number;
    };

    const syncedIds = new Set(pending.map((e) => e.id));
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const latestAll = await readOutbox();
    const pruned = latestAll
      .map((item) => (syncedIds.has(item.id) ? { ...item, synced: 1 as const } : item))
      .filter((item) => item.synced === 0 || new Date(item.createdAt).getTime() > sevenDaysAgo);

    await idbReplaceAll('outbox', pruned);
    return {
      pushed: result.processedCount ?? pending.length,
      skipped: result.skippedCount ?? 0,
    };
  })();

  try {
    return await activeFlush;
  } finally {
    activeFlush = null;
  }
}
