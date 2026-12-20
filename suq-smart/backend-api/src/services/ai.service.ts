import { z } from 'zod';
import { AppError } from '../middleware/errorHandler';
import type { AppBindings } from '../types/env';

const DATA_URL_RE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;
const imageDataUrlSchema = z.string().max(7_000_000).regex(DATA_URL_RE);

const resultSchema = z.object({
  rows: z.array(z.object({
    name: z.string().trim().min(1).max(150),
    qty: z.coerce.number().finite().nonnegative(),
    buyingCost: z.coerce.number().finite().nonnegative().nullable().default(0),
    sellingPrice: z.coerce.number().finite().nonnegative(),
    lowConfidence: z.boolean().optional(),
  })).max(100),
});

async function scanWithGemini(apiKey: string, mimeType: string, base64Data: string) {
  const endpoint = new URL('v1beta/models/gemini-2.5-flash:generateContent', 'https://googleapis.com');
  endpoint.searchParams.set('key', apiKey);

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [
          {
            text:
              'Extract Ethiopian retail shop inventory items from this notebook or invoice into strict JSON: ' +
              '{"rows":[{"name":"string","qty":number,"buyingCost":number,"sellingPrice":number,"lowConfidence":boolean}]}. ' +
              'Preserve Amharic/Ethiopic or English product names accurately. Return JSON only.',
          },
          { inline_data: { mime_type: mimeType, data: base64Data } },
        ],
      }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new AppError(503, 'AI_SCAN_FAILED', 'AI ledger extraction is unavailable');

  const raw = (await response.json().catch(() => null)) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  } | null;
  const text = raw?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new AppError(503, 'AI_SCAN_INVALID_RESPONSE', 'AI ledger response was invalid');

  const parsed = resultSchema.safeParse(JSON.parse(text));
  if (!parsed.success) throw new AppError(503, 'AI_SCAN_INVALID_RESPONSE', 'AI ledger response was invalid');

  return parsed.data.rows.map((row, index) => ({
    ...row,
    buyingCost: row.buyingCost ?? 0,
    tempId: `scan-${index}`,
    lowConfidence: row.lowConfidence ?? row.sellingPrice <= 0,
  }));
}

export async function scanLedgerImage(env: AppBindings, imageDataUrl: string) {
  const validated = imageDataUrlSchema.safeParse(imageDataUrl);
  const match = validated.success ? DATA_URL_RE.exec(validated.data) : null;
  if (!match) {
    throw new AppError(400, 'INVALID_IMAGE', 'Invalid image format');
  }

  if (env.AI_SCAN_API_URL) {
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
    if (!response.ok) throw new AppError(503, 'AI_SCAN_FAILED', 'AI ledger extraction is unavailable');

    const result = resultSchema.safeParse(await response.json());
    if (!result.success) throw new AppError(503, 'AI_SCAN_INVALID_RESPONSE', 'AI ledger response was invalid');

    return result.data.rows.map((row, index) => ({
      ...row,
      buyingCost: row.buyingCost ?? 0,
      tempId: `scan-${index}`,
      lowConfidence: row.lowConfidence ?? true,
    }));
  }

  if (env.AI_SCAN_API_KEY) {
    return scanWithGemini(env.AI_SCAN_API_KEY, match[1], match[2]);
  }

  throw new AppError(503, 'AI_SCAN_UNCONFIGURED', 'AI ledger extraction is not configured');
}
