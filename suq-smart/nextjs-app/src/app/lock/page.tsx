'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Store } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Language, ShopProfile, UserRole } from '@/types/pos';
import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';
import { PinUnlockPad } from '@/components/pos/PinUnlockPad';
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

  if (!loaded) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-emerald-50 text-emerald-800">
        <Store className="h-7 w-7" />
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (loadError) {
    return <main role="alert" className="flex min-h-[100dvh] items-center justify-center bg-slate-50 p-6 text-center text-sm font-bold text-rose-700">{loadError}</main>;
  }

  if (!shop) return null;

  return (
    <main className="flex min-h-[100dvh] w-full flex-col items-center justify-center gap-4 bg-gradient-to-br from-emerald-50 via-white to-slate-100 p-4">
      <div className="flex w-full max-w-md items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 text-emerald-800">
          <Store className="h-6 w-6 shrink-0" />
          <span className="truncate text-base font-extrabold">Suq Smart</span>
        </div>
        <select
          aria-label="Language"
          value={lang}
          onChange={(event) => changeLanguage(event.target.value as Language)}
          className="min-h-[40px] rounded-xl border border-emerald-200 bg-white px-2.5 py-2 text-xs font-bold text-emerald-900 shadow-sm"
        >
          <option value="am">አማርኛ</option>
          <option value="om">Afaan Oromoo</option>
          <option value="ti">ትግርኛ</option>
          <option value="en">English</option>
        </select>
      </div>
      <div className="w-full max-w-md">
        <PinUnlockPad lang={lang} shop={shop} onUnlock={unlock} />
      </div>
    </main>
  );
}
