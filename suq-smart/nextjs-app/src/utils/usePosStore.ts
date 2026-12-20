'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CreditEntry, Customer, DEMO_SHOP_ID, ExpenseEntry, Language, OutboxTableName,
  PaymentMethod, Product, Sale, ScannedLedgerRow, ToastType, UserRole,
} from '@/types/pos';
import { t } from '@/i18n/translations';
import { idbGetAll, idbReplaceShopRows } from '@/db/idbStorage';
import { enqueueOutboxEvent, flushOutboxBatch, getUnsyncedCountForShop, makeUuid } from '@/db/syncEngine';
import { clampQty, mulMoney, roundMoney, subMoney } from '@/utils/money';
import { buildScannedProducts, ROLE_TAG } from '@/utils/posMutations';
import { useCartState } from '@/utils/useCartState';
import { useCustomerActions } from '@/utils/useCustomerActions';

export interface DigitalMeta { provider: string; ref: string; verifyMode: 'auto_sms' | 'manual_override'; }

export function usePosStore(
  lang: Language, shopId: string, role: UserRole | null,
  notify: (msg: string, type?: ToastType) => void, isDemo = false
) {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [unsynced, setUnsynced] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [loadedShopId, setLoadedShopId] = useState<string | null>(null);
  const isLoaded = loadedShopId === shopId;
  const loadTokenRef = useRef(0);
  const autoSyncTimerRef = useRef<number | null>(null);
  const { cart, addToCart, adjustCartQty, setCartQty, clearCart, syncCartProduct, removeCartProduct } = useCartState(lang, products, notify);

  const refreshUnsynced = useCallback(async () => { setUnsynced(isDemo ? 0 : await getUnsyncedCountForShop(shopId)); }, [isDemo, shopId]);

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
    setUnsynced(isDemo ? 0 : count);
    clearCart();
    setLoadedShopId(shopId);
  }, [clearCart, isDemo, shopId]);

  useEffect(() => { void reloadFromIdb(); }, [reloadFromIdb]);

  const syncNow = useCallback(async (silent = false) => {
    const canSync = Boolean(process.env.NEXT_PUBLIC_API_URL) || process.env.NODE_ENV !== 'production';
    if (isDemo || shopId === DEMO_SHOP_ID || !canSync) return;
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
    return () => { window.removeEventListener('online', onOnline); if (autoSyncTimerRef.current) window.clearTimeout(autoSyncTimerRef.current); };
  }, [syncNow]);

  const queueOutbox = useCallback(async (table: OutboxTableName, id: string, op: 'INSERT' | 'UPDATE' | 'DELETE', payload: Record<string, unknown>) => {
    if (isDemo || shopId === DEMO_SHOP_ID) return;
    await enqueueOutboxEvent(table, id, op, payload);
    await refreshUnsynced();
    if (typeof navigator === 'undefined' || navigator.onLine) {
      if (autoSyncTimerRef.current) window.clearTimeout(autoSyncTimerRef.current);
      autoSyncTimerRef.current = window.setTimeout(() => { void syncNow(true); }, 600);
    }
  }, [isDemo, refreshUnsynced, shopId, syncNow]);

  const setAndSave = <T extends { id: string; shopId: string }>(
    storeName: 'products' | 'customers' | 'sales' | 'expenses',
    setter: React.Dispatch<React.SetStateAction<T[]>>, updater: (prev: T[]) => T[]
  ) => {
    if (!isLoaded) return;
    setter((prev) => { const next = updater(prev); void idbReplaceShopRows(storeName, shopId, next); return next; });
  };

  const customerActions = useCustomerActions(
    lang, shopId, role, customers,
    (updater) => setAndSave('customers', setCustomers, updater),
    queueOutbox, notify
  );

  const addProduct = (item: Omit<Product, 'id' | 'shopId' | 'updatedAt'>) => {
    if (role !== 'owner') return;
    const created: Product = { ...item, id: makeUuid(), shopId, buyingCost: roundMoney(item.buyingCost), sellingPrice: roundMoney(item.sellingPrice), updatedAt: new Date().toISOString() };
    setAndSave('products', setProducts, (p) => [created, ...p]);
    void queueOutbox('products', created.id, 'INSERT', { ...created });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const updateProduct = (id: string, patch: { buyingCost: number; sellingPrice: number; stockQty: number }) => {
    if (role !== 'owner') return;
    const clean = { buyingCost: roundMoney(patch.buyingCost), sellingPrice: roundMoney(patch.sellingPrice), stockQty: clampQty(patch.stockQty), updatedAt: new Date().toISOString() };
    let updated: Product | undefined;
    setAndSave('products', setProducts, (p) => p.map((item) => (item.id === id ? (updated = { ...item, ...clean }) : item)));
    if (updated) { syncCartProduct(id, updated); void queueOutbox('products', id, 'UPDATE', { ...updated }); }
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const deleteProduct = (id: string) => {
    if (role !== 'owner') return;
    setAndSave('products', setProducts, (p) => p.filter((x) => x.id !== id));
    removeCartProduct(id);
    void queueOutbox('products', id, 'DELETE', { id, shopId });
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
    const cid = customerActions.assignCustomerCredit(amount, customerId, newCust, rawEntries);
    if (cart.length > 0) cart.forEach((l) => completeSale(mulMoney(l.product.sellingPrice, l.qty), 'credit', l.product.id, l.qty, cid));
    else completeSale(amount, 'credit', undefined, 1, cid);
  };

  const voidSale = (id: string) => {
    if (role !== 'owner') return;
    const target = sales.find((s) => s.id === id);
    if (!target || target.status === 'voided') return;
    const changed: Sale = { ...target, status: 'voided' };
    setAndSave('sales', setSales, (p) => p.map((s) => (s.id === id ? changed : s)));
    void queueOutbox('sales', id, 'UPDATE', { ...changed });
    if (target.items?.length) {
      const restored = new Map<string, number>();
      target.items.forEach((it) => { if (it.productId) restored.set(it.productId, (restored.get(it.productId) ?? 0) + it.qty); });
      setAndSave('products', setProducts, (prev) => prev.map((prod) => {
        const addBack = restored.get(prod.id);
        if (!addBack) return prod;
        const nextProd: Product = { ...prod, stockQty: clampQty(prod.stockQty + addBack), updatedAt: new Date().toISOString() };
        void queueOutbox('products', prod.id, 'UPDATE', { ...nextProd });
        return nextProd;
      }));
    }
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const addExpense = (label: string, amount: number) => {
    const created: ExpenseEntry = { id: makeUuid(), shopId, label: `${label.trim()} (${ROLE_TAG[lang][role || 'owner']})`, amount: roundMoney(amount), createdAt: new Date().toISOString() };
    setAndSave('expenses', setExpenses, (p) => [created, ...p]);
    void queueOutbox('expenses', created.id, 'INSERT', { ...created });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const deleteExpense = (id: string) => {
    if (role !== 'owner') return;
    setAndSave('expenses', setExpenses, (p) => p.filter((e) => e.id !== id));
    void queueOutbox('expenses', id, 'DELETE', { id, shopId });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  return {
    products, customers, sales, expenses, cart, unsynced, isSyncing, isLoaded, reloadFromIdb, syncNow,
    addToCart, adjustCartQty, setCartQty, clearCart, addProduct, updateProduct, deleteProduct,
    importScannedRows, completeSale, assignCredit, voidSale, addExpense, deleteExpense, ...customerActions,
  };
}
