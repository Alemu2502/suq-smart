'use client';

import React, { useState } from 'react';
import { Language, ShopProfile } from '@/types/pos';
import { idbSetMeta } from '@/db/idbStorage';
import { resetOwnerPin, sendOtpCode } from '@/services/authClient';
import { clearPinLockState, createPinRecord, getPinRecordKey } from '@/utils/pinCrypto';
import { AUTH_COPY } from './authCopy';
import { SecretInput } from './SecretInput';

const OTP_DETAIL: Record<Language, string> = {
  am: 'ባለ 6 አሃዝ OTP ወደ Telegram ቦትዎ ተልኳል — ከTelegram ኮፒ አድርገው ከታች ያስገቡ።',
  om: 'Koodiin OTP dijiitii 6 gara bootii Telegram keessanii ergameera — garagalchaatii asitti galchaa.',
  ti: '6 ኣሃዝ OTP ናብ Telegram ቦትኹም ተላኢኹ — ካብ Telegram ቀዲሕኩም ኣብ ታሕቲ ኣእትዉ።',
  en: '6-digit OTP sent to your Telegram bot — copy it from Telegram and enter it below.',
};

interface Props {
  lang: Language;
  shop: ShopProfile;
  lockKey: string;
  onRecovered: () => void;
  onClose: () => void;
}

export function OwnerPinRecoveryPanel({ lang, shop, lockKey, onRecovered, onClose }: Props) {
  const c = AUTH_COPY[lang];
  const [verifyMethod, setVerifyMethod] = useState<'password' | 'otp'>('password');
  const [accountPassword, setAccountPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPin, setNewPin] = useState('');
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleSendResetOtp = async () => {
    setError(null);
    setStatusMsg(null);
    setResetting(true);
    try {
      const res = await sendOtpCode({ shopId: shop.id, purpose: 'pin_reset' });
      if (res.sent) setStatusMsg(OTP_DETAIL[lang]);
      else setError(c.otpLinkStep);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : c.required);
    } finally {
      setResetting(false);
    }
  };

  const handleReset = async () => {
    setError(null);
    setStatusMsg(null);
    if (!/^\d{4}$/.test(newPin)) { setError(c.required); return; }

    if (shop.isDemo) {
      setResetting(true);
      try {
        await Promise.all([idbSetMeta(getPinRecordKey(shop.id, 'owner'), await createPinRecord(newPin)), clearPinLockState(lockKey)]);
        setStatusMsg(c.pinUpdated);
        await new Promise((r) => setTimeout(r, 1500));
        onRecovered();
      } finally {
        setResetting(false);
      }
      return;
    }

    if (verifyMethod === 'password' && !accountPassword) { setError(c.required); return; }
    if (verifyMethod === 'otp' && !/^\d{6}$/.test(otpCode)) { setError(c.otpInvalid); return; }

    setResetting(true);
    try {
      await resetOwnerPin(shop.id, newPin, verifyMethod === 'otp' ? { otpCode } : { currentPassword: accountPassword });
      await Promise.all([idbSetMeta(getPinRecordKey(shop.id, 'owner'), await createPinRecord(newPin)), clearPinLockState(lockKey)]);
      setStatusMsg(c.pinUpdated);
      await new Promise((r) => setTimeout(r, 1500));
      onRecovered();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : c.invalidCredentials);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-semibold text-slate-700">{c.ownerRecovery}</p>
      {!shop.isDemo && (
        <>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-white p-1 border border-slate-200">
            <button type="button" onClick={() => { setVerifyMethod('password'); setError(null); setStatusMsg(null); }} className={`min-h-[34px] rounded-lg text-[11px] font-extrabold ${verifyMethod === 'password' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>{c.passwordVerifyMode}</button>
            <button type="button" onClick={() => { setVerifyMethod('otp'); setError(null); setStatusMsg(null); }} className={`min-h-[34px] rounded-lg text-[11px] font-extrabold ${verifyMethod === 'otp' ? 'bg-sky-600 text-white' : 'text-slate-600'}`}>{c.otpVerifyMode}</button>
          </div>
          {verifyMethod === 'password' ? (
            <SecretInput autoComplete="current-password" placeholder={c.passwordVerify} value={accountPassword} onChange={(e) => { setError(null); setAccountPassword(e.target.value); }} className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white py-2 text-xs" />
          ) : (
            <div className="space-y-2">
              <button type="button" disabled={resetting} onClick={() => void handleSendResetOtp()} className="min-h-[38px] w-full rounded-xl border border-sky-300 bg-sky-50 px-3 py-1.5 text-[11px] font-extrabold text-sky-900">{c.otpSendBtn}</button>
              <input type="text" inputMode="numeric" maxLength={6} placeholder={c.otpCodePh} value={otpCode} onChange={(e) => { setError(null); setOtpCode(e.target.value.replace(/\D/g, '')); }} className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-sm font-extrabold tracking-widest" />
            </div>
          )}
        </>
      )}
      <SecretInput inputMode="numeric" autoComplete="new-password" maxLength={4} placeholder={c.newPin} value={newPin} onChange={(e) => { setError(null); setNewPin(e.target.value.replace(/\D/g, '')); }} className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white py-2 text-center text-sm font-extrabold tracking-widest" />
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}
      {statusMsg && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-800">{statusMsg}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onClose} className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600">{c.close}</button>
        <button type="button" disabled={resetting} onClick={() => void handleReset()} className="min-h-[40px] flex-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white disabled:opacity-50">{resetting ? '…' : c.resetPin}</button>
      </div>
    </div>
  );
}
