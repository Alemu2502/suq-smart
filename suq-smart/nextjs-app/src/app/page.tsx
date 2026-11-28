'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { DEMO_SHOP_ID, Language, ScannedLedgerRow, ShopProfile, SubscriptionTier, ToastMessage, ToastType, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { usePosStore } from '@/utils/usePosStore';
import { AuthGate } from '@/components/pos/AuthGate';
import { RegistrationDetails } from '@/components/pos/ShopRegisterForm';
import { PosWorkspace } from '@/components/pos/PosWorkspace';
import { SellWorkspace } from '@/components/pos/SellWorkspace';
import { CreditLedgerTab } from '@/components/pos/CreditLedgerTab';
import { StockManagerTab } from '@/components/pos/StockManagerTab';
import { ReportsExpensesTab } from '@/components/pos/ReportsExpensesTab';
import { ProfileSubscriptionTab } from '@/components/pos/ProfileSubscriptionTab';
import { AiScanReviewModal } from '@/components/pos/AiScanReviewModal';
import { CameraScannerModal } from '@/components/pos/CameraScannerModal';
import { ActiveTab } from '@/components/pos/BottomNav';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';
import { getOrCreateDeviceId } from '@/db/syncEngine';
import { getPinRecordKey, createPinRecord, migrateLegacyPinMetadata } from '@/utils/pinCrypto';
import { registerShopAccount, signInShop, signOutShop } from '@/services/authClient';
import { isDemoShop, migrateLegacyDemoShop, seedDemoShop } from '@/utils/demoSeed';

