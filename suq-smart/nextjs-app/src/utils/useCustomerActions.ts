'use client';

import { CreditEntry, Customer, Language, OutboxTableName, ToastType, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { roundMoney } from '@/utils/money';
import {
  adjustCustomerBalance,
  applyPaymentToCustomers,
  CHANNEL_TAG,
  removeEntryFromCustomers,
  stampCreditEntries,
  upsertCustomerDebt,
} from '@/utils/posMutations';
import { LoanChannel } from '@/components/pos/AddCustomerForm';

type SetAndSaveCustomers = (updater: (prev: Customer[]) => Customer[]) => void;
type QueueOutboxFn = (table: OutboxTableName, id: string, op: 'INSERT' | 'UPDATE' | 'DELETE', payload: Record<string, unknown>) => Promise<void>;

export function useCustomerActions(
  lang: Language,
  shopId: string,
  role: UserRole | null,
  customers: Customer[],
  setAndSaveCustomers: SetAndSaveCustomers,
  queueOutbox: QueueOutboxFn,
  notify: (msg: string, type?: ToastType) => void
) {
  const assignCustomerCredit = (
    amount: number,
    customerId: string | null,
    newCust?: { name: string; phone: string },
    rawEntries: Omit<CreditEntry, 'id' | 'createdAt'>[] = []
  ): string | undefined => {
    const stamped = stampCreditEntries(rawEntries, lang, role || 'owner');
    const res = upsertCustomerDebt(customers, shopId, roundMoney(amount), stamped, customerId, newCust);
    setAndSaveCustomers(() => res.next);
    if (res.changed) void queueOutbox('customers', res.changed.id, res.isNew ? 'INSERT' : 'UPDATE', { ...res.changed });
    return res.changed?.id;
  };

  const addCustomer = (name: string, phone: string, debt: number, reason = '', channel: LoanChannel = 'cash') => {
    if (role !== 'owner') return;
    const cleanDebt = roundMoney(debt);
    const tag = CHANNEL_TAG[lang][channel];
    const entries = cleanDebt > 0
      ? stampCreditEntries([{ itemName: reason ? `${tag} (${reason})` : tag, qty: 1, unitPrice: cleanDebt, total: cleanDebt, entryType: 'bidr' }], lang, 'owner')
      : [];
    const res = upsertCustomerDebt(customers, shopId, cleanDebt, entries, null, { name, phone });
    setAndSaveCustomers(() => res.next);
    if (res.changed) void queueOutbox('customers', res.changed.id, res.isNew ? 'INSERT' : 'UPDATE', { ...res.changed });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const updateCustomerPhone = (id: string, phone: string) => {
    let changed: Customer | undefined;
    setAndSaveCustomers((p) => p.map((c) => (c.id === id ? (changed = { ...c, phone: phone || undefined, updatedAt: new Date().toISOString() }) : c)));
    if (changed) void queueOutbox('customers', id, 'UPDATE', { ...changed });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const recordCreditPay = (id: string, paid: number) => {
    const res = applyPaymentToCustomers(customers, id, paid, lang, role || 'owner');
    if (!res.changed) return;
    setAndSaveCustomers(() => res.next);
    void queueOutbox('customers', id, 'UPDATE', { ...res.changed });
    notify(`${t(lang, 'savedSuccess')} (-${roundMoney(paid).toLocaleString()} ETB)`, 'success');
  };

  const editDebt = (id: string, newTotal: number) => {
    if (role !== 'owner') return;
    const res = adjustCustomerBalance(customers, id, newTotal, lang);
    if (!res.changed) return;
    setAndSaveCustomers(() => res.next);
    void queueOutbox('customers', id, 'UPDATE', { ...res.changed });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const removeCreditEntry = (custId: string, entryId: string) => {
    if (role !== 'owner') return;
    const res = removeEntryFromCustomers(customers, custId, entryId);
    setAndSaveCustomers(() => res.next);
    if (res.changed) void queueOutbox('customers', custId, 'UPDATE', { ...res.changed });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const deleteCustomer = (id: string) => {
    if (role !== 'owner') return;
    setAndSaveCustomers((p) => p.filter((c) => c.id !== id));
    void queueOutbox('customers', id, 'DELETE', { id, shopId });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  return { assignCustomerCredit, addCustomer, updateCustomerPhone, recordCreditPay, editDebt, removeCreditEntry, deleteCustomer };
}
