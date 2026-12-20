'use client';

import React from 'react';
import { LockKeyhole, LogOut } from 'lucide-react';
import { Language, ShopProfile, ToastType, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { AUTH_COPY } from './authCopy';
import { PasswordChangeDrawer } from './PasswordChangeDrawer';
import { PinChangeDrawer } from './PinChangeDrawer';

interface Props {
  lang: Language;
  shop: ShopProfile;
  role: UserRole;
  onLockScreen: () => void;
  onSignOut: () => Promise<void> | void;
  onNotify: (msg: string, type?: ToastType) => void;
}

export function ProfileSubscriptionTab({
  lang, shop, role, onLockScreen, onSignOut, onNotify,
}: Props) {
  return (
    <div className="w-full min-w-0 space-y-3 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3.5 border border-slate-200 shadow-sm">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase text-emerald-700 truncate">{shop.subCity}</p>
          <h2 className="text-base font-extrabold text-slate-900 truncate">{formatDisplayName(shop.shopName, lang)}</h2>
          <p className="text-xs text-slate-500 truncate">{role === 'owner' ? t(lang, 'ownerMode') : t(lang, 'helperMode')}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          <button type="button" onClick={onLockScreen} className="min-h-[38px] flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white active:scale-95">
            <LockKeyhole className="h-3.5 w-3.5" /> {t(lang, 'lockScreen')}
          </button>
          <button
            type="button"
            onClick={() => {
              void (async () => {
                try {
                  await onSignOut();
                } catch (reason) {
                  onNotify(reason instanceof Error ? reason.message : 'Sign out failed', 'error');
                }
              })();
            }}
            className="min-h-[38px] flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 active:scale-95"
          >
            <LogOut className="h-3.5 w-3.5" /> {AUTH_COPY[lang].signOut}
          </button>
        </div>
      </div>

      {role === 'owner' && !shop.isDemo && (
        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <p className="text-xs font-extrabold text-slate-800">{AUTH_COPY[lang].staffManagement}</p>
          <PinChangeDrawer lang={lang} shopId={shop.id} isDemo={shop.isDemo} onSuccess={(msg) => onNotify(msg, 'success')} />
          <PasswordChangeDrawer lang={lang} shopId={shop.id} isDemo={shop.isDemo} onSuccess={(msg) => onNotify(msg, 'success')} />
        </div>
      )}
    </div>
  );
}
