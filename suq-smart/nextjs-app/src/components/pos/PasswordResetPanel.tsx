'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { Language } from '@/types/pos';
import { resetOwnerPasswordViaOtp, sendOtpCode } from '@/services/authClient';
import { isValidEtPhone, sanitizeEtPhone } from '@/utils/phoneEt';
import { AUTH_COPY } from './authCopy';
import { SecretInput } from './SecretInput';

interface PasswordResetPanelProps {
  lang: Language;
  initialPhone: string;
  onSuccess: (phone: string, message: string) => void;
  onBack: () => void;
}

const COPY: Record<Language, { title: string; sendOtp: string; otpSent: string; resetBtn: string; resetDone: string; back: string }> = {
  am: {
    title: 'የባለቤት የይለፍ ቃል በTelegram OTP ዳግም ያስጀምሩ',
    sendOtp: 'ባለ 6 አሃዝ OTP በTelegram ላክ',
    otpSent: 'ባለ 6 አሃዝ OTP ወደ Telegram ቦትዎ ተልኳል — ከTelegram ኮፒ አድርገው ከታች ያስገቡ።',
    resetBtn: 'አዲስ የይለፍ ቃል አስቀምጥ',
    resetDone: 'የይለፍ ቃልዎ በተሳካ ሁኔታ ተቀይሯል! አሁን በአዲሱ የይለፍ ቃል ይግቡ።',
    back: 'ተመለስ',
  },
  om: {
    title: 'Jecha darbii Telegram OTP tiin haaromsi',
    sendOtp: 'Koodii OTP dijiitii 6 Telegramiin ergi',
    otpSent: 'Koodiin OTP gara bootii Telegram keessanii ergameera — asitti galchaa.',
    resetBtn: 'Jecha Darbii Haaraa Olkaaʼi',
    resetDone: 'Jechi darbii milkaaʼinaan jijjiirameera! Amma seeni.',
    back: 'Deebiʼi',
  },
  ti: {
    title: 'መሕለፊ ቃል ብTelegram OTP ዳግማይ ኣጀምር',
    sendOtp: '6 ኣሃዝ OTP ብTelegram ስደድ',
    otpSent: '6 ኣሃዝ OTP ናብ Telegram ቦትኹም ተላኢኹ — ኣብ ታሕቲ ኣእትዉ።',
    resetBtn: 'ሓድሽ መሕለፊ ቃል ዓቅብ',
    resetDone: 'መሕለፊ ቃል ብዓወት ተቐዪሩ! ሕጂ እቶ።',
    back: 'ተመለስ',
  },
  en: {
    title: 'Reset Owner Password via Telegram OTP',
    sendOtp: 'Send 6-Digit OTP to Telegram',
    otpSent: '6-digit OTP sent to your Telegram bot — copy it from Telegram and enter it below.',
    resetBtn: 'Save New Password',
    resetDone: 'Password reset successfully! Sign in with your new password.',
    back: 'Back',
  },
};

export function PasswordResetPanel({ lang, initialPhone, onSuccess, onBack }: PasswordResetPanelProps) {
  const c = AUTH_COPY[lang];
  const rc = COPY[lang];
  const lockedPhone = isValidEtPhone(sanitizeEtPhone(initialPhone.trim()));
  const [phone, setPhone] = useState(sanitizeEtPhone(initialPhone.trim()));
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!error && !status) return;
    const timer = window.setTimeout(() => { setError(null); setStatus(null); }, 6500);
    return () => window.clearTimeout(timer);
  }, [error, status]);

  const handleSendOtp = async () => {
    setError(null);
    setStatus(null);
    const clean = sanitizeEtPhone(phone.trim());
    if (!isValidEtPhone(clean)) { setError(c.invalidPhone); return; }
    setSendingOtp(true);
    try {
      const res = await sendOtpCode({ identifier: clean, purpose: 'pin_reset' });
      if (res.sent) setStatus(rc.otpSent);
      else setError(c.otpLinkStep);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : c.required);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);
    const clean = sanitizeEtPhone(phone.trim());
    if (!isValidEtPhone(clean)) { setError(c.invalidPhone); return; }
    if (!/^\d{6}$/.test(otp)) { setError(c.otpInvalid); return; }
    if (newPassword.length < 8 || !/[a-z]/.test(newPassword) || !/[A-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError(c.weakPassword);
      return;
    }
    if (newPassword !== confirmPassword) { setError(c.passwordMismatch); return; }

    setSaving(true);
    try {
      await resetOwnerPasswordViaOtp(clean, otp, newPassword);
      onSuccess(clean, rc.resetDone);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : c.required);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 rounded-3xl border border-sky-200 bg-white p-5 shadow-md">
      <div className="flex items-center gap-2 text-sm font-extrabold text-sky-900">
        <ShieldCheck className="h-5 w-5 shrink-0 text-sky-600" />
        <span>{rc.title}</span>
      </div>

      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.phone}</span>
        <input
          type="tel"
          maxLength={13}
          readOnly={lockedPhone}
          placeholder="09... or 07..."
          value={phone}
          onChange={(e) => { setError(null); setPhone(sanitizeEtPhone(e.target.value)); }}
          className={`w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold ${lockedPhone ? 'bg-slate-100 text-slate-600' : 'bg-white'}`}
        />
      </label>

      <button type="button" disabled={sendingOtp || saving} onClick={() => void handleSendOtp()} className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-extrabold text-sky-900 hover:bg-sky-100 disabled:opacity-60">
        {sendingOtp && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        <span>{rc.sendOtp}</span>
      </button>

      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.otpCodePh}</span>
        <input type="text" inputMode="numeric" maxLength={6} placeholder="000000" value={otp} onChange={(e) => { setError(null); setOtp(e.target.value.replace(/\D/g, '')); }} className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-center text-base font-extrabold tracking-[0.3em]" />
      </label>

      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.password}</span>
        <SecretInput autoComplete="new-password" value={newPassword} onChange={(e) => { setError(null); setNewPassword(e.target.value); }} className="w-full min-h-[44px] rounded-xl border border-slate-300 py-2 text-sm" />
      </label>

      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.confirmPassword}</span>
        <SecretInput autoComplete="new-password" value={confirmPassword} onChange={(e) => { setError(null); setConfirmPassword(e.target.value); }} className="w-full min-h-[44px] rounded-xl border border-slate-300 py-2 text-sm" />
      </label>

      {status && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">{status}</p>}
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}

      <div className="flex gap-2">
        <button type="button" onClick={onBack} className="min-h-[44px] rounded-2xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">{rc.back}</button>
        <button type="submit" disabled={saving || sendingOtp} className="flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm disabled:opacity-60">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{rc.resetBtn}</span>
        </button>
      </div>
    </form>
  );
}
