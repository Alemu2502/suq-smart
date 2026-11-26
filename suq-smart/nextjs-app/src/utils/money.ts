/**
 * High-Signal Architecture: Integer-Cent Fixed-Precision Currency Engine.
 * Eliminates IEEE-754 binary floating-point rounding drift (e.g. 0.1 + 0.2 !== 0.3)
 * across all retail POS cart totals, profit calculations, and credit ledger balances.
 */

export function toCents(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  if (!Number.isFinite(cents)) return 0;
  return Math.round(cents) / 100;
}

export function roundMoney(amount: number): number {
  return fromCents(toCents(amount));
}

export function addMoney(a: number, b: number): number {
  return fromCents(toCents(a) + toCents(b));
}

export function subMoney(a: number, b: number): number {
  return fromCents(toCents(a) - toCents(b));
}

export function mulMoney(unitPrice: number, qty: number): number {
  return fromCents(Math.round(toCents(unitPrice) * qty));
}

export function sumMoney(values: number[]): number {
  const totalCents = values.reduce((acc, v) => acc + toCents(v), 0);
  return fromCents(totalCents);
}

export function clampQty(qty: number): number {
  if (!Number.isFinite(qty) || qty <= 0) return 0;
  return Math.round(qty * 100) / 100;
}
