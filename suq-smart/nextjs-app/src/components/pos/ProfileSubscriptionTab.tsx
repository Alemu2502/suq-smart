'use client';

import React, { useState } from 'react';
import { Bot, Crown, LogOut, Gift, ShieldCheck, ExternalLink, LockKeyhole } from 'lucide-react';
import { Language, ShopProfile, SubscriptionTier, ToastType, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { SubVerifyDrawer } from './SubVerifyDrawer';
import { PinChangeDrawer } from './PinChangeDrawer';
import { PROFILE_COPY, TIER_PRICES } from './profileCopy';
import { AUTH_COPY } from './authCopy';

interface Props {
  lang: Language;
  shop: ShopProfile;
  role: UserRole;
  activeTier: SubscriptionTier;
  onSelectTier: (tier: SubscriptionTier) => void;
  onLockScreen: () => void;
  onSignOut: () => Promise<void> | void;
  onNotify: (msg: string, type?: ToastType) => void;
}

export function ProfileSubscriptionTab({
  lang, shop, role, activeTier,
  onSelectTier, onLockScreen, onSignOut, onNotify,
}: Props) {
  const [pendingTier, setPendingTier] = useState<SubscriptionTier | null>(null);

  const c = PROFILE_COPY[lang] ?? PROFILE_COPY.am;
  const backupCode = `SUQ-${shop.id.slice(0, 4).toUpperCase()}-ET`;
  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'suqsmart_addis_bot';
  const telegramBotUrl = `https://t.me/${botUsername}?start=${encodeURIComponent(shop.referralCode)}`;

  const copyText = (txt: string, label = '') => {
    navigator.clipboard?.writeText(txt).catch(() => undefined);
    onNotify(`${t(lang, 'savedSuccess')} ${label ? `(${label})` : ''}`, 'success');
  };

  const pendingPlan = TIER_PRICES.find((p) => p.id === pendingTier) ?? TIER_PRICES[0];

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
          {role === 'owner' && (
            <button type="button" onClick={() => {
              void (async () => {
                try {
                  await onSignOut();
                } catch (reason) {
                  onNotify(reason instanceof Error ? reason.message : 'Sign out failed', 'error');
                }
              })();
            }} className="min-h-[38px] flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 active:scale-95">
              <LogOut className="h-3.5 w-3.5" /> {AUTH_COPY[lang].signOut}
            </button>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-sky-50 p-3.5 border border-sky-200 space-y-2.5">
        <div className="space-y-1">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-sky-900">
            <Bot className="h-4 w-4 text-sky-600" /> {c.tg}
          </span>
          <p className="text-[11px] text-sky-800">{c.tgDesc}</p>
        </div>
        <a
          href={telegramBotUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-sky-700 active:scale-[0.99]"
        >
          <ExternalLink className="h-4 w-4" />
          <span>{c.connectBot}</span>
        </a>
      </div>

      <div className="rounded-2xl bg-amber-50 p-3.5 border border-amber-200 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900"><Gift className="h-4 w-4 text-amber-600 shrink-0" /> {c.ref}</span>
          <button type="button" onClick={() => copyText(shop.referralCode, shop.referralCode)} className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-extrabold text-white">{shop.referralCode}</button>
        </div>
        <p className="text-[11px] text-amber-800">{c.refDesc}</p>
      </div>

      {role === 'owner' && (
        <>
          <div className="rounded-2xl bg-white p-3.5 border border-slate-200 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800"><ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" /> {c.recTitle}</span>
            <button type="button" onClick={() => copyText(backupCode, backupCode)} className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-extrabold text-slate-900">{backupCode}</button>
          </div>
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5">
            <p className="text-xs font-extrabold text-slate-800">{AUTH_COPY[lang].staffManagement}</p>
            {shop.isDemo ? (
              <button type="button" onClick={() => onNotify(AUTH_COPY[lang].resetDisabled, 'info')} className="min-h-[40px] w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
                {AUTH_COPY[lang].resetCashierPin}
              </button>
            ) : (
              <PinChangeDrawer lang={lang} shopId={shop.id} onSuccess={(msg) => onNotify(msg, 'success')} />
            )}
          </div>
          <div className="space-y-2 rounded-2xl bg-white p-3.5 border border-slate-200">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800"><Crown className="h-4 w-4 text-amber-500" /> {c.plans}</p>
            {TIER_PRICES.map(({ id, mo, yr }) => (
              <div key={id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5 ${activeTier === id ? 'border-emerald-600 bg-emerald-50/70' : 'border-slate-200'}`}>
                <div className="min-w-0 flex-1"><p className="text-xs font-extrabold text-slate-900">{c.tiers[id][0]}</p><p className="text-[10px] text-slate-500">{c.tiers[id][1]}</p></div>
                <button type="button" onClick={() => setPendingTier(id)} className="shrink-0 min-h-[34px] rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white">{mo} ETB/month · {yr} ETB/year</button>
              </div>
            ))}
          </div>
          {pendingTier && (
            <SubVerifyDrawer lang={lang} tier={pendingTier} monthly={pendingPlan.mo} yearly={pendingPlan.yr} title={c.payTitle} placeholder={c.refPh} btnLabel={c.verifyBtn} badRefMsg={c.badRef} onVerified={(tId) => { onSelectTier(tId); setPendingTier(null); onNotify(t(lang, 'savedSuccess'), 'success'); }} onClose={() => setPendingTier(null)} />
          )}
        </>
      )}
    </div>
  );
}
