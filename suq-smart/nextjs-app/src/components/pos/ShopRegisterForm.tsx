'use client';

import React, { useState } from 'react';
import { Store, KeyRound, Loader2 } from 'lucide-react';
import { Language, ShopProfile } from '@/types/pos';
import { t } from '@/i18n/translations';
import { isValidEtPhone, sanitizeEtPhone } from '@/utils/phoneEt';
import { makeUuid } from '@/db/syncEngine';

interface ShopRegisterFormProps {
  lang: Language;
  onCompleteRegistration: (shop: ShopProfile, ownerPin: string) => Promise<void> | void;
}

const REG_ERR: Record<Language, { shop: string; phone: string; pin: string }> = {
  am: { shop: 'እባክዎ የሱቁን ስም ያስገቡ', phone: 'ትክክለኛ 10 አሃዝ ስልክ ያስገቡ (09... ወይም 07...)', pin: 'ባለ 4 አሃዝ የባለቤት PIN ያስገቡ' },
  om: { shop: 'Maaloo maqaa suuqii galchi', phone: 'Bilbila sirrii galchi (09... ykn 07...)', pin: 'PIN abbaa dijiitii 4 galchi' },
  ti: { shop: 'በጃኹም ስም ዱኳን ኣእትዉ', phone: 'ቅኑዕ 10 ኣሃዝ ስልኪ ኣእቱ (09... ወይ 07...)', pin: '4 ኣሃዝ PIN ዋና ኣእቱ' },
  en: { shop: 'Please enter your shop name', phone: 'Enter valid 10-digit Ethiopian phone (09... or 07...)', pin: 'Enter a 4-digit Owner PIN' },
};

export function ShopRegisterForm({ lang, onCompleteRegistration }: ShopRegisterFormProps) {
  const [shopName, setShopName] = useState('');
  const [subCity, setSubCity] = useState('Bole / Addis Ababa');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [pin, setPin] = useState('');
  const [referredBy, setReferredBy] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errCopy = REG_ERR[lang];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!shopName.trim()) { setError(errCopy.shop); return; }
    if (!isValidEtPhone(ownerPhone)) { setError(errCopy.phone); return; }
    if (!/^\d{4}$/.test(pin)) { setError(errCopy.pin); return; }

    setSubmitting(true);
    try {
      const cleanPhone = sanitizeEtPhone(ownerPhone.trim());
      const prefix = shopName.trim().slice(0, 4).toUpperCase().replace(/[^A-Z]/g, '') || 'SUQ';
      const randomSuffix = Array.from(crypto.getRandomValues(new Uint8Array(6)))
        .map((value) => value.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase();
      const code = `${prefix}-${randomSuffix}`;
      await onCompleteRegistration(
        {
          id: makeUuid(),
          shopName: shopName.trim(),
          ownerName: 'Owner',
          ownerPhone: cleanPhone,
          subCity: subCity.trim() || 'Addis Ababa',
          referralCode: code,
          referredBy: referredBy.trim().toUpperCase() || undefined,
        },
        pin
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-3 rounded-3xl bg-white p-5 shadow-md border border-slate-200 text-slate-900">
      <div className="flex items-center gap-2 text-emerald-700 font-extrabold text-sm">
        <Store className="h-5 w-5 shrink-0" />
        <span>{t(lang, 'registerShopTitle')}</span>
      </div>
      <input type="text" placeholder={t(lang, 'shopNamePh')} value={shopName} onChange={(e) => { setError(null); setShopName(e.target.value); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold" />
      <input type="text" placeholder={t(lang, 'subCityPh')} value={subCity} onChange={(e) => setSubCity(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
      <input type="tel" maxLength={13} placeholder="09... / 07..." value={ownerPhone} onChange={(e) => { setError(null); setOwnerPhone(sanitizeEtPhone(e.target.value)); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
      <div className="relative">
        <KeyRound className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
        <input type="password" inputMode="numeric" maxLength={4} placeholder={t(lang, 'createOwnerPinPh')} value={pin} onChange={(e) => { setError(null); setPin(e.target.value.replace(/\D/g, '')); }} className="w-full min-h-[42px] rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm font-extrabold tracking-widest" />
      </div>
      <input type="text" placeholder={t(lang, 'referralCodePh')} value={referredBy} onChange={(e) => setReferredBy(e.target.value)} className="w-full rounded-xl border border-dashed border-amber-400 bg-amber-50/40 px-3 py-2 text-xs" />
      {error && <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}
      <button type="submit" disabled={submitting} className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-sm active:scale-[0.99] disabled:opacity-60">
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        <span>{t(lang, 'startTrialBtn')}</span>
      </button>
    </form>
  );
}
