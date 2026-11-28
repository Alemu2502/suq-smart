'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CreditEntry, Customer, DEMO_SHOP_ID, ExpenseEntry, Language, OutboxTableName,
  PaymentMethod, Product, Sale, ScannedLedgerRow, ToastType, UserRole,
} from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { idbGetAll, idbReplaceShopRows } from '@/db/idbStorage';
import { enqueueOutboxEvent, flushOutboxBatch, getUnsyncedCountForShop, makeUuid } from '@/db/syncEngine';
import { clampQty, mulMoney, roundMoney, subMoney } from '@/utils/money';
import {
  adjustCustomerBalance, applyPaymentToCustomers, buildScannedProducts, CHANNEL_TAG,
  removeEntryFromCustomers, stampCreditEntries, upsertCustomerDebt,
} from '@/utils/posMutations';
import { CartLine } from '@/components/pos/SellWorkspace';
import { LoanChannel } from '@/components/pos/AddCustomerForm';

export interface DigitalMeta {
  provider: string;
  ref: string;
  verifyMode: 'auto_sms' | 'manual_override';
}

export function usePosStore(
  lang: Language,
  shopId: string,
  role: UserRole | null,
  notify: (msg: string, type?: ToastType) => void,
  isDemo = false
) {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [unsynced, setUnsynced] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [loadedShopId, setLoadedShopId] = useState<string | null>(null);
  const isLoaded = loadedShopId === shopId;
  const loadTokenRef = useRef(0);

  const refreshUnsynced = useCallback(async () => {
    setUnsynced(isDemo ? 0 : await getUnsyncedCountForShop(shopId));
  }, [isDemo, shopId]);

  const reloadFromIdb = useCallback(async () => {
    const token = ++loadTokenRef.current;
    const [p, c, s, e, count] = await Promise.all([
      idbGetAll<Product>('products'), idbGetAll<Customer>('customers'),
      idbGetAll<Sale>('sales'), idbGetAll<ExpenseEntry>('expenses'), getUnsyncedCountForShop(shopId),
    ]);
    if (token !== loadTokenRef.current) return;
    setProducts(p.filter((item) => item.shopId === shopId));
    setCustomers(c.filter((item) => item.shopId === shopId));
    setSales(s.filter((item) => item.shopId === shopId));
    setExpenses(e.filter((item) => item.shopId === shopId));
    setUnsynced(isDemo ? 0 : count); setCart([]); setLoadedShopId(shopId);
  }, [isDemo, shopId]);

  useEffect(() => { void reloadFromIdb(); }, [reloadFromIdb]);

  const syncNow = useCallback(async (silent = false) => {
    if (isDemo || shopId === DEMO_SHOP_ID || !process.env.NEXT_PUBLIC_API_URL) return;
    setIsSyncing(true);
    try {
      const res = await flushOutboxBatch(shopId);
      await refreshUnsynced();
      if (!silent && res.pushed > 0) notify(t(lang, 'syncSuccess'), 'success');
    } catch {
      if (!silent) notify(t(lang, 'syncError'), 'error');
    } finally {
      setIsSyncing(false);
    }
  }, [isDemo, lang, notify, refreshUnsynced, shopId]);

  useEffect(() => {
    const onOnline = () => { void syncNow(true); };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [syncNow]);

  const queueOutbox = useCallback(
    async (table: OutboxTableName, id: string, op: 'INSERT' | 'UPDATE', payload: Record<string, unknown>) => {
      if (isDemo || shopId === DEMO_SHOP_ID) return;
      await enqueueOutboxEvent(table, id, op, payload);
      await refreshUnsynced();
    },
    [isDemo, refreshUnsynced, shopId]
  );

  const setAndSave = <T extends { id: string; shopId: string }>(
    storeName: 'products' | 'customers' | 'sales' | 'expenses',
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    updater: (prev: T[]) => T[]
  ) => {
    if (!isLoaded) return;
    setter((prev) => {
      const next = updater(prev);
      void idbReplaceShopRows(storeName, shopId, next);
      return next;
    });
  };

  const addToCart = (product: Product) => {
    const live = products.find((p) => p.id === product.id) ?? product;
    if (live.stockQty <= 0) return;
    setCart((prev) => {
      const found = prev.find((l) => l.product.id === live.id);
      if (found) return found.qty < live.stockQty ? prev.map((l) => (l.product.id === live.id ? { product: live, qty: Math.min(live.stockQty, clampQty(l.qty + 1)) } : l)) : prev;
      return [...prev, { product: live, qty: Math.min(live.stockQty, 1) }];
    });
    notify(`+1 ${formatDisplayName(live.nameAm, lang)}`, 'info');
  };

  const adjustCartQty = (id: string, delta: number) => setCart((p) => p.map((l) => (l.product.id === id ? { ...l, qty: Math.min(l.product.stockQty, clampQty(l.qty + delta)) } : l)).filter((l) => l.qty > 0));
  const setCartQty = (id: string, qty: number) => setCart((p) => p.map((l) => (l.product.id === id ? { ...l, qty: Math.min(l.product.stockQty, clampQty(qty)) } : l)).filter((l) => l.qty > 0));
  const clearCart = () => setCart([]);

  const addProduct = (item: Omit<Product, 'id' | 'shopId' | 'updatedAt'>) => {
    const created: Product = { ...item, id: makeUuid(), shopId, buyingCost: roundMoney(item.buyingCost), sellingPrice: roundMoney(item.sellingPrice), updatedAt: new Date().toISOString() };
    setAndSave('products', setProducts, (p) => [created, ...p]);
    void queueOutbox('products', created.id, 'INSERT', { ...created });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const updateProduct = (id: string, patch: { buyingCost: number; sellingPrice: number; stockQty: number }) => {
    const clean = { buyingCost: roundMoney(patch.buyingCost), sellingPrice: roundMoney(patch.sellingPrice), stockQty: clampQty(patch.stockQty), updatedAt: new Date().toISOString() };
    let updated: Product | undefined;
    setAndSave('products', setProducts, (p) => p.map((item) => (item.id === id ? (updated = { ...item, ...clean }) : item)));
    setCart((p) => p.map((l) => (l.product.id === id ? { product: { ...l.product, ...clean }, qty: Math.min(clean.stockQty, l.qty) } : l)).filter((l) => l.qty > 0));
    if (updated) void queueOutbox('products', id, 'UPDATE', { ...updated });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const deleteProduct = (id: string) => {
    setAndSave('products', setProducts, (p) => p.filter((x) => x.id !== id));
    setCart((p) => p.filter((l) => l.product.id !== id));
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const importScannedRows = (rows: ScannedLedgerRow[]) => {
    const added = buildScannedProducts(shopId, rows);
    setAndSave('products', setProducts, (p) => [...added, ...p]);
    added.forEach((item) => void queueOutbox('products', item.id, 'INSERT', { ...item }));
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const completeSale = (amount: number, method: PaymentMethod, productId?: string, qtySold = 1, customerId?: string, digitalMeta?: DigitalMeta) => {
    const cleanAmt = roundMoney(amount);
    const item = productId ? products.find((p) => p.id === productId) : undefined;
    const profit = item ? mulMoney(subMoney(item.sellingPrice, item.buyingCost), qtySold) : roundMoney(cleanAmt * 0.2);
    if (item) {
      const updated: Product = { ...item, stockQty: Math.max(0, clampQty(item.stockQty - qtySold)), updatedAt: new Date().toISOString() };
      setAndSave('products', setProducts, (p) => p.map((x) => (x.id === item.id ? updated : x)));
      void queueOutbox('products', item.id, 'UPDATE', { ...updated });
    }
    const soldItems = item ? [{ id: makeUuid(), productId: item.id, productName: item.nameAm, qty: qtySold, unitPrice: item.sellingPrice, unitCost: item.buyingCost }] : [];
    const sale: Sale = { id: makeUuid(), shopId, userId: role || 'owner', customerId, totalAmount: cleanAmt, totalProfit: profit, paymentMethod: method, status: 'completed', createdAt: new Date().toISOString(), items: soldItems };
    setAndSave('sales', setSales, (p) => [sale, ...p]);
    void queueOutbox('sales', sale.id, 'INSERT', { ...sale });
    if (digitalMeta && method === 'telebirr') {
      const pvId = makeUuid();
      void queueOutbox('payment_verifications', pvId, 'INSERT', { id: pvId, shopId, saleId: sale.id, provider: digitalMeta.provider, txnRef: digitalMeta.ref, amount: cleanAmt, verifyMode: digitalMeta.verifyMode, receivedAt: sale.createdAt });
    }
    notify(`${t(lang, 'savedSuccess')} (${cleanAmt.toLocaleString()} ETB)`, 'success');
  };

  const assignCredit = (amount: number, customerId: string | null, newCust?: { name: string; phone: string }, rawEntries: Omit<CreditEntry, 'id' | 'createdAt'>[] = []) => {
    const stamped = stampCreditEntries(rawEntries);
    const res = upsertCustomerDebt(customers, shopId, roundMoney(amount), stamped, customerId, newCust);
    setAndSave('customers', setCustomers, () => res.next);
    if (res.changed) void queueOutbox('customers', res.changed.id, res.isNew ? 'INSERT' : 'UPDATE', { ...res.changed });
    const cid = res.changed?.id;
    if (cart.length > 0) cart.forEach((l) => completeSale(mulMoney(l.product.sellingPrice, l.qty), 'credit', l.product.id, l.qty, cid));
    else completeSale(amount, 'credit', undefined, 1, cid);
  };

  const addCustomer = (name: string, phone: string, debt: number, reason = '', channel: LoanChannel = 'cash') => {
    const cleanDebt = roundMoney(debt);
    const tag = CHANNEL_TAG[lang][channel];
    const entries = cleanDebt > 0 ? stampCreditEntries([{ itemName: reason ? `${tag} (${reason})` : tag, qty: 1, unitPrice: cleanDebt, total: cleanDebt, entryType: 'bidr' }]) : [];
    const res = upsertCustomerDebt(customers, shopId, cleanDebt, entries, null, { name, phone });
    setAndSave('customers', setCustomers, () => res.next);
    if (res.changed) void queueOutbox('customers', res.changed.id, res.isNew ? 'INSERT' : 'UPDATE', { ...res.changed });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const updateCustomerPhone = (id: string, phone: string) => {
    let changed: Customer | undefined;
    setAndSave('customers', setCustomers, (p) => p.map((c) => (c.id === id ? (changed = { ...c, phone: phone || undefined, updatedAt: new Date().toISOString() }) : c)));
    if (changed) void queueOutbox('customers', id, 'UPDATE', { ...changed });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const recordCreditPay = (id: string, paid: number) => {
    const res = applyPaymentToCustomers(customers, id, paid, lang);
    if (!res.changed) return;
    setAndSave('customers', setCustomers, () => res.next);
    void queueOutbox('customers', id, 'UPDATE', { ...res.changed });
    notify(`${t(lang, 'savedSuccess')} (-${roundMoney(paid).toLocaleString()} ETB)`, 'success');
  };

  const editDebt = (id: string, newTotal: number) => {
    const res = adjustCustomerBalance(customers, id, newTotal, lang);
    if (!res.changed) return;
    setAndSave('customers', setCustomers, () => res.next);
    void queueOutbox('customers', id, 'UPDATE', { ...res.changed });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const removeCreditEntry = (custId: string, entryId: string) => {
    const res = removeEntryFromCustomers(customers, custId, entryId);
    setAndSave('customers', setCustomers, () => res.next);
    if (res.changed) void queueOutbox('customers', custId, 'UPDATE', { ...res.changed });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const deleteCustomer = (id: string) => { setAndSave('customers', setCustomers, (p) => p.filter((c) => c.id !== id)); notify(t(lang, 'savedSuccess'), 'success'); };
  const voidSale = (id: string) => {
    let changed: Sale | undefined;
    setAndSave('sales', setSales, (p) => p.map((s) => (s.id === id ? (changed = { ...s, status: 'voided' }) : s)));
    if (changed) void queueOutbox('sales', id, 'UPDATE', { ...changed });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const addExpense = (label: string, amount: number) => {
    const created: ExpenseEntry = { id: makeUuid(), shopId, label, amount: roundMoney(amount), createdAt: new Date().toISOString() };
    setAndSave('expenses', setExpenses, (p) => [created, ...p]);
    void queueOutbox('expenses', created.id, 'INSERT', { ...created });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const deleteExpense = (id: string) => { setAndSave('expenses', setExpenses, (p) => p.filter((e) => e.id !== id)); notify(t(lang, 'savedSuccess'), 'success'); };

  return {
    products, customers, sales, expenses, cart, unsynced, isSyncing, isLoaded, reloadFromIdb, syncNow,
    addToCart, adjustCartQty, setCartQty, clearCart, addProduct, updateProduct, deleteProduct,
    importScannedRows, completeSale, assignCredit, addCustomer, updateCustomerPhone,
    recordCreditPay, editDebt, removeCreditEntry, deleteCustomer, voidSale, addExpense, deleteExpense,
  };
}
