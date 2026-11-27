import type { AppContext } from '../types/env';
import { scanLedgerImage } from '../services/ai.service';

export async function scanLedgerHandler(c: AppContext) {
  const body: unknown = await c.req.json().catch(() => null);
  if (!body || typeof body !== 'object' || !('imageDataUrl' in body) || typeof body.imageDataUrl !== 'string') {
    return c.json({ error: 'A photo is required' }, 400);
  }
  if (body.imageDataUrl.length > 7_000_000) {
    return c.json({ error: 'Photo is too large' }, 400);
  }
  const rows = await scanLedgerImage(c.env, body.imageDataUrl);
  return c.json({ rows });
}
