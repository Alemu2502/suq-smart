import type { PoolClient } from '@neondatabase/serverless';
import { withTransaction } from '../db/client';
import { AppError } from '../middleware/errorHandler';
import type { ChangePasswordInput, ResetCashierPinInput, ResetOwnerPinInput, ResetPasswordInput, VerifyPinInput } from '../schemas/auth.schema';
import { deriveSecret, equalHash, normalizeEtPhone, phoneVariants, randomHex, sha256Hex } from '../utils/crypto';
import type { SessionRole } from './authShared';
import { consumeOtpInTx } from './otp.service';
import { clearRateLimit, inspectRateLimit, recordRateLimitFailure } from './rateLimit';

async function upsertRolePin(client: PoolClient, shopId: string, role: SessionRole, ownerName: string, newPin: string): Promise<void> {
  const pinSalt = randomHex(16);
  const pinHash = await deriveSecret(newPin, pinSalt);
  const existing = await client.query<{ id: string }>(
    `SELECT id FROM users WHERE shop_id = $1::uuid AND role = $2 ORDER BY created_at ASC LIMIT 1 FOR UPDATE`,
    [shopId, role]
  );
  const isOwner = role === 'owner';
  if (existing.rows[0]) {
    await client.query('UPDATE users SET pin_hash = $1, pin_salt = $2, is_active = TRUE WHERE id = $3::uuid', [pinHash, pinSalt, existing.rows[0].id]);
  } else {
    await client.query(
      `INSERT INTO users (id, shop_id, name, role, pin_hash, pin_salt, can_view_profit, can_void_sales, can_edit_prices)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [crypto.randomUUID(), shopId, isOwner ? ownerName : 'Cashier', role, pinHash, pinSalt, isOwner, isOwner, isOwner]
    );
  }
}

export async function changeOwnerPassword(databaseUrl: string, shopId: string, currentToken: string, input: ChangePasswordInput): Promise<void> {
  if (input.currentPassword === input.newPassword) {
    throw new AppError(400, 'PASSWORD_REUSE', 'New password must be different from your current password');
  }
  const currentTokenHash = await sha256Hex(currentToken);
  const newSalt = randomHex(16);
  const newHash = await deriveSecret(input.newPassword, newSalt);

  await withTransaction(databaseUrl, async (client) => {
    const rate = await inspectRateLimit(client, `pw-change:${shopId}`);
    if (rate.locked) throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many password attempts. Try again in 15 minutes.');

    const res = await client.query<{ password_hash: string | null; password_salt: string | null }>(
      'SELECT password_hash, password_salt FROM shops WHERE id = $1::uuid FOR UPDATE',
      [shopId]
    );
    const row = res.rows[0];
    const candidateHash = await deriveSecret(input.currentPassword, row?.password_salt ?? 'suq-smart-invalid-salt');
    if (!row?.password_hash || !equalHash(candidateHash, row.password_hash)) {
      await recordRateLimitFailure(client, rate);
      throw new AppError(401, 'INVALID_PASSWORD', 'Current password is incorrect');
    }

    await clearRateLimit(client, rate.identifierHash);
    await Promise.all([
      client.query('UPDATE shops SET password_hash = $1, password_salt = $2 WHERE id = $3::uuid', [newHash, newSalt, shopId]),
      client.query(`UPDATE users SET password_hash = $1, password_salt = $2 WHERE shop_id = $3::uuid AND role = 'owner'`, [newHash, newSalt, shopId]),
      client.query(`UPDATE auth_sessions SET revoked_at = NOW() WHERE shop_id = $1::uuid AND token_hash <> $2 AND revoked_at IS NULL`, [shopId, currentTokenHash]),
    ]);
  });
}

export async function resetOwnerPasswordWithOtp(databaseUrl: string, input: ResetPasswordInput): Promise<void> {
  const phone = normalizeEtPhone(input.identifier);
  const newSalt = randomHex(16);
  const newHash = await deriveSecret(input.newPassword, newSalt);

  await withTransaction(databaseUrl, async (client) => {
    const shopRes = await client.query<{ id: string; password_hash: string | null; password_salt: string | null }>(
      'SELECT id::text, password_hash, password_salt FROM shops WHERE owner_phone = ANY($1::text[]) LIMIT 1 FOR UPDATE',
      [phoneVariants(phone)]
    );
    const shop = shopRes.rows[0];
    if (!shop) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop account not found');
    await consumeOtpInTx(client, shop.id, 'pin_reset', input.otpCode);

    if (shop.password_hash && shop.password_salt) {
      const samePwHash = await deriveSecret(input.newPassword, shop.password_salt);
      if (equalHash(samePwHash, shop.password_hash)) {
        throw new AppError(400, 'PASSWORD_REUSE', 'New password must be different from your current password');
      }
    }

    await Promise.all([
      client.query('UPDATE shops SET password_hash = $1, password_salt = $2 WHERE id = $3::uuid', [newHash, newSalt, shop.id]),
      client.query(`UPDATE users SET password_hash = $1, password_salt = $2 WHERE shop_id = $3::uuid AND role = 'owner'`, [newHash, newSalt, shop.id]),
      client.query(`UPDATE auth_sessions SET revoked_at = NOW() WHERE shop_id = $1::uuid AND revoked_at IS NULL`, [shop.id]),
    ]);
  });
}

export async function resetOwnerShopPin(databaseUrl: string, input: ResetOwnerPinInput): Promise<void> {
  if (input.currentOwnerPin && input.currentOwnerPin === input.newPin) {
    throw new AppError(400, 'PIN_REUSE', 'New PIN must be different from your current PIN');
  }
  await withTransaction(databaseUrl, async (client) => {
    const rate = await inspectRateLimit(client, `pin-reset-owner:${input.shopId}`);
    if (rate.locked) throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Try again in 15 minutes.');

    const [shopRes, ownerRes] = await Promise.all([
      client.query<{ password_hash: string | null; password_salt: string | null; owner_name: string }>(
        'SELECT password_hash, password_salt, owner_name FROM shops WHERE id = $1::uuid FOR UPDATE',
        [input.shopId]
      ),
      client.query<{ pin_hash: string; pin_salt: string }>(`SELECT pin_hash, pin_salt FROM users WHERE shop_id = $1::uuid AND role = 'owner' LIMIT 1`, [input.shopId]),
    ]);
    const shop = shopRes.rows[0];
    if (!shop) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found');
    const ownerRow = ownerRes.rows[0];

    if (input.otpCode) {
      await consumeOtpInTx(client, input.shopId, 'pin_reset', input.otpCode);
    } else if (input.currentOwnerPin) {
      const pinHash = await deriveSecret(input.currentOwnerPin, ownerRow?.pin_salt ?? 'invalid');
      if (!ownerRow || !equalHash(pinHash, ownerRow.pin_hash)) {
        await recordRateLimitFailure(client, rate);
        throw new AppError(401, 'INVALID_PIN', 'Current Owner PIN is incorrect');
      }
    } else if (input.currentPassword) {
      const pwHash = await deriveSecret(input.currentPassword, shop.password_salt ?? 'invalid');
      if (!shop.password_hash || !equalHash(pwHash, shop.password_hash)) {
        await recordRateLimitFailure(client, rate);
        throw new AppError(401, 'PASSWORD_VERIFICATION_FAILED', 'Shop account password is incorrect');
      }
    }

    if (ownerRow && equalHash(await deriveSecret(input.newPin, ownerRow.pin_salt), ownerRow.pin_hash)) {
      throw new AppError(400, 'PIN_REUSE', 'New PIN must be different from your current PIN');
    }

    await clearRateLimit(client, rate.identifierHash);
    await upsertRolePin(client, input.shopId, 'owner', shop.owner_name, input.newPin);
  });
}

export async function resetCashierShopPin(databaseUrl: string, shopId: string, input: ResetCashierPinInput): Promise<void> {
  if (input.currentOwnerPin === input.newPin) {
    throw new AppError(400, 'PIN_CONFLICT', 'Helper PIN must be different from Owner PIN');
  }
  await withTransaction(databaseUrl, async (client) => {
    const rate = await inspectRateLimit(client, `pin-reset-cashier:${shopId}`);
    if (rate.locked) throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Try again in 15 minutes.');

    const ownerRes = await client.query<{ pin_hash: string; pin_salt: string; name: string }>(
      `SELECT pin_hash, pin_salt, name FROM users WHERE shop_id = $1::uuid AND role = 'owner' LIMIT 1 FOR UPDATE`,
      [shopId]
    );
    const owner = ownerRes.rows[0];
    if (!owner || !equalHash(await deriveSecret(input.currentOwnerPin, owner.pin_salt), owner.pin_hash)) {
      await recordRateLimitFailure(client, rate);
      throw new AppError(401, 'INVALID_PIN', 'Current Owner PIN is incorrect');
    }

    await clearRateLimit(client, rate.identifierHash);
    await upsertRolePin(client, shopId, 'helper', owner.name, input.newPin);
    await client.query(`UPDATE auth_sessions SET revoked_at = NOW() WHERE shop_id = $1::uuid AND role = 'helper' AND revoked_at IS NULL`, [shopId]);
  });
}

export async function verifyUserPin(databaseUrl: string, input: VerifyPinInput): Promise<{ valid: boolean; canViewProfit: boolean }> {
  return withTransaction(databaseUrl, async (client) => {
    const rate = await inspectRateLimit(client, `pin-unlock:${input.shopId}`);
    if (rate.locked) throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many PIN attempts. Locked for 15 minutes.');

    const res = await client.query<{ pin_hash: string; pin_salt: string; can_view_profit: boolean }>(
      `SELECT pin_hash, pin_salt, can_view_profit FROM users WHERE shop_id = $1::uuid AND role = $2 AND is_active = TRUE ORDER BY created_at ASC LIMIT 1`,
      [input.shopId, input.role]
    );
    const row = res.rows[0];
    if (!row || !equalHash(await deriveSecret(input.pin, row.pin_salt), row.pin_hash)) {
      await recordRateLimitFailure(client, rate, 3);
      return { valid: false, canViewProfit: false };
    }

    await clearRateLimit(client, rate.identifierHash);
    return { valid: true, canViewProfit: row.can_view_profit };
  });
}
