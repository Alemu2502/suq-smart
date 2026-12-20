import type { AppContext } from '../types/env';
import { AppError } from '../middleware/errorHandler';
import { parseJsonBody, requireAuthenticatedShop } from '../middleware/session';
import { deviceIdSchema, syncPushBodySchema } from '../schemas/sync.schema';
import { processSyncBatch, pullShopState } from '../services/sync.service';

export async function postSyncPushController(c: AppContext) {
  const { shop } = await requireAuthenticatedShop(c);
  const rawDeviceId = c.req.header('X-Device-Id');
  const deviceParsed = deviceIdSchema.safeParse(rawDeviceId);
  if (!deviceParsed.success) {
    throw new AppError(400, 'MISSING_DEVICE_ID', 'Valid X-Device-Id header is required');
  }

  const body = await parseJsonBody(c);
  const parsed = syncPushBodySchema.parse(body);
  const result = await processSyncBatch(
    c.env.DATABASE_URL,
    shop.id,
    deviceParsed.data,
    parsed.events
  );
  return c.json(result, 200);
}

export async function getSyncPullController(c: AppContext) {
  const { shop, role } = await requireAuthenticatedShop(c);
  const snapshot = await pullShopState(c.env.DATABASE_URL, shop.id, role === 'owner');
  return c.json({ shop, ...snapshot, serverTime: new Date().toISOString() }, 200);
}
