const DB_NAME = 'suqsmart_enterprise_db';
const DB_VERSION = 1;

export type StoreName = 'products' | 'customers' | 'sales' | 'expenses' | 'outbox' | 'meta';
const STORES: StoreName[] = ['products', 'customers', 'sales', 'expenses', 'outbox', 'meta'];

let dbPromise: Promise<IDBDatabase> | null = null;
let writeTail: Promise<void> = Promise.resolve();

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      dbPromise = null;
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      for (const store of STORES) {
        if (!db.objectStoreNames.contains(store)) {
          db.createObjectStore(store, { keyPath: 'id' });
        }
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      db.onclose = () => {
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB'));
    };
  });

  return dbPromise;
}

/**
 * High-Signal Architecture: Serialized write queue via promise chaining.
 * Prevents IndexedDB transaction concurrency collisions and race condition deadlocks.
 */
export function runSerializedWrite<T>(task: () => Promise<T>): Promise<T> {
  const next = writeTail.then(task, task);
  writeTail = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export async function idbGetAll<T extends { id: string }>(storeName: StoreName): Promise<T[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error(`Failed reading ${storeName}`));
  });
}

export async function idbReplaceAll<T extends { id: string }>(
  storeName: StoreName,
  items: T[]
): Promise<void> {
  return runSerializedWrite(async () => {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) store.put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`Failed replacing ${storeName}`));
      tx.onabort = () => reject(tx.error ?? new Error(`Transaction aborted on ${storeName}`));
    });
  });
}

export async function idbReplaceShopRows<T extends { id: string; shopId: string }>(
  storeName: 'products' | 'customers' | 'sales' | 'expenses',
  shopId: string,
  items: T[]
): Promise<void> {
  return runSerializedWrite(async () => {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const request = store.getAll();
      request.onsuccess = () => {
        for (const row of request.result as T[]) {
          if (row.shopId === shopId) store.delete(row.id);
        }
        for (const item of items) store.put(item);
      };
      request.onerror = () => tx.abort();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`Failed replacing ${storeName} shop rows`));
      tx.onabort = () => reject(tx.error ?? new Error(`Transaction aborted on ${storeName}`));
    });
  });
}

export async function idbPut<T extends { id: string }>(
  storeName: StoreName,
  item: T
): Promise<void> {
  return runSerializedWrite(async () => {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`Failed writing ${storeName}`));
      tx.onabort = () => reject(tx.error ?? new Error(`Transaction aborted on ${storeName}`));
    });
  });
}

export async function idbDelete(storeName: StoreName, id: string): Promise<void> {
  return runSerializedWrite(async () => {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`Failed deleting from ${storeName}`));
    });
  });
}

export interface BatchWriteOperation {
  replaceStores?: Partial<Record<Exclude<StoreName, 'meta'>, Array<{ id: string }>>>;
  metaEntries?: Array<{ key: string; value: unknown }>;
}

export async function idbBatchWrite(ops: BatchWriteOperation): Promise<void> {
  return runSerializedWrite(async () => {
    const db = await openDatabase();
    const storeNames = new Set<StoreName>();
    if (ops.replaceStores) {
      for (const name of Object.keys(ops.replaceStores) as Array<Exclude<StoreName, 'meta'>>) {
        storeNames.add(name);
      }
    }
    if (ops.metaEntries && ops.metaEntries.length > 0) {
      storeNames.add('meta');
    }
    if (storeNames.size === 0) return;

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(Array.from(storeNames), 'readwrite');
      if (ops.replaceStores) {
        for (const [name, items] of Object.entries(ops.replaceStores)) {
          const store = tx.objectStore(name as StoreName);
          store.clear();
          for (const item of items ?? []) store.put(item);
        }
      }
      if (ops.metaEntries) {
        const metaStore = tx.objectStore('meta');
        for (const { key, value } of ops.metaEntries) {
          metaStore.put({ id: key, value });
        }
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Batch IndexedDB write failed'));
      tx.onabort = () => reject(tx.error ?? new Error('Batch IndexedDB write aborted'));
    });
  });
}

export async function idbGetMeta<T>(key: string): Promise<T | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('meta', 'readonly');
    const req = tx.objectStore('meta').get(key);
    req.onsuccess = () => {
      const result = req.result as { id: string; value: T } | undefined;
      resolve(result ? result.value : null);
    };
    req.onerror = () => reject(req.error ?? new Error(`Failed reading meta ${key}`));
  });
}

export async function idbSetMeta<T>(key: string, value: T): Promise<void> {
  await idbPut('meta', { id: key, value });
}
