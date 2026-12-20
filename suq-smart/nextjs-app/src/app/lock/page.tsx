'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, LogOut, Store } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Language, ShopProfile, UserRole } from '@/types/pos';
import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';
import { AUTH_COPY } from '@/components/pos/authCopy';
import { PinUnlockPad } from '@/components/pos/PinUnlockPad';
import { signOutShop } from '@/services/authClient';
import { migrateLegacyPinMetadata } from '@/utils/pinCrypto';
import { isDemoShop, migrateLegacyDemoShop } from '@/utils/demoSeed';

export default function LockPage() {
  const router = useRouter();
  const [shop, setShop] = useState<ShopProfile | null>(null);
  const [lang, setLang] = useState<Language>('am');
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    void Promise.all([
      idbGetMeta<ShopProfile>('shop_profile'),
      idbGetMeta<Language>('ui_lang'),
    ]).then(async ([savedShop, savedLanguage]) => {
      if (!savedShop) {
        router.replace('/');
        return;
      }
      const currentShop = isDemoShop(savedShop)
        ? await migrateLegacyDemoShop(savedShop)
        : savedShop;
      if (!isDemoShop(currentShop)) await migrateLegacyPinMetadata(currentShop.id);
      setShop(currentShop);
      if (savedLanguage) setLang(savedLanguage);
      setLoaded(true);
    }).catch((reason: unknown) => {
      setLoadError(reason instanceof Error ? reason.message : 'Could not load saved shop');
      setLoaded(true);
    });
  }, [router]);

  const changeLanguage = (next: Language) => {
    setLang(next);
    void idbSetMeta('ui_lang', next);
  };

  const unlock = (role: UserRole) => {
    void idbSetMeta('active_session_role', role);
    router.replace('/');
  };

  const handleSignOut = async () => {
    if (shop && !shop.isDemo) {
      await signOutShop().catch(() => undefined);
    }
    await Promise.all([
      idbSetMeta('shop_profile', null),
      idbSetMeta('active_session_role', null),
    ]);
    router.replace('/');
  };

  if (!loaded) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-emerald-50 text-emerald-800">
        <Store className="h-7 w-7" />
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (loadError) {
    return <main role="alert" className="flex min-h-dvh items-center justify-center bg-slate-50 p-6 text-center text-sm font-bold text-rose-700">{loadError}</main>;
  }

  if (!shop) return null;

  return (
    <main className="flex min-h-dvh w-full flex-col items-center justify-center gap-4 bg-linear-to-br from-emerald-50 via-white to-slate-100 p-4">
      <div className="flex w-full max-w-md items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 text-emerald-800">
          <Store className="h-6 w-6 shrink-0" />
          <span className="truncate text-base font-extrabold">Suq Smart</span>
        </div>
        <select
          aria-label="Language"
          value={lang}
          onChange={(event) => changeLanguage(event.target.value as Language)}
          className="min-h-10 rounded-xl border border-emerald-200 bg-white px-2.5 py-2 text-xs font-bold text-emerald-900 shadow-sm"
        >
          <option value="am">አማርኛ</option>
          <option value="om">Afaan Oromoo</option>
          <option value="ti">ትግርኛ</option>
          <option value="en">English</option>
        </select>
      </div>
      <div className="w-full max-w-md space-y-3">
        <PinUnlockPad lang={lang} shop={shop} onUnlock={unlock} />
        <div className="text-center">
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white hover:text-slate-900"
          >
            <LogOut className="h-3.5 w-3.5" /> {AUTH_COPY[lang].signOut}
          </button>
        </div>
      </div>
    </main>
  );
}
