import { CreditEntry, Customer, Language, Product, UserRole } from '@/types/pos';
import { makeUuid } from '@/db/syncEngine';
import { addMoney, roundMoney, subMoney } from './money';
import { LoanChannel } from '@/components/pos/AddCustomerForm';

export const CHANNEL_TAG: Record<Language, Record<LoanChannel, string>> = {
  am: { cash: 'ጥሬ ብር ብድር', telebirr: 'Telebirr ብድር', mpesa: 'M-Pesa ብድር', bank: 'CBE / ባንክ ብድር' },
  om: { cash: 'Liqii Callaa', telebirr: 'Liqii Telebirr', mpesa: 'Liqii M-Pesa', bank: 'Liqii Baankii' },
  ti: { cash: 'ልቃሕ ጥረ ገንዘብ', telebirr: 'ልቃሕ Telebirr', mpesa: 'ልቃሕ M-Pesa', bank: 'ልቃሕ ባንኪ' },
  en: { cash: 'Cash Loan', telebirr: 'Telebirr Loan', mpesa: 'M-Pesa Loan', bank: 'Bank / CBE Loan' },
};

export const ROLE_TAG: Record<Language, Record<UserRole, string>> = {
  am: { owner: 'ባለቤት', helper: 'ረዳት' },
  om: { owner: 'Abbaa Suuqii', helper: 'Gargaaraa' },
  ti: { owner: 'ዋና', helper: 'ሓጋዚ' },
  en: { owner: 'Owner', helper: 'Helper' },
};

export const PAID_LABEL: Record<Language, string> = {
  am: 'የተከፈለ ክፍያ',
  om: 'Kaffaltii Kaffalame',
  ti: 'ዝተኸፍለ ክፍሊት',
  en: 'Partial Payment Paid',
};

const BALANCE_ADJUSTMENT_LABEL: Record<Language, string> = {
  am: 'የቀሪ ሂሳብ ማስተካከያ',
  om: 'Sirreeffama Idaʼama Liqii',
  ti: 'ምትዕርራይ ዝተረፈ ሒሳብ',
  en: 'Balance Adjustment',
};

export function upsertCustomerDebt(
  customers: Customer[], shopId: string, amount: number, entries: CreditEntry[],
  customerId: string | null, newCust?: { name: string; phone: string }
): { next: Customer[]; changed?: Customer; isNew: boolean } {
  const nowIso = new Date().toISOString();
  if (customerId) {
    let changed: Customer | undefined;
    const next = customers.map((c) => c.id !== customerId ? c : (changed = {
      ...c, totalDebt: addMoney(c.totalDebt, amount), entries: [...entries, ...(c.entries ?? [])], updatedAt: nowIso,
    }));
    return { next, changed, isNew: false };
  }
  if (!newCust) return { next: customers, isNew: false };
  const existing = customers.find((c) => c.name.trim().toLowerCase() === newCust.name.trim().toLowerCase() || (newCust.phone && c.phone === newCust.phone));
  if (existing) {
    const changed: Customer = { ...existing, phone: newCust.phone || existing.phone, totalDebt: addMoney(existing.totalDebt, amount), entries: [...entries, ...(existing.entries ?? [])], updatedAt: nowIso };
    return { next: customers.map((c) => (c.id === existing.id ? changed : c)), changed, isNew: false };
  }
  const created: Customer = { id: makeUuid(), shopId, name: newCust.name, phone: newCust.phone || undefined, totalDebt: roundMoney(amount), entries, updatedAt: nowIso };
  return { next: [created, ...customers], changed: created, isNew: true };
}

export function applyPaymentToCustomers(
  customers: Customer[], id: string, paid: number, lang: Language, recordedBy: UserRole = 'owner'
): { next: Customer[]; changed?: Customer } {
  const cleanPaid = roundMoney(paid);
  if (cleanPaid <= 0) return { next: customers };
  const nowIso = new Date().toISOString();
  let changed: Customer | undefined;
  const next = customers.map((c) => {
    if (c.id !== id) return c;
    const payEntry: CreditEntry = { id: makeUuid(), itemName: `${PAID_LABEL[lang]} (${ROLE_TAG[lang][recordedBy]})`, qty: 1, unitPrice: -cleanPaid, total: -cleanPaid, entryType: 'dubie', createdAt: nowIso };
    changed = { ...c, totalDebt: Math.max(0, subMoney(c.totalDebt, cleanPaid)), entries: [payEntry, ...(c.entries ?? [])], updatedAt: nowIso };
    return changed;
  });
  return { next, changed };
}

export function adjustCustomerBalance(
  customers: Customer[], id: string, newTotal: number, lang: Language
): { next: Customer[]; changed?: Customer } {
  const cleanNew = Math.max(0, roundMoney(newTotal));
  const nowIso = new Date().toISOString();
  let changed: Customer | undefined;
  const next = customers.map((c) => {
    if (c.id !== id) return c;
    const delta = subMoney(cleanNew, c.totalDebt);
    if (delta === 0) return c;
    const adjustment: CreditEntry = { id: makeUuid(), itemName: BALANCE_ADJUSTMENT_LABEL[lang], qty: 1, unitPrice: delta, total: delta, entryType: 'adjustment', createdAt: nowIso };
    changed = { ...c, totalDebt: cleanNew, entries: [adjustment, ...(c.entries ?? [])], updatedAt: nowIso };
    return changed;
  });
  return { next, changed };
}

export function removeEntryFromCustomers(
  customers: Customer[], custId: string, entryId: string
): { next: Customer[]; changed?: Customer } {
  let changed: Customer | undefined;
  const next = customers.map((c) => {
    if (c.id !== custId) return c;
    const target = (c.entries ?? []).find((e) => e.id === entryId);
    changed = { ...c, totalDebt: Math.max(0, subMoney(c.totalDebt, target?.total ?? 0)), entries: (c.entries ?? []).filter((e) => e.id !== entryId), updatedAt: new Date().toISOString() };
    return changed;
  });
  return { next, changed };
}

export function stampCreditEntries(rawEntries: Omit<CreditEntry, 'id' | 'createdAt'>[], lang?: Language, recordedBy?: UserRole): CreditEntry[] {
  const nowIso = new Date().toISOString();
  const suffix = lang && recordedBy ? ` (${ROLE_TAG[lang][recordedBy]})` : '';
  return rawEntries.map((e) => ({ ...e, id: makeUuid(), itemName: `${e.itemName}${suffix}`, total: roundMoney(e.total), unitPrice: roundMoney(e.unitPrice), entryType: e.entryType ?? 'dubie', createdAt: nowIso }));
}

export function buildScannedProducts(shopId: string, rows: Array<{ name: string; qty: number; buyingCost: number | null; sellingPrice: number }>): Product[] {
  const now = new Date().toISOString();
  return rows.map((r) => ({ id: makeUuid(), shopId, nameAm: r.name, buyingCost: roundMoney(r.buyingCost ?? 0), sellingPrice: roundMoney(r.sellingPrice), stockQty: Math.round(r.qty * 100) / 100, minStockAlert: 5, updatedAt: now }));
}
