'use client';

import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { Language, SubscriptionTier } from '@/types/pos';

interface Props {
  lang: Language;
  tier: SubscriptionTier;
  monthly: number;
  yearly: number;
  title: string;
  placeholder: string;
  btnLabel: string;
  badRefMsg: string;
  onVerified: (tier: SubscriptionTier, billing: 'monthly' | 'yearly', provider: 'telebirr' | 'cbe', refId: string) => void;
  onClose: () => void;
}

const TB_DEST = process.env.NEXT_PUBLIC_PAY_TELEBIRR;
const CBE_DEST = process.env.NEXT_PUBLIC_PAY_CBE;
const PAYMENT_MISSING: Record<Language, string> = {
  am: 'የክፍያ መቀበያ መረጃ አልተዘጋጀም።',
  om: 'Odeeffannoon kaffaltii hin qophoofne.',
  ti: 'ሓበሬታ ተቐባሊ ክፍሊት ኣይተዳለወን።',
  en: 'Payment recipient is not configured.',
};

const BILL_LABEL: Record<Language, [string, string]> = {
  am: ['ወርሃዊ', 'ዓመታዊ (2 ወር ነጻ)'],
  om: ['Jiʼaan', 'Waggaa (Jiʼa 2 Bilisa)'],
  ti: ['ወርሓዊ', 'ዓመታዊ (2 ወርሒ ነጻ)'],
  en: ['Monthly', 'Annual (2 Mo Free)'],
};

export function SubVerifyDrawer({ lang, tier, monthly, yearly, title, placeholder, btnLabel, badRefMsg, onVerified, onClose }: Props) {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [provider, setProvider] = useState<'telebirr' | 'cbe'>('telebirr');
  const [refId, setRefId] = useState('');
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const amount = billing === 'monthly' ? monthly : yearly;
  const configuredDest = provider === 'telebirr' ? TB_DEST : CBE_DEST;
  const dest = configuredDest || PAYMENT_MISSING[lang];
  const [moLbl, yrLbl] = BILL_LABEL[lang] ?? BILL_LABEL.am;

  const copyDest = () => {
    if (!configuredDest) return;
    navigator.clipboard?.writeText(dest).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const submit = () => {
    if (!configuredDest) { setErr(PAYMENT_MISSING[lang]); return; }
    const clean = refId.trim().toUpperCase();
    if (clean.length < 6) { setErr(badRefMsg); return; }
    onVerified(tier, billing, provider, clean);
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-2xl border-2 border-emerald-600 bg-white p-4 shadow-2xl space-y-3">
        <div className="flex items-center justify-between"><span className="text-xs font-extrabold text-slate-900">{title} · {amount.toLocaleString()} ETB</span><button type="button" onClick={onClose} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">✕</button></div>
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
          <button type="button" onClick={() => setBilling('monthly')} className={`min-h-[34px] rounded-lg py-1.5 text-[11px] font-extrabold ${billing === 'monthly' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>{moLbl} ({monthly})</button>
          <button type="button" onClick={() => setBilling('yearly')} className={`min-h-[34px] rounded-lg py-1.5 text-[11px] font-extrabold ${billing === 'yearly' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>{yrLbl}</button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" onClick={() => setProvider('telebirr')} className={`min-h-[38px] rounded-xl py-2 text-xs font-extrabold border ${provider === 'telebirr' ? 'bg-sky-700 text-white border-sky-700' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>Telebirr</button>
          <button type="button" onClick={() => setProvider('cbe')} className={`min-h-[38px] rounded-xl py-2 text-xs font-extrabold border ${provider === 'cbe' ? 'bg-amber-600 text-white border-amber-600' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>CBE Bank</button>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-slate-100 px-3 py-2 border border-slate-200">
          <span className="font-mono text-sm font-extrabold text-slate-900">{dest}</span>
          <button type="button" disabled={!configuredDest} onClick={copyDest} className="flex items-center gap-1 text-xs font-bold text-emerald-700 disabled:opacity-40">{copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} Copy</button>
        </div>
        <input type="text" placeholder={placeholder} value={refId} onChange={(e) => { setErr(null); setRefId(e.target.value); }} className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-mono font-bold uppercase" />
        {err && <p className="text-[11px] font-bold text-rose-600">{err}</p>}
        <button type="button" disabled={!configuredDest} onClick={submit} className="w-full min-h-[42px] rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white active:scale-95 disabled:opacity-50">{btnLabel}</button>
      </div>
    </div>
  );
}
