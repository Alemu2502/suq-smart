import { idbGetAll, idbGetMeta, idbPut, idbReplaceAll, idbSetMeta } from './idbStorage';

export type SyncOperation = 'INSERT' | 'UPDATE';

export interface OutboxEvent {
  id: string;
  tableName: string;
  recordId: string;
  operation: SyncOperation;
  payloadJson: string;
  synced: 0 | 1;
  createdAt: string;
}

const makeUuid = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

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
  tableName: string,
  recordId: string,
  operation: SyncOperation,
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

export async function getUnsyncedCount(): Promise<number> {
  const all = await readOutbox();
  return all.filter((item) => item.synced === 0).length;
}

export async function flushOutboxBatch(
  apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || ''
): Promise<{ pushed: number }> {
  if (!apiBaseUrl || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return { pushed: 0 };
  }

  const all = await readOutbox();
  const pending = all.filter((item) => item.synced === 0).slice(0, 50);
  if (pending.length === 0) return { pushed: 0 };

  const deviceId = await getOrCreateDeviceId();
  const response = await fetch(`${apiBaseUrl}/api/sync/push`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Device-Id': deviceId,
    },
    body: JSON.stringify({ events: pending }),
  });

  if (!response.ok) {
    throw new Error(`Sync failed with status ${response.status}`);
  }

  const syncedIds = new Set(pending.map((e) => e.id));
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const pruned = all
    .map((item) => (syncedIds.has(item.id) ? { ...item, synced: 1 as const } : item))
    .filter((item) => item.synced === 0 || new Date(item.createdAt).getTime() > sevenDaysAgo);

  await idbReplaceAll('outbox', pruned);
  return { pushed: pending.length };
}
