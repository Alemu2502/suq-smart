'use client';

import React, { useState } from 'react';
import { Store, KeyRound, Loader2 } from 'lucide-react';
import { Language } from '@/types/pos';
import { isValidEtPhone, sanitizeEtPhone } from '@/utils/phoneEt';
import { AUTH_COPY } from './authCopy';

export interface RegistrationDetails {
  shopName: string;
  subCity: string;
  ownerName: string;
  identifier: string;
  password: string;
  ownerPin: string;
  referralCode?: string;
}

interface ShopRegisterFormProps {
  lang: Language;
  onCompleteRegistration: (details: RegistrationDetails) => Promise<void> | void;
}

export function ShopRegisterForm({ lang, onCompleteRegistration }: ShopRegisterFormProps) {
  const c = AUTH_COPY[lang];
  const [shopName, setShopName] = useState('');
  const [subCity, setSubCity] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pin, setPin] = useState('');
  const [referredBy, setReferredBy] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!shopName.trim() || !subCity.trim() || !ownerName.trim() || !identifier.trim() || !password || !/^\d{4}$/.test(pin)) {
      setError(c.required);
      return;
    }
    const cleanIdentifier = identifier.includes('@')
      ? identifier.trim().toLowerCase()
      : sanitizeEtPhone(identifier.trim());
    if (identifier.includes('@') ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanIdentifier) : !isValidEtPhone(cleanIdentifier)) {
      setError(c.invalidIdentifier);
      return;
    }
    if (password.length < 10) { setError(c.weakPassword); return; }
    if (password !== confirmPassword) { setError(c.passwordMismatch); return; }

    setSubmitting(true);
    try {
      await onCompleteRegistration({
        shopName: shopName.trim(),
        subCity: subCity.trim(),
        ownerName: ownerName.trim(),
        identifier: cleanIdentifier,
        password,
        ownerPin: pin,
        referralCode: referredBy.trim().toUpperCase() || undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-md">
      <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-700">
        <Store className="h-5 w-5 shrink-0" />
        <span>{c.register}</span>
      </div>
      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.shopName}</span>
        <input type="text" autoComplete="organization" value={shopName} onChange={(e) => { setError(null); setShopName(e.target.value); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold" />
      </label>
      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.location}</span>
        <input type="text" autoComplete="address-level2" value={subCity} onChange={(e) => setSubCity(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
      </label>
      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.ownerName}</span>
        <input type="text" autoComplete="name" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
      </label>
      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.identifier}</span>
        <input type="text" autoComplete="username" value={identifier} onChange={(e) => { setError(null); setIdentifier(e.target.value); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
      </label>
      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.password}</span>
        <input type="password" autoComplete="new-password" value={password} onChange={(e) => { setError(null); setPassword(e.target.value); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
      </label>
      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.confirmPassword}</span>
        <input type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => { setError(null); setConfirmPassword(e.target.value); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
      </label>
      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.ownerPin}</span>
        <div className="relative">
          <KeyRound className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={4} value={pin} onChange={(e) => { setError(null); setPin(e.target.value.replace(/\D/g, '')); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm font-extrabold tracking-widest" />
        </div>
      </label>
      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.referralCode}</span>
        <input type="text" value={referredBy} onChange={(e) => setReferredBy(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-dashed border-amber-400 bg-amber-50/40 px-3 py-2 text-xs" />
      </label>
      {error && <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}
      <button type="submit" disabled={submitting} className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-sm active:scale-[0.99] disabled:opacity-60">
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        <span>{c.registerButton}</span>
      </button>
    </form>
  );
}