export default function SuqSmartApp() {
  const router = useRouter();
  const pathname = usePathname();
  const [hydrated, setHydrated] = useState(false);
  const [lang, setLang] = useState<Language>('am');
  const [shop, setShop] = useState<ShopProfile | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [tab, setTab] = useState<ActiveTab>('sell');
  const [tier, setTier] = useState<SubscriptionTier>('starter');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [showAi, setShowAi] = useState(false);
  const [showAiCamera, setShowAiCamera] = useState(false);
  const [scannedRows, setScannedRows] = useState<ScannedLedgerRow[]>([]);
  const [demoLoading, setDemoLoading] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string, type: ToastType = 'success') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, type });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const store = usePosStore(lang, shop?.id ?? DEMO_SHOP_ID, role, notify, isDemoShop(shop));

  useEffect(() => {
    Promise.all([
      idbGetMeta<ShopProfile>('shop_profile'),
      idbGetMeta<Language>('ui_lang'),
      idbGetMeta<SubscriptionTier>('subscription_tier'),
      idbGetMeta<UserRole>('active_session_role'),
    ])
      .then(async ([savedShop, savedLang, savedTier, savedRole]) => {
        if (savedShop && isDemoShop(savedShop)) {
          setShop(await migrateLegacyDemoShop(savedShop));
        } else if (savedShop) {
          await migrateLegacyPinMetadata(savedShop.id);
          setShop(savedShop);
        }
        if (savedLang) setLang(savedLang);
        if (savedTier) setTier(savedTier);
        if (savedRole) setRole(savedRole);
      })
      .catch(() => notify('Could not load saved shop data', 'error'))
      .finally(() => setHydrated(true));
  }, [notify]);

  const handleChangeLang = (nextLang: Language) => {
    setLang(nextLang);
    void idbSetMeta('ui_lang', nextLang);
  };

  const handleSelectTier = (nextTier: SubscriptionTier) => {
    setTier(nextTier);
    void idbSetMeta('subscription_tier', nextTier);
  };

  const handleLockScreen = () => {
    setRole(null);
    void idbSetMeta('active_session_role', null);
    router.push('/lock');
  };

  const handleRegister = async (details: RegistrationDetails) => {
    const { ownerPin, ...registration } = details;
    const deviceId = await getOrCreateDeviceId();
    const newShop = await registerShopAccount({ ...registration, ownerPin, deviceId });
    const ownerPinRecord = await createPinRecord(ownerPin);
    await Promise.all([
      idbSetMeta('shop_profile', newShop),
      idbSetMeta(getPinRecordKey(newShop.id, 'owner'), ownerPinRecord),
      idbSetMeta('active_session_role', 'owner'),
    ]);
    setShop(newShop);
    setRole('owner');
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const handleSignIn = async (identifier: string, password: string) => {
    const signedInShop = await signInShop(identifier, password);
    await Promise.all([
      idbSetMeta('shop_profile', signedInShop),
      idbSetMeta('active_session_role', 'owner'),
    ]);
    setShop(signedInShop);
    setRole('owner');
    setTab('sell');
  };

  const handleSignOut = async () => {
    if (!shop?.isDemo) await signOutShop();
    await Promise.all([
      idbSetMeta('shop_profile', null),
      idbSetMeta('active_session_role', null),
    ]);
    setShop(null);
    setRole(null);
    router.replace('/');
  };

  const handleLaunchDemo = async () => {
    setDemoLoading(true);
    try {
      const demoShop = await seedDemoShop();
      await Promise.all([
        idbSetMeta('active_session_role', 'owner'),
        store.reloadFromIdb(),
      ]);
      setShop(demoShop);
      setRole('owner');
      setTab('sell');
      notify(t(lang, 'demoLoaded'), 'success');
    } finally {
      setDemoLoading(false);
    }
  };

  useEffect(() => {
    if (hydrated && pathname === '/' && shop && !role) {
      router.replace('/lock');
    }
  }, [hydrated, pathname, role, router, shop]);

  if (!hydrated || !store.isLoaded) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-slate-950 text-white">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
        <p className="text-xs font-bold text-slate-300">{t(lang, 'loadingApp')}</p>
      </div>
    );
  }

  return (
    <ErrorBoundary lang={lang}>
      {pathname === '/' && shop && !role ? (
        <div className="flex min-h-[100dvh] items-center justify-center bg-slate-50">
          <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
        </div>
      ) : !shop || !role ? (
        <AuthGate
          lang={lang}
          onChangeLang={handleChangeLang}
          demoLoading={demoLoading}
          onRegister={handleRegister}
          onSignIn={handleSignIn}
          onLaunchDemo={handleLaunchDemo}
        />
      ) : (
        <PosWorkspace
          lang={lang}
          onChangeLang={handleChangeLang}
          shopName={shop.shopName}
          isDemo={isDemoShop(shop)}
          unsynced={store.unsynced}
          isSyncing={store.isSyncing}
          onSyncNow={() => void store.syncNow(false)}
          toast={toast}
          tab={tab}
          basketCount={store.cart.length}
          onSelectTab={setTab}
        >
          {tab === 'sell' && <SellWorkspace lang={lang} role={role} products={store.products} cart={store.cart} onAddToCart={store.addToCart} onAdjustCartQty={store.adjustCartQty} onSetCartQty={store.setCartQty} onClearCart={store.clearCart} customers={store.customers} sales={store.sales} onCompleteSale={store.completeSale} onAssignCreditSale={store.assignCredit} />}
          {tab === 'credit' && <CreditLedgerTab lang={lang} role={role} shopName={shop.shopName} customers={store.customers} onAddCustomer={store.addCustomer} onRecordPayment={store.recordCreditPay} onEditDebt={store.editDebt} onUpdatePhone={store.updateCustomerPhone} onRemoveEntry={store.removeCreditEntry} onDeleteCustomer={store.deleteCustomer} onNotify={notify} />}
          {tab === 'stock' && <StockManagerTab lang={lang} role={role} products={store.products} onAddProduct={store.addProduct} onUpdateProduct={store.updateProduct} onDeleteProduct={store.deleteProduct} onQueueToSell={store.addToCart} onOpenAiScanner={() => setShowAiCamera(true)} />}
          {tab === 'reports' && <ReportsExpensesTab lang={lang} role={role} shopName={shop.shopName} sales={store.sales} expenses={store.expenses} onAddExpense={store.addExpense} onDeleteExpense={store.deleteExpense} onVoidSale={store.voidSale} onNotify={notify} />}
          {tab === 'profile' && <ProfileSubscriptionTab lang={lang} shop={shop} role={role} activeTier={tier} onSelectTier={handleSelectTier} onLockScreen={handleLockScreen} onSignOut={handleSignOut} onNotify={notify} />}
          {showAiCamera && <CameraScannerModal lang={lang} onRowsExtracted={(rows, usedFallback) => { setScannedRows(rows); setShowAiCamera(false); setShowAi(true); if (usedFallback) notify(t(lang, 'scanOfflineFallback'), 'info'); }} onClose={() => setShowAiCamera(false)} />}
          {showAi && <AiScanReviewModal lang={lang} initialRows={scannedRows} onConfirmImport={(rows) => { store.importScannedRows(rows); setShowAi(false); }} onClose={() => setShowAi(false)} />}
        </PosWorkspace>
      )}
    </ErrorBoundary>
  );
}
