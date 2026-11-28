import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';
import { PinLockState, PinRecord } from '@/types/pos';

const APP_PEPPER = 'suqsmart-et-rbac-v2';
export const MAX_PIN_ATTEMPTS = 3;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

export function getPinRecordKey(shopId: string, role: 'owner' | 'helper'): string {
  return `pin_record:${shopId}:${role}`;
}

export function getPinLockKey(shopId: string, action: 'unlock' | 'change'): string {
  return `pin_${action}_lock:${shopId}`;
}

export async function migrateLegacyPinMetadata(shopId: string): Promise<void> {
  const entries: Array<[string, string]> = [
    ['owner_pin_record', getPinRecordKey(shopId, 'owner')],
    ['helper_pin_record', getPinRecordKey(shopId, 'helper')],
    ['pin_unlock_lock', getPinLockKey(shopId, 'unlock')],
    ['pin_change_lock', getPinLockKey(shopId, 'change')],
  ];
  await Promise.all(entries.map(async ([legacyKey, scopedKey]) => {
    const [scoped, legacy] = await Promise.all([
      idbGetMeta<unknown>(scopedKey),
      idbGetMeta<unknown>(legacyKey),
    ]);
    if (scoped === null && legacy !== null) await idbSetMeta(scopedKey, legacy);
  }));
}

export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  return sha256Hex(`${APP_PEPPER}:${salt}:${pin}`);
}

export async function createPinRecord(pin: string): Promise<PinRecord> {
  const salt = generateSalt();
  const hash = await hashPin(pin, salt);
  return { hash, salt };
}

/**
 * High-Signal Architecture: Constant-time bitwise XOR comparison.
 * Prevents timing side-channel attacks by evaluating every byte regardless of early mismatch.
 */
export async function verifyPin(
  candidatePin: string,
  salt: string,
  storedHash: string
): Promise<boolean> {
  const candidateHash = await hashPin(candidatePin, salt);
  if (candidateHash.length !== storedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < candidateHash.length; i++) {
    diff |= candidateHash.charCodeAt(i) ^ storedHash.charCodeAt(i);
  }
  return diff === 0;
}

export async function getPinLockState(lockKey: string): Promise<PinLockState> {
  const saved = await idbGetMeta<PinLockState>(lockKey);
  if (!saved) return { attempts: 0, lockUntil: 0 };
  if (saved.lockUntil > 0 && saved.lockUntil <= Date.now()) {
    const reset: PinLockState = { attempts: 0, lockUntil: 0 };
    await idbSetMeta(lockKey, reset);
    return reset;
  }
  return saved;
}

export async function recordFailedPinAttempt(lockKey: string): Promise<PinLockState> {
  const current = await getPinLockState(lockKey);
  const nextAttempts = current.attempts + 1;
  const locked = nextAttempts >= MAX_PIN_ATTEMPTS;
  const nextState: PinLockState = {
    attempts: nextAttempts,
    lockUntil: locked ? Date.now() + LOCKOUT_DURATION_MS : 0,
  };
  await idbSetMeta(lockKey, nextState);
  return nextState;
}

export async function clearPinLockState(lockKey: string): Promise<void> {
  await idbSetMeta<PinLockState>(lockKey, { attempts: 0, lockUntil: 0 });
}
