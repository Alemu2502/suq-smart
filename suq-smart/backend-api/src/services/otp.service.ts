import type { PoolClient } from '@neondatabase/serverless';
import { withTransaction } from '../db/client';
import { AppError } from '../middleware/errorHandler';
import type { AppBindings } from '../types/env';
import { equalHash, normalizeEtPhone, phoneVariants, sha256Hex } from '../utils/crypto';
import {
  issueAndSendOtpToChat,
  issueLinkTokenInTx,
  LINK_TOKEN_TTL_SECONDS,
  OTP_TTL_SECONDS,
} from './otpDelivery.service';
import { clearRateLimit, inspectRateLimit, recordRateLimitFailure } from './rateLimit';

export { issueAndSendOtpToChat, issueLinkTokenInTx } from './otpDelivery.service';

export type OtpPurpose = 'register' | 'device_verify' | 'pin_reset';

const MAX_OTP_ATTEMPTS = 5;

interface ShopTargetRow {
  id: string;
  shop_name: string;
  owner_name: string;
  owner_phone: string | null;
  sub_city: string;
  telegram_chat_id: string | null;
  is_verified: boolean;
  trusted_device_ids: unknown;
  language: 'am' | 'om' | 'ti' | 'en';
}

export async function findShopForAuth(
  client: PoolClient,
  shopId?: string,
  identifier?: string
): Promise<ShopTargetRow | null> {
  if (shopId) {
    const res = await client.query<ShopTargetRow>(
      `SELECT id::text, shop_name, owner_name, owner_phone, sub_city,
              telegram_chat_id::text, is_verified, trusted_device_ids, language
       FROM shops WHERE id = $1::uuid LIMIT 1`,
      [shopId]
    );
    return res.rows[0] ?? null;
  }
  if (!identifier) return null;
  const phone = normalizeEtPhone(identifier);
  const res = await client.query<ShopTargetRow>(
    `SELECT id::text, shop_name, owner_name, owner_phone, sub_city,
            telegram_chat_id::text, is_verified, trusted_device_ids, language
     FROM shops WHERE owner_phone = ANY($1::text[]) LIMIT 1`,
    [phoneVariants(phone)]
  );
  return res.rows[0] ?? null;
}

export async function sendOtpChallenge(
  env: AppBindings,
  params: { shopId?: string; identifier?: string; purpose: OtpPurpose; deviceId?: string }
): Promise<{
  sent: boolean;
  telegramLinked: boolean;
  shopId: string;
  linkToken?: string;
  botUsername: string;
  expiresInSeconds: number;
}> {
  const botUsername = env.TELEGRAM_BOT_USERNAME || 'suqsmart_addis_bot';
  return withTransaction(env.DATABASE_URL, async (client) => {
    const shop = await findShopForAuth(client, params.shopId, params.identifier);
    if (!shop) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop account not found');

    const rate = await inspectRateLimit(client, `send-otp:${shop.id}`);
    if (rate.locked) throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many OTP requests. Try again in 15 minutes.');
    await recordRateLimitFailure(client, rate, 8);

    if (!shop.telegram_chat_id) {
      const linkToken = await issueLinkTokenInTx(client, shop.id);
      return { sent: false, telegramLinked: false, shopId: shop.id, linkToken, botUsername, expiresInSeconds: LINK_TOKEN_TTL_SECONDS };
    }

    const sent = await issueAndSendOtpToChat(
      client, env.TELEGRAM_BOT_TOKEN, shop.id, shop.shop_name, Number(shop.telegram_chat_id), params.purpose, params.deviceId
    );
    if (!sent) throw new AppError(503, 'TELEGRAM_SEND_FAILED', 'Could not deliver OTP via Telegram. Please try again.');

    return { sent: true, telegramLinked: true, shopId: shop.id, botUsername, expiresInSeconds: OTP_TTL_SECONDS };
  });
}

export async function consumeOtpInTx(
  client: PoolClient,
  shopId: string,
  purpose: OtpPurpose,
  code: string
): Promise<void> {
  const rate = await inspectRateLimit(client, `verify-otp:${shopId}:${purpose}`);
  if (rate.locked) throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many failed verification codes. Wait 15 minutes.');

  const res = await client.query<{ id: string; code_hash: string; attempts: number; expires_at: string }>(
    `SELECT id::text, code_hash, attempts, expires_at
     FROM auth_otp_codes
     WHERE shop_id = $1::uuid AND purpose = $2 AND consumed_at IS NULL
     ORDER BY created_at DESC LIMIT 1 FOR UPDATE`,
    [shopId, purpose]
  );

  const row = res.rows[0];
  if (!row || new Date(row.expires_at).getTime() <= Date.now()) {
    await recordRateLimitFailure(client, rate, MAX_OTP_ATTEMPTS);
    throw new AppError(400, 'OTP_EXPIRED', 'Verification code is missing or expired. Request a new OTP.');
  }

  const candidateHash = await sha256Hex(`${purpose}:${code}`);
  if (!equalHash(candidateHash, row.code_hash)) {
    const nextAttempts = row.attempts + 1;
    await client.query(
      `UPDATE auth_otp_codes
       SET attempts = $2::int,
           consumed_at = CASE WHEN $2::int >= $3::int THEN NOW() ELSE NULL END
       WHERE id = $1::uuid`,
      [row.id, nextAttempts, MAX_OTP_ATTEMPTS]
    );
    await recordRateLimitFailure(client, rate, MAX_OTP_ATTEMPTS);
    throw new AppError(401, 'INVALID_OTP', 'Incorrect verification code');
  }

  await Promise.all([
    client.query('UPDATE auth_otp_codes SET consumed_at = NOW() WHERE id = $1::uuid', [row.id]),
    clearRateLimit(client, rate.identifierHash),
  ]);
}
