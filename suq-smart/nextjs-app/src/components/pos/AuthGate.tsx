'use client';

import React from 'react';
import { Store } from 'lucide-react';
import { Language, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { ShopProfile, ShopRegisterForm } from './ShopRegisterForm';
import { PinUnlockPad } from './PinUnlockPad';

interface AuthGateProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  shop: ShopProfile | null;
  onRegister: (shop: ShopProfile, pin: string) => void;
  onUnlock: (role: UserRole) => void;
}

export function AuthGate({ lang, onChangeLang, shop, onRegister, onUnlock }: AuthGateProps) {
  return (
    <div className="flex min-h-[100dvh] w-full flex-col justify-center bg-gradient-to-b from-emerald-800 to-slate-950 p-4 text-white touch-manipulation">
      <div className="mx-auto w-full max-w-md space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Store className="h-7 w-7 shrink-0 text-emerald-400" />
            <span className="text-xl font-extrabold truncate">{t(lang, 'appName')}</span>
          </div>
          <select
            aria-label="Language"
            value={lang}
            onChange={(e) => onChangeLang(e.target.value as Language)}
            className="relative z-20 shrink-0 rounded-xl border border-white/25 bg-emerald-900 px-3 py-2 text-xs font-bold text-white"
          >
            <option value="am">አማርኛ</option>
            <option value="om">Afaan Oromoo</option>
            <option value="ti">ትግርኛ</option>
            <option value="en">English</option>
          </select>
        </div>

        {!shop ? (
          <ShopRegisterForm lang={lang} onCompleteRegistration={onRegister} />
        ) : (
          <PinUnlockPad lang={lang} shop={shop} onUnlock={onUnlock} />
        )}
      </div>
    </div>
  );
}
