import type { AppContext } from '../types/env';
import { deviceIdSchema, syncPushBodySchema } from '../schemas/sync.schema';
import { processSyncBatch } from '../services/sync.service';
import { AppError } from '../middleware/errorHandler';

export async function postSyncPushController(c: AppContext) {
  const rawDeviceId = c.req.header('X-Device-Id');
  const deviceParsed = deviceIdSchema.safeParse(rawDeviceId);
  if (!deviceParsed.success) {
    throw new AppError(400, 'MISSING_DEVICE_ID', 'Valid X-Device-Id header is required');
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    throw new AppError(400, 'INVALID_JSON', 'Request body must be valid JSON');
  }

  const parsed = syncPushBodySchema.parse(body);
  const result = await processSyncBatch(
    c.env.DATABASE_URL,
    deviceParsed.data,
    parsed.events
  );
  return c.json(result, 200);
}
