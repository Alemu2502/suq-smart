'use client';

import React, { useEffect, useState } from 'react';
import { Delete, KeyRound, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { Language, PinRecord, ShopProfile, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';
import { resetOwnerPin } from '@/services/authClient';
import { AUTH_COPY } from './authCopy';
import {
  clearPinLockState,
  createPinRecord,
  getPinLockKey,
  getPinLockState,
  getPinRecordKey,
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
const MISSING_PIN: Record<Language, { owner: string; helper: string }> = {
  am: { owner: 'የባለቤት PIN አልተዘጋጀም። “PIN ረስተዋል?” ይጠቀሙ።', helper: 'የካሳሽ PIN አልተዘጋጀም። ባለቤቱን ያነጋግሩ።' },
  om: { owner: 'PIN abbaa hin qophoofne. “PIN Irraanfattee?” fayyadami.', helper: 'PIN kaashierii hin qophoofne. Abbaa suuqii qunnami.' },
  ti: { owner: 'PIN ዋና ኣይተዳለወን። “PIN ረሲዕካ?” ተጠቐም።', helper: 'PIN ካሳሺር ኣይተዳለወን። ንዋና ዱኳን ሕተት።' },
  en: { owner: 'No Owner PIN is set. Use “Forgot PIN?” to reset it.', helper: 'No cashier PIN is set. Please ask the shop owner.' },
};

export function PinUnlockPad({ lang, shop, onUnlock }: PinUnlockPadProps) {
  const c = AUTH_COPY[lang];
  const [role, setRole] = useState<UserRole>('owner');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [recovery, setRecovery] = useState<'owner' | 'staff' | null>(null);
  const [accountPassword, setAccountPassword] = useState('');
  const [newPin, setNewPin] = useState('');
  const [resetting, setResetting] = useState(false);
  const lockKey = getPinLockKey(shop.id, 'unlock');

  useEffect(() => {
    void getPinLockState(lockKey).then((state) => {
      const activeLock = state.lockUntil > 0;
      setIsLocked(activeLock);
      if (activeLock) setError(t(lang, 'lockedOut'));
    });
  }, [lang, lockKey]);

  const handleDigit = async (digit: string) => {
    if (verifying) return;
    const lockState = await getPinLockState(lockKey);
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
        const record = await idbGetMeta<PinRecord>(getPinRecordKey(shop.id, role));
        if (!record) {
          setPin('');
          setError(MISSING_PIN[lang][role]);
          return;
        }

        if (await verifyPin(next, record.salt, record.hash)) {
          await clearPinLockState(lockKey);
          setIsLocked(false);
          setPin('');
          onUnlock(role);
        } else {
          const updatedLock = await recordFailedPinAttempt(lockKey);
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
    if (shop.isDemo) {
      setStatusMsg(c.resetDisabled);
      return;
    }
    if (!accountPassword || !/^\d{4}$/.test(newPin)) {
      setError(c.required);
      return;
    }

    setResetting(true);
    try {
      await resetOwnerPin(shop.id, accountPassword, newPin);
      const nextRecord = await createPinRecord(newPin);
      await Promise.all([
        idbSetMeta(getPinRecordKey(shop.id, 'owner'), nextRecord),
        clearPinLockState(lockKey),
      ]);
      setIsLocked(false);
      setRecovery(null);
      setAccountPassword('');
      setNewPin('');
      setStatusMsg(c.pinUpdated);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : c.invalidCredentials);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xl">
      <div className="text-center">
        <p className="truncate text-xs font-bold uppercase tracking-wider text-emerald-700">{shop.subCity}</p>
        <h2 className="truncate text-lg font-extrabold">{formatDisplayName(shop.shopName, lang)}</h2>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
        <button type="button" onClick={() => { setRole('owner'); setPin(''); setError(null); setRecovery(null); }} className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold ${role === 'owner' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600'}`}>
          <ShieldCheck className="h-4 w-4" /> {t(lang, 'owner')}
        </button>
        <button type="button" onClick={() => { setRole('helper'); setPin(''); setError(null); setRecovery(null); }} className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold ${role === 'helper' ? 'bg-sky-600 text-white shadow' : 'text-slate-600'}`}>
          <UserCheck className="h-4 w-4" /> {t(lang, 'helper')}
        </button>
      </div>

      {recovery === 'staff' ? (
        <div role="dialog" aria-modal="true" className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50 p-4">
          <p className="text-sm font-bold text-sky-950">{c.staffRecovery}</p>
          <button type="button" onClick={() => setRecovery(null)} className="min-h-[40px] w-full rounded-xl bg-sky-700 px-3 py-2 text-xs font-extrabold text-white">{c.close}</button>
        </div>
      ) : recovery === 'owner' ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-700">{shop.isDemo ? c.resetDisabled : c.ownerRecovery}</p>
          {!shop.isDemo && (
            <>
              <input type="password" autoComplete="current-password" placeholder={c.passwordVerify} value={accountPassword} onChange={(event) => { setError(null); setAccountPassword(event.target.value); }} className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
              <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={4} placeholder={c.newPin} value={newPin} onChange={(event) => { setError(null); setNewPin(event.target.value.replace(/\D/g, '')); }} className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-sm font-extrabold tracking-widest" />
            </>
          )}
          {error && <p role="alert" className="text-xs font-bold text-rose-600">{error}</p>}
          {statusMsg && <p role="status" className="text-xs font-bold text-emerald-700">{statusMsg}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => { setRecovery(null); setError(null); }} className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600">{c.close}</button>
            <button type="button" disabled={resetting || shop.isDemo} onClick={() => void handleReset()} className="min-h-[40px] flex-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white disabled:opacity-50">
              {resetting ? '…' : c.resetPin}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col items-center gap-2 py-1">
            <span className="flex items-center gap-1 text-xs text-slate-500"><Lock className="h-3.5 w-3.5" /> {t(lang, 'enterPin')}</span>
            <div className="flex gap-3">
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className={`h-4 w-4 rounded-full border-2 transition ${pin.length > index ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-slate-100'}`} />
              ))}
            </div>
            {error && <p role="alert" className="text-center text-xs font-bold text-rose-600">{error}</p>}
            {statusMsg && <p role="status" className="text-center text-xs font-bold text-emerald-700">{statusMsg}</p>}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {KEYS.map((key, index) => (
              <button
                key={index}
                type="button"
                disabled={!key || isLocked || verifying}
                onClick={() => void handleDigit(key)}
                className={`flex min-h-[52px] items-center justify-center rounded-2xl text-lg font-extrabold transition active:scale-95 ${!key ? 'invisible' : 'bg-slate-100 text-slate-900 hover:bg-slate-200 disabled:opacity-40'}`}
              >
                {key}
              </button>
            ))}
            <button type="button" disabled={isLocked || verifying || pin.length === 0} onClick={() => { setPin((value) => value.slice(0, -1)); setError(null); }} aria-label="Delete digit" className="flex min-h-[52px] items-center justify-center rounded-2xl bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40">
              <Delete className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-2 pt-1 text-center">
            <button
              type="button"
              onClick={() => { setRecovery(role === 'owner' ? 'owner' : 'staff'); setError(null); setStatusMsg(null); }}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
            >
              <KeyRound className="h-3.5 w-3.5" /> {lang === 'am' ? 'PIN ረስተዋል?' : lang === 'om' ? 'PIN Irraanfattee?' : lang === 'ti' ? 'PIN ረሲዕካ?' : 'Forgot PIN?'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
