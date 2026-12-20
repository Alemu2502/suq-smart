import type { PoolClient } from '@neondatabase/serverless';
import { randomHex, sha256Hex } from '../utils/crypto';

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
export type SessionRole = 'owner' | 'helper';

export interface PublicShop {
  id: string;
  shopName: string;
  ownerName: string;
  ownerPhone: string;
  subCity: string;
  isVerified: boolean;
  telegramLinked: boolean;
  language: 'am' | 'om' | 'ti' | 'en';
}

export interface ShopRow {
  id: string;
  device_id: string;
  shop_name: string;
  owner_name: string;
  owner_phone: string | null;
  sub_city: string;
  password_hash: string | null;
  password_salt: string | null;
  telegram_chat_id: string | null;
  is_verified: boolean;
  trusted_device_ids: unknown;
  language: 'am' | 'om' | 'ti' | 'en' | null;
}

export function toPublicShop(row: ShopRow): PublicShop {
  return {
    id: row.id,
    shopName: row.shop_name,
    ownerName: row.owner_name,
    ownerPhone: row.owner_phone ?? '',
    subCity: row.sub_city,
    isVerified: row.is_verified,
    telegramLinked: Boolean(row.telegram_chat_id),
    language: row.language ?? 'am',
  };
}

export function isTrustedDevice(row: ShopRow, deviceId: string): boolean {
  if (row.device_id === deviceId) return true;
  if (!Array.isArray(row.trusted_device_ids)) return false;
  return row.trusted_device_ids.some((entry) => entry === deviceId);
}

export async function addTrustedDevice(client: PoolClient, shopId: string, deviceId: string): Promise<void> {
  await client.query(
    `UPDATE shops
     SET trusted_device_ids = CASE
       WHEN COALESCE(trusted_device_ids, '[]'::jsonb) ? $2::text THEN trusted_device_ids
       ELSE COALESCE(trusted_device_ids, '[]'::jsonb) || jsonb_build_array($2::text)
     END
     WHERE id = $1::uuid`,
    [shopId, deviceId]
  );
}

export async function createSession(
  client: PoolClient,
  shopId: string,
  role: SessionRole = 'owner',
  deviceId?: string
): Promise<string> {
  const token = randomHex(32);
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
  await client.query(
    `INSERT INTO auth_sessions (token_hash, shop_id, role, device_id, expires_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [tokenHash, shopId, role, deviceId ?? null, expiresAt]
  );
  return token;
}
