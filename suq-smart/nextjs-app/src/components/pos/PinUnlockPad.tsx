'use client';

import React, { useState } from 'react';
import { Lock, Delete, ShieldCheck, UserCheck, KeyRound } from 'lucide-react';
import { Language, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { sanitizeEtPhone } from '@/utils/creditPdf';
import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';
import { hashPin, verifyPin } from '@/utils/pinCrypto';
import { ShopProfile } from './ShopRegisterForm';

interface PinUnlockPadProps {
  lang: Language;
  shop: ShopProfile;
  onUnlock: (role: UserRole) => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0'];

const RECOVERY_COPY: Record<Language, { forgot: string; phonePh: string; newPinPh: string; resetBtn: string; badPhone: string; badPin: string; done: string }> = {
  am: { forgot: 'PIN ረስተዋል?', phonePh: 'የተመዘገበ የባለቤት ስልክ ያስገቡ', newPinPh: 'አዲስ ባለ 4 አሃዝ PIN', resetBtn: 'PIN ቀይር', badPhone: 'የተመዘገበው ስልክ ትክክል አይደለም', badPin: 'ባለ 4 አሃዝ ቁጥር ያስገቡ', done: 'PIN ተቀይሯል — አሁን ይግቡ' },
  om: { forgot: 'PIN Irraanfattee?', phonePh: 'Bilbila abbaa galmaaʼe galchi', newPinPh: 'PIN haaraa dijiitii 4', resetBtn: 'PIN Haaromsi', badPhone: 'Lakkoofsi bilbilaa sirrii miti', badPin: 'Dijiitii 4 galchi', done: 'PIN haaromfameera' },
  ti: { forgot: 'PIN ረሲዕካ?', phonePh: 'ዝተመዝገበ ስልኪ ዋና ኣእቱ', newPinPh: 'ሓድሽ 4 ኣሃዝ PIN', resetBtn: 'PIN ቀይር', badPhone: 'ዝተመዝገበ ስልኪ ጌጋ ኣሎ', badPin: '4 ኣሃዝ ቁጽሪ ኣእቱ', done: 'PIN ተቐይሩ — ሕጂ እቶ' },
  en: { forgot: 'Forgot PIN?', phonePh: 'Enter registered owner phone', newPinPh: 'New 4-digit Owner PIN', resetBtn: 'Reset PIN', badPhone: 'Phone does not match registered owner phone', badPin: 'Enter a valid 4-digit PIN', done: 'PIN updated — unlock now' },
};

export function PinUnlockPad({ lang, shop, onUnlock }: PinUnlockPadProps) {
  const [role, setRole] = useState<UserRole>('owner');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [recovering, setRecovering] = useState(false);
  const [recPhone, setRecPhone] = useState('');
  const [recPin, setRecPin] = useState('');

  const rec = RECOVERY_COPY[lang];

  const handleDigit = async (digit: string) => {
    if (attempts >= 5) { setError(t(lang, 'lockedOut')); return; }
    const next = pin + digit;
    setPin(next);
    setError(null);

    if (next.length === 4) {
      const metaKey = role === 'owner' ? 'owner_pin_hash' : 'helper_pin_hash';
      const storedHash = await idbGetMeta<string>(metaKey);
      const fallbackHash = await hashPin(role === 'owner' ? '1234' : '0000', shop.referralCode);
      const valid = await verifyPin(next, shop.referralCode, storedHash ?? fallbackHash);

      if (valid) {
        setAttempts(0);
        setPin('');
        onUnlock(role);
      } else {
        setAttempts((a) => a + 1);
        setPin('');
        setError(t(lang, 'invalidPin'));
      }
    }
  };

  const handleReset = async () => {
    setError(null);
    if (sanitizeEtPhone(recPhone) !== sanitizeEtPhone(shop.ownerPhone)) { setError(rec.badPhone); return; }
    if (!/^\d{4}$/.test(recPin)) { setError(rec.badPin); return; }
    const nextHash = await hashPin(recPin, shop.referralCode);
    await idbSetMeta('owner_pin_hash', nextHash);
    setAttempts(0);
    setRecovering(false);
    setRecPhone('');
    setRecPin('');
    setError(rec.done);
  };

  return (
    <div className="space-y-4 rounded-3xl bg-white p-5 text-slate-900 shadow-2xl">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">{shop.subCity}</p>
        <h2 className="text-lg font-extrabold">{formatDisplayName(shop.shopName, lang)}</h2>
        <p className="mt-0.5 text-[11px] font-semibold text-slate-400">Demo PINs — Owner: 1234 · Helper: 0000</p>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
        <button type="button" onClick={() => { setRole('owner'); setPin(''); setError(null); setRecovering(false); }} className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold ${role === 'owner' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600'}`}>
          <ShieldCheck className="h-4 w-4" /> {t(lang, 'owner')}
        </button>
        <button type="button" onClick={() => { setRole('helper'); setPin(''); setError(null); setRecovering(false); }} className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold ${role === 'helper' ? 'bg-sky-600 text-white shadow' : 'text-slate-600'}`}>
          <UserCheck className="h-4 w-4" /> {t(lang, 'helper')}
        </button>
      </div>

      {recovering ? (
        <div className="space-y-2.5 rounded-2xl bg-slate-50 p-3 border border-slate-200">
          <input type="tel" maxLength={13} placeholder={rec.phonePh} value={recPhone} onChange={(e) => { setError(null); setRecPhone(sanitizeEtPhone(e.target.value)); }} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold" />
          <input type="password" inputMode="numeric" maxLength={4} placeholder={rec.newPinPh} value={recPin} onChange={(e) => { setError(null); setRecPin(e.target.value.replace(/\D/g, '')); }} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-sm font-extrabold tracking-widest" />
          {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => { setRecovering(false); setError(null); }} className="flex-1 rounded-xl bg-white py-2 text-xs font-bold text-slate-600 border border-slate-200">✕</button>
            <button type="button" onClick={() => void handleReset()} className="flex-1 rounded-xl bg-emerald-600 py-2 text-xs font-extrabold text-white">{rec.resetBtn}</button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col items-center gap-2 py-1">
            <span className="flex items-center gap-1 text-xs text-slate-500"><Lock className="h-3.5 w-3.5" /> {t(lang, 'enterPin')}</span>
            <div className="flex gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={`dot-${i}`} className={`h-4 w-4 rounded-full border-2 ${pin.length > i ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-slate-100'}`} />
              ))}
            </div>
            {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {KEYS.map((key) =>
              key === '' ? (
                <div key="empty-slot" />
              ) : (
                <button key={`digit-${key}`} type="button" onClick={() => void handleDigit(key)} className="h-12 rounded-xl bg-slate-100 text-lg font-extrabold text-slate-900 active:bg-slate-200">
                  {key}
                </button>
              )
            )}
            <button type="button" onClick={() => setPin((p) => p.slice(0, -1))} aria-label="Backspace" className="flex h-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Delete className="h-5 w-5" />
            </button>
          </div>

          {role === 'owner' && (
            <button type="button" onClick={() => { setRecovering(true); setError(null); }} className="flex w-full items-center justify-center gap-1 text-xs font-bold text-slate-500 hover:text-emerald-700">
              <KeyRound className="h-3.5 w-3.5" /> {rec.forgot}
            </button>
          )}
        </>
      )}
    </div>
  );
}
