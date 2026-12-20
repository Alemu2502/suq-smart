import { withDbClient, withTransaction } from '../db/client';
import { AppError } from '../middleware/errorHandler';
import type { RegisterShopInput, VerifyOtpInput } from '../schemas/auth.schema';
import type { AppBindings } from '../types/env';
import { deriveSecret, normalizeEtPhone, randomHex, sha256Hex } from '../utils/crypto';
import {
  addTrustedDevice,
  createSession,
  toPublicShop,
  type PublicShop,
  type SessionRole,
  type ShopRow,
} from './authShared';
import { consumeOtpInTx, findShopForAuth, issueLinkTokenInTx } from './otp.service';

export { changeOwnerPassword, resetCashierShopPin, resetOwnerPasswordWithOtp, resetOwnerShopPin, verifyUserPin } from './authCredentials.service';
export { SESSION_TTL_SECONDS as authSessionTtlSeconds, type PublicShop, type SessionRole } from './authShared';
export { signIn, signInHelper, type SignInOutcome } from './authSignIn.service';

export async function registerShop(
  env: AppBindings,
  input: RegisterShopInput
): Promise<{ shop: PublicShop; requiresVerification: true; linkToken: string; botUsername: string }> {
  if (input.ownerPin === input.helperPin) {
    throw new AppError(400, 'PIN_CONFLICT', 'Helper PIN must be different from Owner PIN');
  }
  const phone = normalizeEtPhone(input.phone);
  const passwordSalt = randomHex(16);
  const ownerPinSalt = randomHex(16);
  const helperPinSalt = randomHex(16);
  const [passwordHash, ownerPinHash, helperPinHash] = await Promise.all([
    deriveSecret(input.password, passwordSalt),
    deriveSecret(input.ownerPin, ownerPinSalt),
    deriveSecret(input.helperPin, helperPinSalt),
  ]);
  const shopId = crypto.randomUUID();
  const internalRef = `SUQ-${crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;

  try {
    return await withTransaction(env.DATABASE_URL, async (client) => {
      const inserted = await client.query<ShopRow>(
        `INSERT INTO shops (
           id, device_id, trusted_device_ids, shop_name, sub_city, owner_name, owner_phone,
           password_hash, password_salt, referral_code, tier, language, is_verified
         )
         VALUES ($1, $2, jsonb_build_array($2::text), $3, $4, $5, $6, $7, $8, $9, 'starter', $10, FALSE)
         RETURNING id, device_id, shop_name, owner_name, owner_phone, sub_city,
                   password_hash, password_salt, telegram_chat_id::text, is_verified, trusted_device_ids, language`,
        [shopId, input.deviceId, input.shopName, input.subCity, input.ownerName, phone, passwordHash, passwordSalt, internalRef, input.language ?? 'am']
      );

      await client.query(
        `INSERT INTO users (id, shop_id, name, role, pin_hash, pin_salt, password_hash, password_salt, can_view_profit, can_void_sales, can_edit_prices)
         VALUES
           ($1, $2, $3, 'owner', $4, $5, $6, $7, TRUE, TRUE, TRUE),
           ($8, $2, 'Cashier', 'helper', $9, $10, NULL, NULL, FALSE, FALSE, FALSE)`,
        [crypto.randomUUID(), shopId, input.ownerName, ownerPinHash, ownerPinSalt, passwordHash, passwordSalt, crypto.randomUUID(), helperPinHash, helperPinSalt]
      );

      const linkToken = await issueLinkTokenInTx(client, shopId);
      return {
        shop: toPublicShop(inserted.rows[0]),
        requiresVerification: true as const,
        linkToken,
        botUsername: env.TELEGRAM_BOT_USERNAME || 'suqsmart_addis_bot',
      };
    });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      throw new AppError(409, 'ACCOUNT_EXISTS', 'An account already uses this phone number or device');
    }
    throw error;
  }
}

export async function verifyOtpAndComplete(databaseUrl: string, input: VerifyOtpInput): Promise<{ shop: PublicShop; sessionToken?: string }> {
  return withTransaction(databaseUrl, async (client) => {
    const target = await findShopForAuth(client, input.shopId, input.identifier);
    if (!target) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop account not found');

    await consumeOtpInTx(client, target.id, input.purpose, input.code);
    if (input.purpose === 'register') {
      await client.query('UPDATE shops SET is_verified = TRUE WHERE id = $1::uuid', [target.id]);
      if (input.deviceId) await addTrustedDevice(client, target.id, input.deviceId);
    } else if (input.purpose === 'device_verify') {
      if (!input.deviceId) throw new AppError(400, 'MISSING_DEVICE_ID', 'Device ID is required');
      await addTrustedDevice(client, target.id, input.deviceId);
    }

    const refreshed = await client.query<ShopRow>(
      `SELECT id, device_id, shop_name, owner_name, owner_phone, sub_city,
              password_hash, password_salt, telegram_chat_id::text, is_verified, trusted_device_ids, language
       FROM shops WHERE id = $1::uuid LIMIT 1`,
      [target.id]
    );
    const shop = toPublicShop(refreshed.rows[0]);
    const sessionToken =
      input.purpose === 'register' || input.purpose === 'device_verify'
        ? await createSession(client, shop.id, 'owner', input.deviceId)
        : undefined;
    return { shop, sessionToken };
  });
}

export async function getSessionContext(databaseUrl: string, token: string): Promise<{ shop: PublicShop; role: SessionRole } | null> {
  const tokenHash = await sha256Hex(token);
  return withDbClient(databaseUrl, async (client) => {
    const result = await client.query<ShopRow & { session_role: SessionRole }>(
      `SELECT shops.id, shops.device_id, shop_name, owner_name, owner_phone, sub_city,
              password_hash, password_salt, telegram_chat_id::text, is_verified, trusted_device_ids, language,
              auth_sessions.role AS session_role
       FROM auth_sessions
       JOIN shops ON shops.id = auth_sessions.shop_id
       WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW() AND shops.is_verified = TRUE
       LIMIT 1`,
      [tokenHash]
    );
    const row = result.rows[0];
    return row ? { shop: toPublicShop(row), role: row.session_role === 'helper' ? 'helper' : 'owner' } : null;
  });
}

export async function revokeSession(databaseUrl: string, token: string): Promise<void> {
  const tokenHash = await sha256Hex(token);
  await withDbClient(databaseUrl, async (client) => {
    await client.query('UPDATE auth_sessions SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL', [tokenHash]);
  });
}

export async function createTelegramLinkForShop(
  env: AppBindings,
  shopId: string
): Promise<{ linkToken: string; botUsername: string; telegramLinked: boolean }> {
  return withTransaction(env.DATABASE_URL, async (client) => {
    const res = await client.query<{ telegram_chat_id: string | null }>('SELECT telegram_chat_id::text FROM shops WHERE id = $1::uuid LIMIT 1', [shopId]);
    const linkToken = await issueLinkTokenInTx(client, shopId);
    return {
      linkToken,
      botUsername: env.TELEGRAM_BOT_USERNAME || 'suqsmart_addis_bot',
      telegramLinked: Boolean(res.rows[0]?.telegram_chat_id),
    };
  });
}
