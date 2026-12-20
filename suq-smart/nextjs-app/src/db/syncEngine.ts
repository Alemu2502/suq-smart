import {
  Customer,
  ExpenseEntry,
  OutboxEvent,
  OutboxTableName,
  Product,
  Sale,
} from '@/types/pos';
import {
  idbDelete,
  idbGetAll,
  idbGetMeta,
  idbPut,
  idbReplaceShopRows,
  idbSetMeta,
} from './idbStorage';

const API_BASE = '/api/backend';

export function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function getOrCreateDeviceId(): Promise<string> {
  const existing = await idbGetMeta<string>('device_id');
  if (existing && existing.length >= 8) return existing;
  const created = `dev-${makeUuid()}`;
  await idbSetMeta('device_id', created);
  return created;
}

export async function enqueueOutboxEvent(
  tableName: OutboxTableName,
  recordId: string,
  operation: 'INSERT' | 'UPDATE' | 'DELETE',
  payload: Record<string, unknown>
): Promise<void> {
  const event: OutboxEvent = {
    id: makeUuid(),
    tableName,
    recordId,
    operation,
    payloadJson: JSON.stringify(payload),
    createdAt: new Date().toISOString(),
    synced: 0,
  };
  await idbPut('outbox', event);
}

function eventBelongsToShop(event: OutboxEvent, shopId: string): boolean {
  try {
    const payload = JSON.parse(event.payloadJson) as { shopId?: string; id?: string };
    return payload.shopId === shopId || (String(event.tableName) === 'shops' && payload.id === shopId);
  } catch {
    return false;
  }
}

export async function getUnsyncedCountForShop(shopId: string): Promise<number> {
  const all = await idbGetAll<OutboxEvent>('outbox');
  return all.filter((e) => e.synced === 0 && eventBelongsToShop(e, shopId)).length;
}

async function backendHeaders(): Promise<Record<string, string>> {
  const deviceId = await getOrCreateDeviceId();
  return {
    'Content-Type': 'application/json',
    'X-Device-Id': deviceId,
  };
}

export async function flushOutboxBatch(shopId: string): Promise<{ pushed: number }> {
  const all = await idbGetAll<OutboxEvent>('outbox');
  const pending = all
    .filter((e) => e.synced === 0 && eventBelongsToShop(e, shopId))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(0, 100);

  if (pending.length === 0) return { pushed: 0 };

  const headers = await backendHeaders();
  const res = await fetch(`${API_BASE}/sync/push`, {
    method: 'POST',
    credentials: 'same-origin',
    headers,
    body: JSON.stringify({ events: pending }),
  });
  if (!res.ok) throw new Error(`Sync push failed (${res.status})`);

  await Promise.all(pending.map((e) => idbDelete('outbox', e.id)));
  return { pushed: pending.length };
}

export async function pullCloudStateIntoIdb(shopId: string): Promise<boolean> {
  const headers = await backendHeaders();
  const res = await fetch(`${API_BASE}/sync/pull`, {
    method: 'GET',
    credentials: 'same-origin',
    headers,
    cache: 'no-store',
  });
  if (!res.ok) return false;
  const data = (await res.json()) as {
    products?: Product[];
    customers?: Customer[];
    sales?: Sale[];
    expenses?: ExpenseEntry[];
  };

  await Promise.all([
    idbReplaceShopRows('products', shopId, data.products ?? []),
    idbReplaceShopRows('customers', shopId, data.customers ?? []),
    idbReplaceShopRows('sales', shopId, data.sales ?? []),
    idbReplaceShopRows('expenses', shopId, data.expenses ?? []),
  ]);
  return true;
}
