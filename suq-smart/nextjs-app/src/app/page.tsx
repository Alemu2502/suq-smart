'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { DEMO_SHOP_ID, Language, ToastMessage, ToastType } from '@/types/pos';
import { t } from '@/i18n/translations';
import { usePosStore } from '@/utils/usePosStore';
import { useShopSession } from '@/hooks/useShopSession';
import { AuthGate } from '@/components/pos/AuthGate';
import { PosWorkspace } from '@/components/pos/PosWorkspace';
import { PosTabRouter } from '@/components/pos/PosTabRouter';
import { ActiveTab } from '@/components/pos/BottomNav';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { idbSetMeta } from '@/db/idbStorage';
import { isDemoShop } from '@/utils/demoSeed';

export default function SuqSmartApp() {
  const [lang, setLang] = useState<Language>('en');
  const [tab, setTab] = useState<ActiveTab>('sell');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const reloadRef = useRef<() => Promise<void>>(async () => undefined);

  const notify = useCallback((message: string, type: ToastType = 'success') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, type });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const reloadStore = useCallback(() => reloadRef.current(), []);
  const resetTab = useCallback(() => setTab('sell'), []);

  const session = useShopSession(lang, setLang, reloadStore, resetTab, notify);
  const { shop, role } = session;
  const store = usePosStore(lang, shop?.id ?? DEMO_SHOP_ID, role, notify, isDemoShop(shop));

  useEffect(() => {
    reloadRef.current = store.reloadFromIdb;
  }, [store.reloadFromIdb]);

  const handleChangeLang = (nextLang: Language) => {
    setLang(nextLang);
    void idbSetMeta('ui_lang', nextLang);
  };

  if (!session.hydrated || (shop && role && !store.isLoaded)) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-slate-950 text-white">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
        <p className="text-xs font-bold text-slate-300">{t(lang, 'loadingApp')}</p>
      </div>
    );
  }

  return (
    <ErrorBoundary lang={lang}>
      {shop && !role ? (
        <div className="flex min-h-dvh items-center justify-center bg-slate-50">
          <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
        </div>
      ) : !shop || !role ? (
        <AuthGate
          lang={lang}
          onChangeLang={handleChangeLang}
          demoLoading={session.demoLoading}
          otpChallenge={session.otpChallenge}
          onUpdateOtpChallenge={session.setOtpChallenge}
          onVerifyOtp={session.handleVerifyOtp}
          onRegister={session.handleRegister}
          onSignIn={session.handleSignIn}
          onSignInHelper={session.handleSignInHelper}
          onLaunchDemo={session.handleLaunchDemo}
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
          <PosTabRouter
            lang={lang}
            shop={shop}
            role={role}
            tab={tab}
            store={store}
            onLockScreen={session.handleLockScreen}
            onSignOut={session.handleSignOut}
            onNotify={notify}
          />
        </PosWorkspace>
      )}
    </ErrorBoundary>
  );
}
