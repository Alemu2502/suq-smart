'use client';

import React, { useState } from 'react';
import { Store, KeyRound, Loader2 } from 'lucide-react';
import { Language } from '@/types/pos';
import { isValidEtPhone, sanitizeEtPhone } from '@/utils/phoneEt';
import { AUTH_COPY } from './authCopy';
import { SecretInput } from './SecretInput';

export interface RegistrationDetails {
  shopName: string;
  subCity: string;
  ownerName: string;
  phone: string;
  password: string;
  ownerPin: string;
  helperPin: string;
}

interface ShopRegisterFormProps {
  lang: Language;
  onCompleteRegistration: (details: RegistrationDetails) => Promise<void> | void;
}

const NAME_IN_PW_ERR: Record<Language, string> = {
  am: 'የይለፍ ቃሉ የእርስዎን ስም ወይም የሱቅ ስም ማካተት የለበትም',
  om: 'Jechi darbii maqaa kee ykn maqaa suuqii qabaachuu hin qabu',
  ti: 'መሕለፊ ቃል ስምካ ወይ ስም ዱኳን ክሕዝ የብሉን',
  en: 'Password cannot contain your name or shop name',
};

function containsIdentityToken(password: string, ownerName: string, shopName: string): boolean {
  const lowerPw = password.toLowerCase();
  const tokens = `${ownerName} ${shopName}`
    .toLowerCase()
    .split(/[^a-z0-9\u1200-\u137f]+/)
    .filter((token) => token.length >= 3);
  return tokens.some((token) => lowerPw.includes(token));
}

export function ShopRegisterForm({ lang, onCompleteRegistration }: ShopRegisterFormProps) {
  const c = AUTH_COPY[lang];
  const [shopName, setShopName] = useState('');
  const [subCity, setSubCity] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [ownerPin, setOwnerPin] = useState('');
  const [helperPin, setHelperPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (
      !shopName.trim() ||
      !subCity.trim() ||
      !ownerName.trim() ||
      !phone.trim() ||
      !password ||
      !/^\d{4}$/.test(ownerPin) ||
      !/^\d{4}$/.test(helperPin)
    ) {
      setError(c.required);
      return;
    }
    const cleanPhone = sanitizeEtPhone(phone.trim());
    if (!isValidEtPhone(cleanPhone)) {
      setError(c.invalidPhone);
      return;
    }
    if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password)
    ) {
      setError(c.weakPassword);
      return;
    }
    if (containsIdentityToken(password, ownerName, shopName)) {
      setError(NAME_IN_PW_ERR[lang]);
      return;
    }
    if (password !== confirmPassword) {
      setError(c.passwordMismatch);
      return;
    }
    if (ownerPin === helperPin) {
      setError(c.pinConflict);
      return;
    }

    setSubmitting(true);
    try {
      await onCompleteRegistration({
        shopName: shopName.trim(),
        subCity: subCity.trim(),
        ownerName: ownerName.trim(),
        phone: cleanPhone,
        password,
        ownerPin,
        helperPin,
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
        <input type="text" autoComplete="organization" value={shopName} onChange={(e) => { setError(null); setShopName(e.target.value); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold" />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1 text-xs font-bold text-slate-700">
          <span>{c.location}</span>
          <input type="text" autoComplete="address-level2" value={subCity} onChange={(e) => { setError(null); setSubCity(e.target.value); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </label>
        <label className="block space-y-1 text-xs font-bold text-slate-700">
          <span>{c.ownerName}</span>
          <input type="text" autoComplete="name" value={ownerName} onChange={(e) => { setError(null); setOwnerName(e.target.value); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </label>
      </div>
      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.phone}</span>
        <input type="tel" maxLength={13} autoComplete="tel" placeholder="09... or 07..." value={phone} onChange={(e) => { setError(null); setPhone(sanitizeEtPhone(e.target.value)); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold" />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1 text-xs font-bold text-slate-700">
          <span>{c.password}</span>
          <SecretInput autoComplete="new-password" value={password} onChange={(e) => { setError(null); setPassword(e.target.value); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 py-2 text-sm" />
        </label>
        <label className="block space-y-1 text-xs font-bold text-slate-700">
          <span>{c.confirmPassword}</span>
          <SecretInput autoComplete="new-password" value={confirmPassword} onChange={(e) => { setError(null); setConfirmPassword(e.target.value); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 py-2 text-sm" />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1 text-xs font-bold text-slate-700">
          <span>{c.ownerPin}</span>
          <SecretInput
            leftIcon={<KeyRound className="h-4 w-4 text-emerald-600" />}
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={4}
            value={ownerPin}
            onChange={(e) => { setError(null); setOwnerPin(e.target.value.replace(/\D/g, '')); }}
            className="w-full min-h-[42px] rounded-xl border border-slate-300 py-2 text-sm font-extrabold tracking-widest"
          />
        </label>
        <label className="block space-y-1 text-xs font-bold text-slate-700">
          <span>{c.helperPin}</span>
          <SecretInput
            leftIcon={<KeyRound className="h-4 w-4 text-sky-600" />}
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={4}
            value={helperPin}
            onChange={(e) => { setError(null); setHelperPin(e.target.value.replace(/\D/g, '')); }}
            className="w-full min-h-[42px] rounded-xl border border-slate-300 py-2 text-sm font-extrabold tracking-widest"
          />
        </label>
      </div>
      {error && <p role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}
      <button type="submit" disabled={submitting} className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-sm active:scale-[0.99] disabled:opacity-60">
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        <span>{c.registerButton}</span>
      </button>
    </form>
  );
}
