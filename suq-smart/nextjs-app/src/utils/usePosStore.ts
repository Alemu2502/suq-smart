
'use client';

import { useState } from 'react';
import { CreditEntry, Customer, Language, PaymentMethod, Product, Sale, ScannedLedgerRow, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { usePersistedState } from '@/utils/usePersistedState';
import { CartLine } from '@/components/pos/SellWorkspace';
import { LoanChannel } from '@/components/pos/AddCustomerForm';
import { enqueueOutboxEvent, getUnsyncedCount } from '@/db/syncEngine';

type ExpenseItem = { id: string; label: string; amount: number; createdAt: string };
const makeId = () => (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);

const CHANNEL_TAG: Record<Language, Record<LoanChannel, string>> = {
  am: { cash: 'ጥሬ ብር ብድር', telebirr: 'Telebirr ብድር', mpesa: 'M-Pesa ብድር', bank: 'CBE / ባንክ ብድር' },
  om: { cash: 'Liqii Callaa', telebirr: 'Liqii Telebirr', mpesa: 'Liqii M-Pesa', bank: 'Liqii Baankii' },
  ti: { cash: 'ልቃሕ ጥረ ገንዘብ', telebirr: 'ልቃሕ Telebirr', mpesa: 'ልቃሕ M-Pesa', bank: 'ልቃሕ ባንኪ' },
  en: { cash: 'Cash Loan', telebirr: 'Telebirr Loan', mpesa: 'M-Pesa Loan', bank: 'Bank / CBE Loan' },
};

export function usePosStore(lang: Language, role: UserRole | null, notify: (msg: string) => void) {
  const [products, setProducts] = usePersistedState<Product[]>('suqsmart_products', []);
  const [customers, setCustomers] = usePersistedState<Customer[]>('suqsmart_customers', []);
  const [sales, setSales] = usePersistedState<Sale[]>('suqsmart_sales', []);
  const [expenses, setExpenses] = usePersistedState<ExpenseItem[]>('suqsmart_expenses', []);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [unsynced, setUnsynced] = useState<number>(0);

  const addToCart = (product: Product) => {
    const live = products.find((p) => p.id === product.id) ?? product;
    setCart((prev) => {
      const found = prev.find((l) => l.product.id === live.id);
      if (found) return found.qty < live.stockQty ? prev.map((l) => (l.product.id === live.id ? { product: live, qty: Math.min(live.stockQty, l.qty + 1) } : l)) : prev;
      return [...prev, { product: live, qty: Math.min(live.stockQty, 1) }];
    });
    notify(`+1 ${formatDisplayName(live.nameAm, lang)}`);
  };

  const adjustCartQty = (id: string, d: number) => setCart((p) => p.map((l) => (l.product.id === id ? { ...l, qty: Math.min(l.product.stockQty, Math.max(0, Math.round((l.qty + d) * 100) / 100)) } : l)).filter((l) => l.qty > 0));
  const setCartQty = (id: string, q: number) => setCart((p) => p.map((l) => (l.product.id === id ? { ...l, qty: Math.min(l.product.stockQty, Math.max(0, q)) } : l)).filter((l) => l.qty > 0));
  const clearCart = () => setCart([]);

  const addProduct = (item: Omit<Product, 'id' | 'shopId' | 'updatedAt'>) => { setProducts((p) => [{ ...item, id: makeId(), shopId: 's1', updatedAt: new Date().toISOString() }, ...p]); notify(t(lang, 'savedSuccess')); };
  const updateProduct = (id: string, patch: { buyingCost: number; sellingPrice: number; stockQty: number }) => {
    setProducts((p) => p.map((item) => (item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item)));
    setCart((p) => p.map((l) => (l.product.id === id ? { product: { ...l.product, ...patch }, qty: Math.min(patch.stockQty, l.qty) } : l)).filter((l) => l.qty > 0));
    notify(t(lang, 'savedSuccess'));
  };
  const deleteProduct = (id: string) => { setProducts((p) => p.filter((x) => x.id !== id)); setCart((p) => p.filter((l) => l.product.id !== id)); notify(t(lang, 'savedSuccess')); };
  const importScannedRows = (rows: ScannedLedgerRow[]) => { setProducts((p) => [...rows.map((r) => ({ id: makeId(), shopId: 's1', nameAm: r.name, buyingCost: r.buyingCost, sellingPrice: r.sellingPrice, stockQty: r.qty, minStockAlert: 5, updatedAt: new Date().toISOString() })), ...p]); notify(t(lang, 'savedSuccess')); };

  const completeSale = (amount: number, method: PaymentMethod, productId?: string, qtySold = 1) => {
    const item = productId ? products.find((p) => p.id === productId) : undefined;
    const profit = item ? Math.round((item.sellingPrice - item.buyingCost) * qtySold * 100) / 100 : Math.round(amount * 0.2);
    if (item) setProducts((p) => p.map((x) => (x.id === item.id ? { ...x, stockQty: Math.max(0, Math.round((x.stockQty - qtySold) * 100) / 100) } : x)));
    const soldItems = item ? [{ id: makeId(), productId: item.id, productName: item.nameAm, qty: qtySold, unitPrice: item.sellingPrice, unitCost: item.buyingCost }] : [];
    const sale: Sale = { id: makeId(), shopId: 's1', userId: role || 'owner', totalAmount: amount, totalProfit: profit, paymentMethod: method, status: 'completed', createdAt: new Date().toISOString(), items: soldItems };
    setSales((p) => [sale, ...p]);
    enqueueOutboxEvent('sales', sale.id, 'INSERT', { ...sale });
    setUnsynced(getUnsyncedCount());
    notify(`${t(lang, 'savedSuccess')} (${amount.toLocaleString()} ETB)`);
  };

  const assignCredit = (amount: number, customerId: string | null, newCust?: { name: string; phone: string }, rawEntries: Omit<CreditEntry, 'id' | 'createdAt'>[] = []) => {
    const nowIso = new Date().toISOString();
    const stamped: CreditEntry[] = rawEntries.map((e) => ({ ...e, id: makeId(), entryType: e.entryType ?? 'dubie', createdAt: nowIso }));
    if (customerId) setCustomers((p) => p.map((c) => (c.id === customerId ? { ...c, totalDebt: c.totalDebt + amount, entries: [...stamped, ...(c.entries ?? [])], updatedAt: nowIso } : c)));
    else if (newCust) {
      setCustomers((p) => {
        const existing = p.find((c) => c.name.trim().toLowerCase() === newCust.name.trim().toLowerCase() || (newCust.phone && c.phone === newCust.phone));
        if (existing) return p.map((c) => (c.id === existing.id ? { ...c, phone: newCust.phone || c.phone, totalDebt: c.totalDebt + amount, entries: [...stamped, ...(c.entries ?? [])], updatedAt: nowIso } : c));
        return [{ id: makeId(), shopId: 's1', name: newCust.name, phone: newCust.phone || undefined, totalDebt: amount, entries: stamped, updatedAt: nowIso }, ...p];
      });
    }
    if (cart.length > 0) cart.forEach((l) => completeSale(Math.round(l.product.sellingPrice * l.qty * 100) / 100, 'credit', l.product.id, l.qty));
    else completeSale(amount, 'credit');
  };

  const addCustomer = (name: string, phone: string, debt: number, reason = '', channel: LoanChannel = 'cash') => {
    const nowIso = new Date().toISOString();
    const tag = CHANNEL_TAG[lang][channel];
    const label = reason ? `${tag} (${reason})` : tag;
    const loanEntry: CreditEntry[] = debt > 0 ? [{ id: makeId(), itemName: label, qty: 1, unitPrice: debt, total: debt, entryType: 'bidr', createdAt: nowIso }] : [];
    setCustomers((p) => {
      const existing = p.find((c) => c.name.trim().toLowerCase() === name.trim().toLowerCase() || (phone && c.phone === phone));
      if (existing) return p.map((c) => (c.id === existing.id ? { ...c, phone: phone || c.phone, totalDebt: c.totalDebt + debt, entries: [...loanEntry, ...(c.entries ?? [])], updatedAt: nowIso } : c));
      return [{ id: makeId(), shopId: 's1', name, phone: phone || undefined, totalDebt: debt, entries: loanEntry, updatedAt: nowIso }, ...p];
    });
    notify(t(lang, 'savedSuccess'));
  };

  const updateCustomerPhone = (id: string, phone: string) => { setCustomers((p) => p.map((c) => (c.id === id ? { ...c, phone: phone || undefined, updatedAt: new Date().toISOString() } : c))); notify(t(lang, 'savedSuccess')); };
  const recordCreditPay = (id: string, paid: number) => {
    const nowIso = new Date().toISOString();
    const payLabel = lang === 'am' ? 'የተከፈለ ክፍያ' : lang === 'om' ? 'Kaffaltii Kaffalame' : lang === 'ti' ? 'ዝተኸፍለ ክፍሊት' : 'Partial Payment Paid';
    setCustomers((p) => p.map((c) => (c.id === id ? { ...c, totalDebt: Math.max(0, c.totalDebt - paid), entries: [{ id: makeId(), itemName: payLabel, qty: 1, unitPrice: -paid, total: -paid, createdAt: nowIso }, ...(c.entries ?? [])], updatedAt: nowIso } : c)).filter((c) => c.totalDebt > 0));
    notify(`${t(lang, 'savedSuccess')} (-${paid} ETB)`);
  };
  const editDebt = (id: string, newTotal: number) => { setCustomers((p) => p.map((c) => (c.id === id ? { ...c, totalDebt: newTotal, updatedAt: new Date().toISOString() } : c)).filter((c) => c.totalDebt > 0)); notify(t(lang, 'savedSuccess')); };
  const removeCreditEntry = (custId: string, entryId: string) => {
    setCustomers((p) => p.map((c) => {
      if (c.id !== custId) return c;
      const target = (c.entries ?? []).find((e) => e.id === entryId);
      const nextEntries = (c.entries ?? []).filter((e) => e.id !== entryId);
      const nextDebt = Math.max(0, Math.round((c.totalDebt - (target?.total ?? 0)) * 100) / 100);
      return { ...c, totalDebt: nextDebt, entries: nextEntries, updatedAt: new Date().toISOString() };
    }).filter((c) => c.totalDebt > 0));
    notify(t(lang, 'savedSuccess'));
  };
  const deleteCustomer = (id: string) => { setCustomers((p) => p.filter((c) => c.id !== id)); notify(t(lang, 'savedSuccess')); };
  const voidSale = (id: string) => { setSales((p) => p.map((s) => (s.id === id ? { ...s, status: 'voided' } : s))); notify(t(lang, 'savedSuccess')); };
  const addExpense = (label: string, amount: number) => { setExpenses((p) => [{ id: makeId(), label, amount, createdAt: new Date().toISOString() }, ...p]); notify(t(lang, 'savedSuccess')); };

  return { products, customers, sales, expenses, cart, unsynced, addToCart, adjustCartQty, setCartQty, clearCart, addProduct, updateProduct, deleteProduct, importScannedRows, completeSale, assignCredit, addCustomer, updateCustomerPhone, recordCreditPay, editDebt, removeCreditEntry, deleteCustomer, voidSale, addExpense };
}
