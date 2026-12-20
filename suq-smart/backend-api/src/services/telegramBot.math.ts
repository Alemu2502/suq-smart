import { BOT_COPY } from './telegramBot.copy';
import type { BotCommand, BotLanguage } from './telegramBot.service';

export interface DateRange {
  start: string | null;
  end: string | null;
  label: string;
}

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`;
}

function todayInAddis(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Addis_Ababa',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function getDateRange(command: BotCommand, args: string, lang: BotLanguage): DateRange | null {
  const today = todayInAddis();
  if (command === 'alltime') return { start: null, end: null, label: BOT_COPY[lang].allTimeLabel };
  if (command === 'custom') {
    const [from, to, ...extra] = args.trim().split(/\s+/);
    if (!from || !to || extra.length || !isValidDate(from) || !isValidDate(to) || from > to) return null;
    return { start: `${from}T00:00:00+03:00`, end: `${addDays(to, 1)}T00:00:00+03:00`, label: `${from} – ${to}` };
  }
  if (command === 'daily') return { start: `${today}T00:00:00+03:00`, end: `${addDays(today, 1)}T00:00:00+03:00`, label: today };
  if (command === 'weekly') {
    const sevenDaysAgo = addDays(today, -6);
    return { start: `${sevenDaysAgo}T00:00:00+03:00`, end: `${addDays(today, 1)}T00:00:00+03:00`, label: `${sevenDaysAgo} – ${today}` };
  }
  const monthStart = `${today.slice(0, 7)}-01`;
  return { start: `${monthStart}T00:00:00+03:00`, end: `${addDays(today, 1)}T00:00:00+03:00`, label: today.slice(0, 7) };
}

export function money(value: string | number): string {
  return `${Number(value).toLocaleString('en-US')} ETB`;
}

export function subtractMoney(a: string | number, b: string | number): number {
  return (Math.round(Number(a) * 100) - Math.round(Number(b) * 100)) / 100;
}

interface CreditBalanceEntry {
  total: number;
  entryType: 'dubie' | 'bidr' | 'adjustment';
  createdAt: string;
}

function readCreditEntries(value: unknown): CreditBalanceEntry[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry): CreditBalanceEntry[] => {
    if (!entry || typeof entry !== 'object') return [];
    const row = entry as Record<string, unknown>;
    const total = Number(row.total);
    if (!Number.isFinite(total)) return [];
    const entryType = row.entryType === 'bidr' || row.entryType === 'adjustment' ? row.entryType : 'dubie';
    return [{ total, entryType, createdAt: typeof row.createdAt === 'string' ? row.createdAt : '' }];
  });
}

export function splitCreditBalance(rawEntries: unknown, totalDebt: number): { dubie: number; bidr: number } {
  const entries = readCreditEntries(rawEntries).filter((entry) => entry.total > 0 && entry.entryType !== 'adjustment');
  const grossDubie = entries.filter((e) => e.entryType === 'dubie').reduce((sum, e) => sum + Math.round(e.total * 100), 0);
  const grossBidr = entries.filter((e) => e.entryType === 'bidr').reduce((sum, e) => sum + Math.round(e.total * 100), 0);
  const grossTotal = grossDubie + grossBidr;
  let paidCents = Math.max(0, grossTotal - Math.round(totalDebt * 100));
  let paidDubie = 0;
  let paidBidr = 0;

  for (const entry of [...entries].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    if (paidCents <= 0) break;
    const applied = Math.min(Math.round(entry.total * 100), paidCents);
    if (entry.entryType === 'bidr') paidBidr += applied;
    else paidDubie += applied;
    paidCents -= applied;
  }

  const debtCents = Math.max(0, Math.round(totalDebt * 100));
  return {
    dubie: (Math.max(0, grossDubie - paidDubie) + Math.max(0, debtCents - grossTotal)) / 100,
    bidr: Math.max(0, grossBidr - paidBidr) / 100,
  };
}

export function sumCreditCollected(entriesRows: Array<{ entries_json: unknown }>, start: string | null, end: string | null): number {
  const startMs = start ? new Date(start).getTime() : null;
  const endMs = end ? new Date(end).getTime() : null;
  let cents = 0;
  for (const row of entriesRows) {
    for (const entry of readCreditEntries(row.entries_json)) {
      if (entry.total >= 0 || entry.entryType === 'adjustment') continue;
      if (startMs !== null || endMs !== null) {
        const ts = new Date(entry.createdAt).getTime();
        if (!Number.isFinite(ts)) continue;
        if (startMs !== null && ts < startMs) continue;
        if (endMs !== null && ts >= endMs) continue;
      }
      cents += Math.round(-entry.total * 100);
    }
  }
  return cents / 100;
}
