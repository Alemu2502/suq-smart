import { withTransaction } from '../db/client';
import { AppError } from '../middleware/errorHandler';
import type { SignInHelperInput, SignInInput } from '../schemas/auth.schema';
import type { AppBindings } from '../types/env';
import { deriveSecret, equalHash, normalizeEtPhone, phoneVariants } from '../utils/crypto';
import {
  createSession,
  isTrustedDevice,
  toPublicShop,
  type PublicShop,
  type SessionRole,
  type ShopRow,
} from './authShared';
import { issueAndSendOtpToChat, issueLinkTokenInTx } from './otp.service';
import { clearRateLimit, inspectRateLimit, recordRateLimitFailure } from './rateLimit';

export type SignInOutcome =
  | { requiresDeviceOtp: false; shop: PublicShop; role: SessionRole; sessionToken: string }
  | {
      requiresDeviceOtp: true;
      purpose: 'register' | 'device_verify';
      shopId: string;
      telegramLinked: boolean;
      otpSent: boolean;
      linkToken?: string;
      botUsername: string;
    };

export async function signIn(env: AppBindings, input: SignInInput): Promise<SignInOutcome> {
  const phone = normalizeEtPhone(input.identifier);
  const botUsername = env.TELEGRAM_BOT_USERNAME || 'suqsmart_addis_bot';

  return withTransaction(env.DATABASE_URL, async (client) => {
    const rate = await inspectRateLimit(client, `sign-in:${phone}`);
    if (rate.locked) throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many sign-in attempts. Try again in 15 minutes.');

    const account = await client.query<ShopRow>(
      `SELECT id, device_id, shop_name, owner_name, owner_phone, sub_city,
              password_hash, password_salt, telegram_chat_id::text, is_verified, trusted_device_ids, language
       FROM shops WHERE owner_phone = ANY($1::text[]) LIMIT 1`,
      [phoneVariants(phone)]
    );
    const row = account.rows[0];
    const candidateHash = await deriveSecret(input.password, row?.password_salt ?? 'suq-smart-invalid-salt');
    if (!row?.password_hash || !equalHash(candidateHash, row.password_hash)) {
      await recordRateLimitFailure(client, rate);
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Phone number or password is incorrect');
    }

    await clearRateLimit(client, rate.identifierHash);

    if (!row.is_verified || !isTrustedDevice(row, input.deviceId)) {
      const purpose = !row.is_verified ? 'register' : 'device_verify';
      if (!row.telegram_chat_id) {
        const linkToken = await issueLinkTokenInTx(client, row.id);
        return { requiresDeviceOtp: true, purpose, shopId: row.id, telegramLinked: false, otpSent: false, linkToken, botUsername };
      }
      const otpSent = await issueAndSendOtpToChat(
        client,
        env.TELEGRAM_BOT_TOKEN,
        row.id,
        row.shop_name,
        Number(row.telegram_chat_id),
        purpose,
        input.deviceId
      );
      return { requiresDeviceOtp: true, purpose, shopId: row.id, telegramLinked: true, otpSent, botUsername };
    }

    const sessionToken = await createSession(client, row.id, 'owner', input.deviceId);
    return { requiresDeviceOtp: false, shop: toPublicShop(row), role: 'owner', sessionToken };
  });
}

export async function signInHelper(
  databaseUrl: string,
  input: SignInHelperInput
): Promise<{ shop: PublicShop; role: 'helper'; sessionToken: string }> {
  const phone = normalizeEtPhone(input.identifier);
  return withTransaction(databaseUrl, async (client) => {
    const rate = await inspectRateLimit(client, `sign-in-helper:${phone}`);
    if (rate.locked) throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many sign-in attempts. Try again in 15 minutes.');

    const account = await client.query<ShopRow>(
      `SELECT id, device_id, shop_name, owner_name, owner_phone, sub_city,
              password_hash, password_salt, telegram_chat_id::text, is_verified, trusted_device_ids, language
       FROM shops WHERE owner_phone = ANY($1::text[]) LIMIT 1`,
      [phoneVariants(phone)]
    );
    const row = account.rows[0];
    const helperRes = row
      ? await client.query<{ pin_hash: string; pin_salt: string }>(
          `SELECT pin_hash, pin_salt FROM users WHERE shop_id = $1::uuid AND role = 'helper' AND is_active = TRUE ORDER BY created_at ASC LIMIT 1`,
          [row.id]
        )
      : null;
    const helper = helperRes?.rows[0];
    const candidateHash = await deriveSecret(input.pin, helper?.pin_salt ?? 'suq-smart-invalid-helper-salt');
    if (!row || !helper || !equalHash(candidateHash, helper.pin_hash)) {
      await recordRateLimitFailure(client, rate);
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Shop phone number or Helper PIN is incorrect');
    }

    await clearRateLimit(client, rate.identifierHash);
    if (!row.is_verified) {
      throw new AppError(403, 'ACCOUNT_NOT_VERIFIED', 'Shop account is not verified yet. Ask the Owner to complete Telegram OTP verification.');
    }

    const sessionToken = await createSession(client, row.id, 'helper', input.deviceId);
    return { shop: toPublicShop(row), role: 'helper', sessionToken };
  });
}
