import type { PoolClient } from '@neondatabase/serverless';
import { withDbClient, withTransaction } from '../db/client';
import { AppError } from '../middleware/errorHandler';
import type { RegisterShopInput, SignInInput } from '../schemas/auth.schema';

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const PBKDF2_ITERATIONS = 600_000;

export interface PublicShop {
  id: string;
  shopName: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail?: string;
  subCity: string;
  referralCode: string;
}

interface ShopRow {
  id: string;
  shop_name: string;
  owner_name: string;
  owner_phone: string | null;
  owner_email: string | null;
  sub_city: string;
  referral_code: string;
  password_hash: string | null;
  password_salt: string | null;
}

export interface AuthResult {
  shop: PublicShop;
  sessionToken: string;
}

function randomHex(byteCount: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(byteCount));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function deriveSecret(value: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(value),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new TextEncoder().encode(salt),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    key,
    256
  );
  return Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function equalHash(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function normalizeContact(identifier: string): { email?: string; phone?: string } {
  const value = identifier.trim();
  if (value.includes('@')) {
    const email = value.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new AppError(400, 'INVALID_IDENTIFIER', 'Enter a valid email address or Ethiopian phone number');
    }
    return { email };
  }

  const cleaned = value.replace(/[^\d+]/g, '');
  const digits = cleaned.replace(/\D/g, '');
  let phone: string;
  if (/^(09|07)\d{8}$/.test(digits)) {
    phone = `+251${digits.slice(1)}`;
  } else if (/^251[79]\d{8}$/.test(digits)) {
    phone = `+${digits}`;
  } else if (/^\+251[79]\d{8}$/.test(cleaned)) {
    phone = cleaned;
  } else {
    throw new AppError(400, 'INVALID_IDENTIFIER', 'Enter a valid email address or Ethiopian phone number');
  }
  return { phone };
}

function phoneVariants(phone: string): string[] {
  const digits = phone.replace(/\D/g, '');
  const local = digits.startsWith('251') ? `0${digits.slice(3)}` : phone;
  return Array.from(new Set([phone, local, digits]));
}

function toPublicShop(row: ShopRow): PublicShop {
  return {
    id: row.id,
    shopName: row.shop_name,
    ownerName: row.owner_name,
    ownerPhone: row.owner_phone ?? '',
    ...(row.owner_email ? { ownerEmail: row.owner_email } : {}),
    subCity: row.sub_city,
    referralCode: row.referral_code,
  };
}

async function createSession(client: PoolClient, shopId: string): Promise<string> {
  const token = randomHex(32);
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
  await client.query(
    `INSERT INTO auth_sessions (token_hash, shop_id, expires_at)
     VALUES ($1, $2, $3)`,
    [tokenHash, shopId, expiresAt]
  );
  return token;
}

