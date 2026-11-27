import { z } from 'zod';
import { AppError } from '../middleware/errorHandler';
import type { AppBindings } from '../types/env';

const imageDataUrlSchema = z.string()
  .max(7_000_000)
  .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/);

const resultSchema = z.object({
  rows: z.array(z.object({
    name: z.string().trim().min(1).max(150),
    qty: z.number().finite().nonnegative(),
    buyingCost: z.number().finite().nonnegative(),
    sellingPrice: z.number().finite().nonnegative(),
    lowConfidence: z.boolean().optional(),
  })).max(100),
});

export async function scanLedgerImage(env: AppBindings, imageDataUrl: string) {
  imageDataUrlSchema.parse(imageDataUrl);
  if (!env.AI_SCAN_API_URL) {
    throw new AppError(503, 'AI_SCAN_UNCONFIGURED', 'AI ledger extraction is not configured');
  }

  let endpoint: URL;
  try {
    endpoint = new URL(env.AI_SCAN_API_URL);
  } catch {
    throw new AppError(503, 'AI_SCAN_UNCONFIGURED', 'AI ledger endpoint is invalid');
  }
  if (endpoint.protocol !== 'https:' && endpoint.hostname !== 'localhost') {
    throw new AppError(503, 'AI_SCAN_UNCONFIGURED', 'AI ledger endpoint must use HTTPS');
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(env.AI_SCAN_API_KEY ? { Authorization: `Bearer ${env.AI_SCAN_API_KEY}` } : {}),
    },
    body: JSON.stringify({ imageDataUrl }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    throw new AppError(503, 'AI_SCAN_FAILED', 'AI ledger extraction is unavailable');
  }

  const result = resultSchema.safeParse(await response.json());
  if (!result.success) {
    throw new AppError(503, 'AI_SCAN_INVALID_RESPONSE', 'AI ledger response was invalid');
  }

  return result.data.rows.map((row, index) => ({
    ...row,
    tempId: `scan-${index}`,
    lowConfidence: row.lowConfidence ?? true,
  }));
}
