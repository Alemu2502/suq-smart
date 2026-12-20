import type { PoolClient } from '@neondatabase/serverless';
import { sha256Hex } from '../utils/crypto';

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export interface AttemptStatus {
  locked: boolean;
  attempts: number;
  windowExpired: boolean;
  identifierHash: string;
}

export async function inspectRateLimit(
  client: PoolClient,
  scopeKey: string
): Promise<AttemptStatus> {
  const identifierHash = await sha256Hex(scopeKey);
  await client.query(
    `INSERT INTO auth_login_attempts (identifier_hash)
     VALUES ($1)
     ON CONFLICT (identifier_hash) DO NOTHING`,
    [identifierHash]
  );
  const res = await client.query<{
    attempts: number;
    window_started_at: string;
    locked_until: string | null;
  }>(
    `SELECT attempts, window_started_at, locked_until
     FROM auth_login_attempts
     WHERE identifier_hash = $1
     FOR UPDATE`,
    [identifierHash]
  );
  const row = res.rows[0];
  const locked = Boolean(
    row?.locked_until && new Date(row.locked_until).getTime() > Date.now()
  );
  const windowExpired =
    !row || Date.now() - new Date(row.window_started_at).getTime() >= LOGIN_WINDOW_MS;

  return {
    locked,
    attempts: row?.attempts ?? 0,
    windowExpired,
    identifierHash,
  };
}

export async function recordRateLimitFailure(
  client: PoolClient,
  status: AttemptStatus,
  maxAttempts = MAX_ATTEMPTS
): Promise<number> {
  const nextAttempts = (status.windowExpired ? 0 : status.attempts) + 1;
  await client.query(
    `UPDATE auth_login_attempts
     SET attempts = $2::int,
         window_started_at = CASE WHEN $3::boolean THEN NOW() ELSE window_started_at END,
         locked_until = CASE WHEN $2::int >= $4::int THEN NOW() + INTERVAL '15 minutes' ELSE NULL END
     WHERE identifier_hash = $1`,
    [status.identifierHash, nextAttempts, status.windowExpired, maxAttempts]
  );
  return nextAttempts;
}

export async function clearRateLimit(
  client: PoolClient,
  identifierHash: string
): Promise<void> {
  await client.query('DELETE FROM auth_login_attempts WHERE identifier_hash = $1', [
    identifierHash,
  ]);
}