export async function registerShop(
  databaseUrl: string,
  input: RegisterShopInput
): Promise<AuthResult> {
  const contact = normalizeContact(input.identifier);
  const passwordSalt = randomHex(16);
  const pinSalt = randomHex(16);
  const [passwordHash, pinHash] = await Promise.all([
    deriveSecret(input.password, passwordSalt),
    deriveSecret(input.ownerPin, pinSalt),
  ]);
  const shopId = crypto.randomUUID();
  const referralCode = `SUQ-${crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;

  try {
    return await withTransaction(databaseUrl, async (client) => {
      let referredByShopId: string | null = null;
      if (input.referralCode) {
        const referral = await client.query<{ id: string }>(
          'SELECT id FROM shops WHERE UPPER(referral_code) = UPPER($1) LIMIT 1',
          [input.referralCode]
        );
        referredByShopId = referral.rows[0]?.id ?? null;
      }

      const inserted = await client.query<ShopRow>(
        `INSERT INTO shops (
           id, device_id, shop_name, sub_city, owner_name, owner_phone, owner_email,
           password_hash, password_salt, referral_code, referred_by_shop_id, tier
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'starter')
         RETURNING id, shop_name, owner_name, owner_phone, owner_email, sub_city,
                   referral_code, password_hash, password_salt`,
        [
          shopId,
          input.deviceId,
          input.shopName,
          input.subCity,
          input.ownerName,
          contact.phone ?? null,
          contact.email ?? null,
          passwordHash,
          passwordSalt,
          referralCode,
          referredByShopId,
        ]
      );
      await client.query(
        `INSERT INTO users (id, shop_id, name, role, pin_hash, pin_salt)
         VALUES ($1, $2, $3, 'owner', $4, $5)`,
        [crypto.randomUUID(), shopId, input.ownerName, pinHash, pinSalt]
      );
      const sessionToken = await createSession(client, shopId);
      return { shop: toPublicShop(inserted.rows[0]), sessionToken };
    });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      throw new AppError(409, 'ACCOUNT_EXISTS', 'An account already uses this email, phone, or device');
    }
    throw error;
  }
}

export async function signIn(databaseUrl: string, input: SignInInput): Promise<AuthResult> {
  const contact = normalizeContact(input.identifier);
  const normalizedIdentifier = contact.email ?? contact.phone ?? input.identifier.trim().toLowerCase();
  const identifierHash = await sha256Hex(normalizedIdentifier);
  const result = await withTransaction(databaseUrl, async (client) => {
    await client.query(
      `INSERT INTO auth_login_attempts (identifier_hash)
       VALUES ($1)
       ON CONFLICT (identifier_hash) DO NOTHING`,
      [identifierHash]
    );
    const attemptRow = await client.query<{ attempts: number; window_started_at: string; locked_until: string | null }>(
      `SELECT attempts, window_started_at, locked_until
       FROM auth_login_attempts
       WHERE identifier_hash = $1
       FOR UPDATE`,
      [identifierHash]
    );
    const currentAttempt = attemptRow.rows[0];
    if (currentAttempt?.locked_until && new Date(currentAttempt.locked_until).getTime() > Date.now()) {
      return { error: 'RATE_LIMITED' as const };
    }
    const windowExpired = !currentAttempt || Date.now() - new Date(currentAttempt.window_started_at).getTime() >= LOGIN_WINDOW_MS;

    const account = contact.email
      ? await client.query<ShopRow>(
          `SELECT id, shop_name, owner_name, owner_phone, owner_email, sub_city,
                  referral_code, password_hash, password_salt
           FROM shops WHERE LOWER(owner_email) = $1 LIMIT 1`,
          [contact.email]
        )
      : await client.query<ShopRow>(
          `SELECT id, shop_name, owner_name, owner_phone, owner_email, sub_city,
                  referral_code, password_hash, password_salt
           FROM shops WHERE owner_phone = ANY($1::text[]) LIMIT 1`,
          [phoneVariants(contact.phone ?? '')]
        );
    const row = account.rows[0];
    const candidateHash = await deriveSecret(input.password, row?.password_salt ?? 'suq-smart-invalid-account-salt');
    const valid = Boolean(row?.password_hash && equalHash(candidateHash, row.password_hash));

    if (!row || !valid) {
      const attempts = (windowExpired || !currentAttempt ? 0 : currentAttempt.attempts) + 1;
      await client.query(
        `UPDATE auth_login_attempts
         SET attempts = $2,
             window_started_at = CASE WHEN $3 THEN NOW() ELSE window_started_at END,
             locked_until = CASE WHEN $2 >= $4 THEN NOW() + INTERVAL '15 minutes' ELSE NULL END
         WHERE identifier_hash = $1`,
        [identifierHash, attempts, windowExpired, MAX_LOGIN_ATTEMPTS]
      );
      return { error: 'INVALID_CREDENTIALS' as const };
    }

    await client.query('DELETE FROM auth_login_attempts WHERE identifier_hash = $1', [identifierHash]);
    const sessionToken = await createSession(client, row.id);
    return { shop: toPublicShop(row), sessionToken };
  });

  if ('error' in result) {
    if (result.error === 'RATE_LIMITED') {
      throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many sign-in attempts. Try again in 15 minutes.');
    }
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email/phone or password is incorrect');
  }
  return result;
}

export async function getSessionShop(databaseUrl: string, token: string): Promise<PublicShop | null> {
  const tokenHash = await sha256Hex(token);
  return withDbClient(databaseUrl, async (client) => {
    const result = await client.query<ShopRow>(
      `SELECT shops.id, shop_name, owner_name, owner_phone, owner_email, sub_city,
              referral_code, password_hash, password_salt
       FROM auth_sessions
       JOIN shops ON shops.id = auth_sessions.shop_id
       WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()
       LIMIT 1`,
      [tokenHash]
    );
    return result.rows[0] ? toPublicShop(result.rows[0]) : null;
  });
}

export async function revokeSession(databaseUrl: string, token: string): Promise<void> {
  const tokenHash = await sha256Hex(token);
  await withDbClient(databaseUrl, async (client) => {
    await client.query(
      'UPDATE auth_sessions SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL',
      [tokenHash]
    );
  });
}

async function passwordProtectedPinUpdate(
  databaseUrl: string,
  shopId: string,
  role: 'owner' | 'helper',
  currentPassword: string,
  newPin: string
): Promise<void> {
  const pinSalt = randomHex(16);
  const pinHash = await deriveSecret(newPin, pinSalt);
  const identifierHash = await sha256Hex(`pin-reset:${shopId}`);
  const result = await withTransaction(databaseUrl, async (client) => {
    await client.query(
      `INSERT INTO auth_login_attempts (identifier_hash)
       VALUES ($1)
       ON CONFLICT (identifier_hash) DO NOTHING`,
      [identifierHash]
    );
    const attemptResult = await client.query<{ attempts: number; window_started_at: string; locked_until: string | null }>(
      `SELECT attempts, window_started_at, locked_until
       FROM auth_login_attempts
       WHERE identifier_hash = $1
       FOR UPDATE`,
      [identifierHash]
    );
    const attempt = attemptResult.rows[0];
    if (attempt?.locked_until && new Date(attempt.locked_until).getTime() > Date.now()) {
      return { error: 'RATE_LIMITED' as const };
    }

    const account = await client.query<{ password_hash: string | null; password_salt: string | null; owner_name: string }>(
      'SELECT password_hash, password_salt, owner_name FROM shops WHERE id = $1 FOR UPDATE',
      [shopId]
    );
    const row = account.rows[0];
    const candidateHash = await deriveSecret(
      currentPassword,
      row?.password_salt ?? 'suq-smart-invalid-account-salt'
    );
    if (!row?.password_hash || !equalHash(candidateHash, row.password_hash)) {
      const windowExpired = !attempt || Date.now() - new Date(attempt.window_started_at).getTime() >= LOGIN_WINDOW_MS;
      const attempts = (windowExpired || !attempt ? 0 : attempt.attempts) + 1;
      await client.query(
        `UPDATE auth_login_attempts
         SET attempts = $2,
             window_started_at = CASE WHEN $3 THEN NOW() ELSE window_started_at END,
             locked_until = CASE WHEN $2 >= $4 THEN NOW() + INTERVAL '15 minutes' ELSE NULL END
         WHERE identifier_hash = $1`,
        [identifierHash, attempts, windowExpired, MAX_LOGIN_ATTEMPTS]
      );
      return { error: 'INVALID_PASSWORD' as const };
    }

    await client.query('DELETE FROM auth_login_attempts WHERE identifier_hash = $1', [identifierHash]);
    const existing = await client.query<{ id: string }>(
      `SELECT id FROM users
       WHERE shop_id = $1 AND role = $2
       ORDER BY created_at ASC LIMIT 1 FOR UPDATE`,
      [shopId, role]
    );
    if (existing.rows[0]) {
      await client.query(
        'UPDATE users SET pin_hash = $1, pin_salt = $2, is_active = TRUE WHERE id = $3',
        [pinHash, pinSalt, existing.rows[0].id]
      );
    } else {
      await client.query(
        `INSERT INTO users (id, shop_id, name, role, pin_hash, pin_salt)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [crypto.randomUUID(), shopId, role === 'owner' ? row.owner_name : 'Cashier', role, pinHash, pinSalt]
      );
    }
    return { status: 'ok' as const };
  });

  if ('error' in result) {
    if (result.error === 'RATE_LIMITED') {
      throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many verification attempts. Try again in 15 minutes.');
    }
    throw new AppError(401, 'PASSWORD_VERIFICATION_FAILED', 'Shop account password is incorrect');
  }
}

export async function resetOwnerShopPin(
  databaseUrl: string,
  shopId: string,
  currentPassword: string,
  newPin: string
): Promise<void> {
  return passwordProtectedPinUpdate(databaseUrl, shopId, 'owner', currentPassword, newPin);
}

export async function resetShopPin(
  databaseUrl: string,
  shopId: string,
  role: 'helper',
  currentPassword: string,
  newPin: string
): Promise<void> {
  return passwordProtectedPinUpdate(databaseUrl, shopId, role, currentPassword, newPin);
}

export const authSessionTtlSeconds = SESSION_TTL_SECONDS;
