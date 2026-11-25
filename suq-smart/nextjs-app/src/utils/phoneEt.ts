import { Customer, Language } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { formatEtDate } from '@/utils/ethiopianDate';

export function sanitizeEtPhone(raw: string): string {
  const cleaned = raw.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) return '+' + cleaned.slice(1).replace(/\D/g, '').slice(0, 12);
  const digits = cleaned.replace(/\D/g, '');
  if (digits.startsWith('251')) return '+' + digits.slice(0, 12);
  return digits.slice(0, 10);
}

export function isValidEtPhone(raw: string): boolean {
  const s = sanitizeEtPhone(raw.trim());
  return /^(09|07)\d{8}$/.test(s) || /^\+251(9|7)\d{8}$/.test(s);
}

export function toIntlPhone(raw?: string): string | null {
  if (!raw) return null;
  const s = sanitizeEtPhone(raw.trim());
  if (/^\+251(9|7)\d{8}$/.test(s)) return s;
  if (/^(09|07)\d{8}$/.test(s)) return `+251${s.slice(1)}`;
  return null;
}

export function calcCustomerSplit(c: Customer) {
  const pos = (c.entries ?? []).filter((e) => e.total > 0);
  if (pos.length === 0) return { grossDubie: c.totalDebt, paidDubie: 0, remDubie: c.totalDebt, grossBidr: 0, paidBidr: 0, remBidr: 0 };

  const grossDubie = Math.round(pos.filter((e) => (e.entryType ?? 'dubie') === 'dubie').reduce((s, e) => s + e.total, 0) * 100) / 100;
  const grossBidr = Math.round(pos.filter((e) => e.entryType === 'bidr').reduce((s, e) => s + e.total, 0) * 100) / 100;
  let paidLeft = Math.max(0, Math.round((grossDubie + grossBidr - c.totalDebt) * 100) / 100);
  let paidDubie = 0;
  let paidBidr = 0;

  const oldestFirst = [...pos].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const e of oldestFirst) {
    if (paidLeft <= 0) break;
    const applied = Math.min(e.total, paidLeft);
    if (e.entryType === 'bidr') paidBidr = Math.round((paidBidr + applied) * 100) / 100;
    else paidDubie = Math.round((paidDubie + applied) * 100) / 100;
    paidLeft = Math.round((paidLeft - applied) * 100) / 100;
  }

  return {
    grossDubie,
    paidDubie,
    remDubie: Math.max(0, Math.round((grossDubie - paidDubie) * 100) / 100),
    grossBidr,
    paidBidr,
    remBidr: Math.max(0, Math.round((grossBidr - paidBidr) * 100) / 100),
  };
}

export function buildReminderText(lang: Language, shop: string, cust: Customer): string {
  const sName = formatDisplayName(shop, lang), cName = formatDisplayName(cust.name, lang);
  const taken = (cust.entries ?? []).filter((e) => e.total > 0);
  const lines = taken.map((e) => `• ${formatDisplayName(e.itemName, lang)}${e.entryType !== 'bidr' ? ` x${e.qty} (${e.unitPrice})` : ''} = ${e.total.toLocaleString()} ETB`).join('\n');
  const detail = lines ? `\n${lines}\n` : ' ';
  return `${sName} — ${cName}:${detail}${t(lang, 'totalOwed')}: ${cust.totalDebt.toLocaleString()} ETB (${formatEtDate(new Date(), lang)})`;
}
