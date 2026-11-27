'use client';

import React, { useEffect, useState } from 'react';
import { Lock, Delete, ShieldCheck, UserCheck, KeyRound } from 'lucide-react';
import { Language, PinRecord, ShopProfile, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { sanitizeEtPhone } from '@/utils/phoneEt';
import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';
import {
  clearPinLockState,
  createPinRecord,
  getPinLockState,
  MAX_PIN_ATTEMPTS,
  recordFailedPinAttempt,
  verifyPin,
} from '@/utils/pinCrypto';

interface PinUnlockPadProps {
  lang: Language;
  shop: ShopProfile;
  onUnlock: (role: UserRole) => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0'];
const LOCK_KEY = 'pin_unlock_lock';
const MISSING_PIN: Record<Language, { owner: string; helper: string }> = {
  am: { owner: 'የPIN ቁጥር አልተዘጋጀም። «PIN ረስተዋል?» በመጫን ያዘጋጁ።', helper: 'የረዳት PIN አልተዘጋጀም። ባለቤቱ እንዲያዘጋጅ ይጠይቁ።' },
  om: { owner: 'PIN hin qophoofne. “PIN Irraanfattee?” filadhu.', helper: 'PIN gargaaraa hin qophoofne. Abbaa suuqii gaafadhu.' },
  ti: { owner: 'PIN ኣይተዳለወን። «PIN ረሲዕካ?» ብምጥዋቕ ኣዳልዉ።', helper: 'PIN ሓጋዚ ኣይተዳለወን። ዋና ከዳልዎ ሕተቱ።' },
  en: { owner: 'No PIN is set. Use “Forgot PIN?” to create one.', helper: 'No helper PIN is set. Ask the owner to create one.' },
};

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
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [recPhone, setRecPhone] = useState('');
  const [recPin, setRecPin] = useState('');

  const rec = RECOVERY_COPY[lang];

  useEffect(() => {
    void getPinLockState(LOCK_KEY).then((state) => {
      const activeLock = state.lockUntil > 0;
      setIsLocked(activeLock);
      if (activeLock) setError(t(lang, 'lockedOut'));
    });
  }, [lang]);

  const handleDigit = async (digit: string) => {
    if (verifying) return;
    const lockState = await getPinLockState(LOCK_KEY);
    if (lockState.lockUntil > 0) {
      setIsLocked(true);
      setError(t(lang, 'lockedOut'));
      return;
    }

    const next = (pin + digit).slice(0, 4);
    setPin(next);
    setError(null);
    setStatusMsg(null);

    if (next.length === 4) {
      setVerifying(true);
      try {
        const metaKey = role === 'owner' ? 'owner_pin_record' : 'helper_pin_record';
        const record = await idbGetMeta<PinRecord>(metaKey);
        if (!record) {
          setPin('');
          setError(MISSING_PIN[lang][role]);
          return;
        }

        const valid = await verifyPin(next, record.salt, record.hash);
        if (valid) {
          await clearPinLockState(LOCK_KEY);
          setIsLocked(false);
          setPin('');
          onUnlock(role);
        } else {
          const updatedLock = await recordFailedPinAttempt(LOCK_KEY);
          setPin('');
          const lockedNow = updatedLock.lockUntil > 0;
          setIsLocked(lockedNow);
          if (lockedNow) {
            setError(t(lang, 'lockedOut'));
          } else {
            const left = Math.max(0, MAX_PIN_ATTEMPTS - updatedLock.attempts);
            setError(`${t(lang, 'invalidPin')} (${left} ${t(lang, 'attemptsLeft')})`);
          }
        }
      } finally {
        setVerifying(false);
      }
    }
  };

  const handleReset = async () => {
    setError(null);
    if (!shop.ownerPhone || sanitizeEtPhone(recPhone) !== sanitizeEtPhone(shop.ownerPhone)) { setError(rec.badPhone); return; }
    if (!/^\d{4}$/.test(recPin)) { setError(rec.badPin); return; }
    const nextRecord = await createPinRecord(recPin);
    await Promise.all([
      idbSetMeta('owner_pin_record', nextRecord),
      clearPinLockState(LOCK_KEY),
    ]);
    setIsLocked(false);
    setRecovering(false);
    setRecPhone('');
    setRecPin('');
    setStatusMsg(rec.done);
  };

  return (
    <div className="space-y-4 rounded-3xl bg-white p-5 text-slate-900 shadow-2xl">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">{shop.subCity}</p>
        <h2 className="text-lg font-extrabold truncate">{formatDisplayName(shop.shopName, lang)}</h2>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
        <button type="button" onClick={() => { setRole('owner'); setPin(''); setError(null); setRecovering(false); }} className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold ${role === 'owner' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600'}`}>
          <ShieldCheck className="h-4 w-4" /> {t(lang, 'owner')}
        </button>
        <button type="button" onClick={() => { setRole('helper'); setPin(''); setError(null); setRecovering(false); }} className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold ${role === 'helper' ? 'bg-sky-600 text-white shadow' : 'text-slate-600'}`}>
          <UserCheck className="h-4 w-4" /> {t(lang, 'helper')}
        </button>
      </div>

      {recovering ? (
        <div className="space-y-2.5 rounded-2xl bg-slate-50 p-3 border border-slate-200">
          <input type="tel" maxLength={13} placeholder={rec.phonePh} value={recPhone} onChange={(e) => { setError(null); setRecPhone(sanitizeEtPhone(e.target.value)); }} className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold" />
          <input type="password" inputMode="numeric" maxLength={4} placeholder={rec.newPinPh} value={recPin} onChange={(e) => { setError(null); setRecPin(e.target.value.replace(/\D/g, '')); }} className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-sm font-extrabold tracking-widest" />
          {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => { setRecovering(false); setError(null); }} className="flex-1 min-h-[40px] rounded-xl bg-white py-2 text-xs font-bold text-slate-600 border border-slate-200">✕</button>
            <button type="button" onClick={() => void handleReset()} className="flex-1 min-h-[40px] rounded-xl bg-emerald-600 py-2 text-xs font-extrabold text-white">{rec.resetBtn}</button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col items-center gap-2 py-1">
            <span className="flex items-center gap-1 text-xs text-slate-500"><Lock className="h-3.5 w-3.5" /> {t(lang, 'enterPin')}</span>
            <div className="flex gap-3">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className={`h-4 w-4 rounded-full border-2 transition ${pin.length > idx ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-slate-100'}`} />
              ))}
            </div>
            {error && <p className="text-xs font-bold text-rose-600 text-center">{error}</p>}
            {statusMsg && <p className="text-xs font-bold text-emerald-600 text-center">{statusMsg}</p>}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {KEYS.map((k, i) => (
              <button
                key={i}
                type="button"
                disabled={k === '' || isLocked || verifying}
                onClick={() => void handleDigit(k)}
                className={`flex min-h-[52px] items-center justify-center rounded-2xl text-lg font-extrabold transition active:scale-95 ${k === '' ? 'invisible' : 'bg-slate-100 text-slate-900 hover:bg-slate-200 disabled:opacity-40'}`}
              >
                {k}
              </button>
            ))}
            <button
              type="button"
              disabled={isLocked || verifying || pin.length === 0}
              onClick={() => { setPin((p) => p.slice(0, -1)); setError(null); }}
              aria-label="Delete digit"
              className="flex min-h-[52px] items-center justify-center rounded-2xl bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40"
            >
              <Delete className="h-5 w-5" />
            </button>
          </div>

          {role === 'owner' && (
            <div className="text-center pt-1">
              <button type="button" onClick={() => { setRecovering(true); setError(null); }} className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline">
                <KeyRound className="h-3.5 w-3.5" /> {rec.forgot}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
