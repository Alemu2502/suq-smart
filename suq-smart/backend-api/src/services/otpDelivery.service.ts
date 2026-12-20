import type { PoolClient } from '@neondatabase/serverless';
import { AppError } from '../middleware/errorHandler';
import { generateLinkToken, generateSixDigitOtp, sha256Hex } from '../utils/crypto';
import type { OtpPurpose } from './otp.service';
import { sendTelegramMessage } from './telegram.service';

export const OTP_TTL_SECONDS = 10 * 60;
export const LINK_TOKEN_TTL_SECONDS = 15 * 60;

export async function issueLinkTokenInTx(
  client: PoolClient,
  shopId: string
): Promise<string> {
  const token = generateLinkToken();
  const tokenHash = await sha256Hex(`telegram_link:${token}`);
  const expiresAt = new Date(Date.now() + LINK_TOKEN_TTL_SECONDS * 1000).toISOString();

  await client.query(
    `UPDATE auth_otp_codes
     SET consumed_at = NOW()
     WHERE shop_id = $1::uuid AND purpose = 'telegram_link' AND consumed_at IS NULL`,
    [shopId]
  );
  await client.query(
    `INSERT INTO auth_otp_codes (shop_id, purpose, code_hash, expires_at)
     VALUES ($1::uuid, 'telegram_link', $2, $3)`,
    [shopId, tokenHash, expiresAt]
  );
  return token;
}

export async function issueAndSendOtpToChat(
  client: PoolClient,
  botToken: string | undefined,
  shopId: string,
  shopName: string,
  chatId: number,
  purpose: OtpPurpose,
  deviceId?: string
): Promise<boolean> {
  if (!botToken) {
    throw new AppError(503, 'TELEGRAM_NOT_CONFIGURED', 'Telegram OTP delivery is not configured on the server');
  }
  const code = generateSixDigitOtp();
  const codeHash = await sha256Hex(`${purpose}:${code}`);
  const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000).toISOString();

  await client.query(
    `UPDATE auth_otp_codes
     SET consumed_at = NOW()
     WHERE shop_id = $1::uuid AND purpose = $2 AND consumed_at IS NULL`,
    [shopId, purpose]
  );
  await client.query(
    `INSERT INTO auth_otp_codes (shop_id, purpose, code_hash, device_id, expires_at)
     VALUES ($1::uuid, $2, $3, $4, $5)`,
    [shopId, purpose, codeHash, deviceId ?? null, expiresAt]
  );

  const label =
    purpose === 'register'
      ? 'Shop Registration Verification'
      : purpose === 'device_verify'
        ? 'New Device Sign-In Verification'
        : 'Owner PIN Reset Verification';

  const message =
    `SuqSmart Security Code\n` +
    `${shopName} — ${label}\n\n` +
    `OTP Code: ${code}\n\n` +
    `Expires in 10 minutes. Never share this code with anyone.`;

  return sendTelegramMessage(botToken, chatId, message, { parseMode: null });
}
