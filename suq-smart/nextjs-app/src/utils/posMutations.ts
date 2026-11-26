import { CreditEntry, Customer, Language, Product } from '@/types/pos';
import { makeUuid } from '@/db/syncEngine';
import { addMoney, roundMoney, subMoney } from './money';
import { LoanChannel } from '@/components/pos/AddCustomerForm';

export const CHANNEL_TAG: Record<Language, Record<LoanChannel, string>> = {
  am: { cash: 'ጥሬ ብር ብድር', telebirr: 'Telebirr ብድር', mpesa: 'M-Pesa ብድር', bank: 'CBE / ባንክ ብድር' },
  om: { cash: 'Liqii Callaa', telebirr: 'Liqii Telebirr', mpesa: 'Liqii M-Pesa', bank: 'Liqii Baankii' },
  ti: { cash: 'ልቃሕ ጥረ ገንዘብ', telebirr: 'ልቃሕ Telebirr', mpesa: 'ልቃሕ M-Pesa', bank: 'ልቃሕ ባንኪ' },
  en: { cash: 'Cash Loan', telebirr: 'Telebirr Loan', mpesa: 'M-Pesa Loan', bank: 'Bank / CBE Loan' },
};

export const PAID_LABEL: Record<Language, string> = {
  am: 'የተከፈለ ክፍያ',
  om: 'Kaffaltii Kaffalame',
  ti: 'ዝተኸፍለ ክፍሊት',
  en: 'Partial Payment Paid',
};

export const ADJUSTMENT_LABEL: Record<Language, string> = {
  am: 'የሂሳብ ማስተካከያ (Balance Adjustment)',
  om: 'Sirreeffama Herregaa (Balance Adjustment)',
  ti: 'ምዕራይ ሒሳብ (Balance Adjustment)',
  en: 'Balance Adjustment',
};

export function upsertCustomerDebt(
  customers: Customer[],
  shopId: string,
  amount: number,
  entries: CreditEntry[],
  customerId: string | null,
  newCust?: { name: string; phone: string }
): { next: Customer[]; changed?: Customer; isNew: boolean } {
  const nowIso = new Date().toISOString();
  if (customerId) {
    let changed: Customer | undefined;
    const next = customers.map((c) => {
      if (c.id !== customerId) return c;
      changed = {
        ...c,
        totalDebt: addMoney(c.totalDebt, amount),
        entries: [...entries, ...(c.entries ?? [])],
        updatedAt: nowIso,
      };
      return changed;
    });
    return { next, changed, isNew: false };
  }

  if (!newCust) return { next: customers, isNew: false };
  const existing = customers.find(
    (c) =>
      c.name.trim().toLowerCase() === newCust.name.trim().toLowerCase() ||
      (newCust.phone && c.phone === newCust.phone)
  );
  if (existing) {
    const changed: Customer = {
      ...existing,
      phone: newCust.phone || existing.phone,
      totalDebt: addMoney(existing.totalDebt, amount),
      entries: [...entries, ...(existing.entries ?? [])],
      updatedAt: nowIso,
    };
    return { next: customers.map((c) => (c.id === existing.id ? changed : c)), changed, isNew: false };
  }

  const created: Customer = {
    id: makeUuid(),
    shopId,
    name: newCust.name,
    phone: newCust.phone || undefined,
    totalDebt: roundMoney(amount),
    entries,
    updatedAt: nowIso,
  };
  return { next: [created, ...customers], changed: created, isNew: true };
}

/**
 * High-Signal Architecture: Applies partial/full payment using integer-cent arithmetic.
 * Subtracts cleanly while preserving customer history in the credit ledger.
 */
export function applyPaymentToCustomers(
  customers: Customer[],
  id: string,
  paid: number,
  lang: Language
): { next: Customer[]; changed?: Customer } {
  const cleanPaid = roundMoney(paid);
  if (cleanPaid <= 0) return { next: customers };
  const nowIso = new Date().toISOString();
  let changed: Customer | undefined;
  const next = customers.map((c) => {
    if (c.id !== id) return c;
    const remaining = Math.max(0, subMoney(c.totalDebt, cleanPaid));
    const payEntry: CreditEntry = {
      id: makeUuid(),
      itemName: PAID_LABEL[lang],
      qty: 1,
      unitPrice: -cleanPaid,
      total: -cleanPaid,
      entryType: 'dubie',
      createdAt: nowIso,
    };
    changed = {
      ...c,
      totalDebt: remaining,
      entries: [payEntry, ...(c.entries ?? [])],
      updatedAt: nowIso,
    };
    return changed;
  });
  return { next, changed };
}

/**
 * High-Signal Architecture: Explicit balance adjustment with integer-cent delta tracking.
 * Creates an immutable audit entry in the customer's ledger describing the manual balance correction.
 */
export function adjustCustomerBalance(
  customers: Customer[],
  id: string,
  newTotal: number,
  lang: Language
): { next: Customer[]; changed?: Customer } {
  const cleanNew = Math.max(0, roundMoney(newTotal));
  const nowIso = new Date().toISOString();
  let changed: Customer | undefined;
  const next = customers.map((c) => {
    if (c.id !== id) return c;
    const diff = subMoney(cleanNew, c.totalDebt);
    if (diff === 0) return c;

    const entry: CreditEntry = {
      id: makeUuid(),
      itemName: ADJUSTMENT_LABEL[lang],
      qty: 1,
      unitPrice: diff,
      total: diff,
      entryType: diff > 0 ? 'dubie' : 'bidr',
      createdAt: nowIso,
    };
    changed = {
      ...c,
      totalDebt: cleanNew,
      entries: [entry, ...(c.entries ?? [])],
      updatedAt: nowIso,
    };
    return changed;
  });
  return { next, changed };
}

export function removeEntryFromCustomers(
  customers: Customer[],
  custId: string,
  entryId: string
): { next: Customer[]; changed?: Customer } {
  let changed: Customer | undefined;
  const next = customers.map((c) => {
    if (c.id !== custId) return c;
    const target = (c.entries ?? []).find((e) => e.id === entryId);
    const nextEntries = (c.entries ?? []).filter((e) => e.id !== entryId);
    changed = {
      ...c,
      totalDebt: Math.max(0, subMoney(c.totalDebt, target?.total ?? 0)),
      entries: nextEntries,
      updatedAt: new Date().toISOString(),
    };
    return changed;
  });
  return { next, changed };
}

export function stampCreditEntries(rawEntries: Omit<CreditEntry, 'id' | 'createdAt'>[]): CreditEntry[] {
  const nowIso = new Date().toISOString();
  return rawEntries.map((e) => ({
    ...e,
    id: makeUuid(),
    total: roundMoney(e.total),
    unitPrice: roundMoney(e.unitPrice),
    entryType: e.entryType ?? 'dubie',
    createdAt: nowIso,
  }));
}

export function buildScannedProducts(
  shopId: string,
  rows: Array<{ name: string; qty: number; buyingCost: number; sellingPrice: number }>
): Product[] {
  const now = new Date().toISOString();
  return rows.map((r) => ({
    id: makeUuid(),
    shopId,
    nameAm: r.name,
    buyingCost: roundMoney(r.buyingCost),
    sellingPrice: roundMoney(r.sellingPrice),
    stockQty: Math.round(r.qty * 100) / 100,
    minStockAlert: 5,
    updatedAt: now,
  }));
}
