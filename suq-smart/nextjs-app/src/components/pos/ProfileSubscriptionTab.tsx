'use client';

import React, { useEffect, useState } from 'react';
import { Bot, Copy, Crown, LogOut, Gift, Check, ShieldCheck, Send, ExternalLink, Loader2 } from 'lucide-react';
import { Customer, ExpenseEntry, Language, Sale, ShopProfile, SubscriptionTier, TelegramCadence, ToastType, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';
import { sumMoney } from '@/utils/money';
import { SubVerifyDrawer } from './SubVerifyDrawer';
import { PinChangeDrawer } from './PinChangeDrawer';
import { PROFILE_COPY, TIER_PRICES } from './profileCopy';

interface Props {
  lang: Language;
  shop: ShopProfile;
  role: UserRole;
  activeTier: SubscriptionTier;
  sales?: Sale[];
  expenses?: ExpenseEntry[];
  customers?: Customer[];
  onSelectTier: (tier: SubscriptionTier) => void;
  onLockScreen: () => void;
  onNotify: (msg: string, type?: ToastType) => void;
}

export function ProfileSubscriptionTab({
  lang, shop, role, activeTier, sales = [], expenses = [], customers = [],
  onSelectTier, onLockScreen, onNotify,
}: Props) {
  const [cadence, setCadence] = useState<TelegramCadence>('daily');
  const [copied, setCopied] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [previewMsg, setPreviewMsg] = useState<string | null>(null);
  const [pendingTier, setPendingTier] = useState<SubscriptionTier | null>(null);

  const c = PROFILE_COPY[lang] ?? PROFILE_COPY.am;
  const backupCode = `SUQ-${shop.id.slice(0, 4).toUpperCase()}-ET`;
  const maskedPhone = shop.ownerPhone.length >= 4 ? `${shop.ownerPhone.slice(0, 2)}•• •••• ${shop.ownerPhone.slice(-2)}` : '••••';

  useEffect(() => {
    void idbGetMeta<TelegramCadence>('telegram_cadence').then((saved) => {
      if (saved) setCadence(saved);
    });
  }, []);

  const handleSelectCadence = (next: TelegramCadence) => {
    setCadence(next);
    void idbSetMeta('telegram_cadence', next);
    onNotify(t(lang, 'savedSuccess'), 'success');
  };

  const copyText = (txt: string, label = '') => {
    navigator.clipboard?.writeText(txt).catch(() => undefined);
    setCopied(true);
    onNotify(`${t(lang, 'savedSuccess')} ${label ? `(${label})` : ''}`, 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendReport = async () => {
    setSendingReport(true);
    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      const activeSales = sales.filter((s) => s.status === 'completed' && s.createdAt.startsWith(todayStr));
      const grossSales = sumMoney(activeSales.map((s) => s.totalAmount));
      const netProfit = sumMoney(activeSales.map((s) => s.totalProfit));
      const cashTotal = sumMoney(activeSales.filter((s) => s.paymentMethod === 'cash').map((s) => s.totalAmount));
      const digitalTotal = sumMoney(activeSales.filter((s) => s.paymentMethod === 'telebirr').map((s) => s.totalAmount));
      const activeExpenses = expenses.filter((e) => e.createdAt.startsWith(todayStr));
      const expensesTotal = sumMoney(activeExpenses.map((e) => e.amount));
      const totalDebt = sumMoney(customers.map((cust) => cust.totalDebt));

      const res = await fetch('/api/telegram/send-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopId: shop.id,
          shopName: shop.shopName,
          subCity: shop.subCity,
          referralCode: shop.referralCode,
          cadence,
          lang,
          metrics: { grossSales, netProfit, cashTotal, digitalTotal, expensesTotal, totalDebt },
        }),
      });

      const data = (await res.json()) as { ok?: boolean; preview?: boolean; formattedMessage?: string };
      if (data.formattedMessage) {
        setPreviewMsg(data.formattedMessage);
        onNotify(data.preview ? t(lang, 'reportPreview') : t(lang, 'telegramReportSent'), 'success');
      }
    } catch {
      onNotify(t(lang, 'syncError'), 'error');
    } finally {
      setSendingReport(false);
    }
  };

  const pendingPlan = TIER_PRICES.find((p) => p.id === pendingTier) ?? TIER_PRICES[0];

  return (
    <div className="w-full min-w-0 space-y-3 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3.5 border border-slate-200 shadow-sm">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase text-emerald-700 truncate">{shop.subCity}</p>
          <h2 className="text-base font-extrabold text-slate-900 truncate">{formatDisplayName(shop.shopName, lang)}</h2>
          <p className="text-xs text-slate-500 truncate">{maskedPhone} · {role === 'owner' ? t(lang, 'ownerMode') : t(lang, 'helperMode')}</p>
        </div>
        <button type="button" onClick={onLockScreen} className="shrink-0 min-h-[38px] flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white active:scale-95">
          <LogOut className="h-3.5 w-3.5" /> {t(lang, 'lockScreen')}
        </button>
      </div>

      <div className="rounded-2xl bg-sky-50 p-3.5 border border-sky-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-sky-900"><Bot className="h-4 w-4 text-sky-600" /> {c.tg}</span>
          <a href={`https://t.me/SuqSmartBot?start=${shop.referralCode}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-2.5 py-1 text-[10px] font-extrabold text-white shadow-sm hover:bg-sky-700">
            <ExternalLink className="h-3 w-3" /> {c.linkBtn}
          </a>
        </div>
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-sky-800">{c.cadenceTitle}:</span>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-sky-100/70 p-1">
            {(['daily', 'weekly', 'instant'] as TelegramCadence[]).map((k) => (
              <button key={k} type="button" onClick={() => handleSelectCadence(k)} className={`min-h-[32px] rounded-lg py-1 px-1 text-[10px] font-extrabold transition truncate ${cadence === k ? 'bg-sky-700 text-white shadow-sm' : 'text-sky-900 hover:bg-white/60'}`}>{c.cadences[k]}</button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-sky-200">
          <span className="font-mono text-xs font-bold text-slate-700 truncate">/link {shop.referralCode}</span>
          <button type="button" onClick={() => copyText(`/link ${shop.referralCode}`, c.copy)} className="flex items-center gap-1 text-xs font-bold text-sky-700">{copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {c.copy}</button>
        </div>
        <button type="button" disabled={sendingReport} onClick={() => void handleSendReport()} className="flex w-full min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-sky-700 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-sky-800 disabled:opacity-50 active:scale-98">
          {sendingReport ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          <span>{sendingReport ? c.sendingReport : c.sendReport}</span>
        </button>
      </div>

      {previewMsg && (
        <div className="rounded-2xl bg-slate-900 p-3.5 text-white border border-slate-700 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-emerald-400">{t(lang, 'reportPreview')}</span>
            <button type="button" onClick={() => setPreviewMsg(null)} className="text-slate-400 text-xs hover:text-white">✕</button>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs bg-slate-950 p-2.5 rounded-xl text-slate-200 border border-slate-800 overflow-x-auto">{previewMsg}</pre>
          <button type="button" onClick={() => copyText(previewMsg, t(lang, 'reportCopied'))} className="flex w-full min-h-[36px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-700 active:scale-95">
            <Copy className="h-3.5 w-3.5" /> {t(lang, 'copyReport')}
          </button>
        </div>
      )}

      <div className="rounded-2xl bg-amber-50 p-3.5 border border-amber-200 space-y-1">
        <div className="flex items-center justify-between"><span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900"><Gift className="h-4 w-4 text-amber-600" /> {c.ref}</span><button type="button" onClick={() => copyText(shop.referralCode, shop.referralCode)} className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-extrabold text-white">{shop.referralCode}</button></div>
        <p className="text-[11px] text-amber-800">{c.refDesc}</p>
      </div>

      {role === 'owner' && (
        <>
          <div className="rounded-2xl bg-white p-3.5 border border-slate-200 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800"><ShieldCheck className="h-4 w-4 text-emerald-600" /> {c.recTitle}</span>
            <button type="button" onClick={() => copyText(backupCode, backupCode)} className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-extrabold text-slate-900">{backupCode}</button>
          </div>
          <PinChangeDrawer lang={lang} onSuccess={(msg) => onNotify(msg, 'success')} />
          <div className="space-y-2 rounded-2xl bg-white p-3.5 border border-slate-200">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800"><Crown className="h-4 w-4 text-amber-500" /> {c.plans}</p>
            {TIER_PRICES.map(({ id, mo, yr }) => (
              <div key={id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5 ${activeTier === id ? 'border-emerald-600 bg-emerald-50/70' : 'border-slate-200'}`}>
                <div className="min-w-0 flex-1"><p className="text-xs font-extrabold text-slate-900">{c.tiers[id][0]}</p><p className="text-[10px] text-slate-500">{c.tiers[id][1]}</p></div>
                <button type="button" onClick={() => setPendingTier(id)} className="shrink-0 min-h-[34px] rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white">{mo} ETB / {yr} yr</button>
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
