'use client';

import React, { useState } from 'react';
import { Bot, ExternalLink, Loader2, ShieldCheck } from 'lucide-react';
import { Language } from '@/types/pos';
import { AuthRequestError, sendOtpCode } from '@/services/authClient';
import { AUTH_COPY } from './authCopy';

export interface OtpChallengeState {
  purpose: 'register' | 'device_verify';
  shopId?: string;
  identifier?: string;
  telegramLinked: boolean;
  otpSent: boolean;
  linkToken?: string;
  botUsername: string;
  passwordForLocal?: string;
  ownerPinForLocal?: string;
  helperPinForLocal?: string;
}

interface OtpVerifyPanelProps {
  lang: Language;
  challenge: OtpChallengeState;
  onUpdateChallenge: (next: OtpChallengeState) => void;
  onVerifyCode: (code: string) => Promise<void>;
  onBack: () => void;
}

const STEP_COPY: Record<Language, { step1: string; tapStart: string }> = {
  am: {
    step1: 'ከታች ያለውን ቁልፍ ተጭነው Telegram ውስጥ Start ይጫኑ — ባለ 6 አሃዝ OTP በTelegram ይላክልዎታል:',
    tapStart: 'Telegram ክፈት እና Start ይጫኑ',
  },
  om: {
    step1: 'Qabduu armaan gadii tuqii Telegram keessatti Start tuqi — koodiin OTP dijiitii 6 Telegramiin siif ergama:',
    tapStart: 'Telegram Bani & Start Tuqi',
  },
  ti: {
    step1: 'ነቲ ኣብ ታሕቲ ዘሎ መጠወቒ ጠዊቕካ ኣብ Telegram Start ጠውቕ — 6 ኣሃዝ OTP ብTelegram ክለኣኸልካ እዩ:',
    tapStart: 'Telegram ክፈት & Start ጠውቕ',
  },
  en: {
    step1: 'Tap below to open Telegram and press Start — your 6-digit OTP will arrive in Telegram:',
    tapStart: 'Open Telegram & Press Start',
  },
};

export function OtpVerifyPanel({
  lang,
  challenge,
  onUpdateChallenge,
  onVerifyCode,
  onBack,
}: OtpVerifyPanelProps) {
  const c = AUTH_COPY[lang];
  const s = STEP_COPY[lang];
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(
    challenge.otpSent ? c.otpSentMsg : null
  );

  const cleanBot = challenge.botUsername.replace(/^@/, '');
  const target = new URL(cleanBot, 'https://t.me');
  if (challenge.linkToken) target.searchParams.set('start', challenge.linkToken);
  const botUrl = target.toString();

  const handleResendOtp = async () => {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const res = await sendOtpCode({
        shopId: challenge.shopId,
        identifier: challenge.identifier,
        purpose: challenge.purpose,
      });
      onUpdateChallenge({
        ...challenge,
        shopId: res.shopId,
        telegramLinked: res.telegramLinked,
        otpSent: res.sent,
        linkToken: res.linkToken ?? challenge.linkToken,
        botUsername: cleanBot,
      });
      if (res.sent) setStatus(c.otpSentMsg);
    } catch (reason) {
      setError(reason instanceof AuthRequestError ? reason.message : c.required);
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(code)) {
      setError(c.otpInvalid);
      return;
    }
    setBusy(true);
    try {
      await onVerifyCode(code);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : c.otpInvalid);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleVerify(e)} className="space-y-3 rounded-3xl border border-sky-200 bg-white p-5 text-slate-900 shadow-md">
      <div className="flex items-center gap-2 text-sm font-extrabold text-sky-800">
        <ShieldCheck className="h-5 w-5 shrink-0 text-sky-600" />
        <span>{challenge.purpose === 'register' ? c.otpTitleReg : c.otpTitleDevice}</span>
      </div>

      {!challenge.telegramLinked ? (
        <div className="space-y-2 rounded-2xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950">
          <p className="font-semibold leading-relaxed">{s.step1}</p>
          <a
            href={botUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-3 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-sky-700"
          >
            <Bot className="h-4 w-4" />
            <span>{s.tapStart} (@{cleanBot})</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleResendOtp()}
          className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-extrabold text-sky-900 hover:bg-sky-100 disabled:opacity-60"
        >
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>{c.otpSendBtn}</span>
        </button>
      )}

      <label className="block space-y-1 text-xs font-bold text-slate-700">
        <span>{c.otpCodePh}</span>
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          placeholder="000000"
          value={code}
          onChange={(e) => { setError(null); setCode(e.target.value.replace(/\D/g, '')); }}
          className="w-full min-h-[46px] rounded-xl border border-slate-300 px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.35em]"
        />
      </label>

      {status && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">{status}</p>}
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}

      <div className="flex gap-2">
        <button type="button" onClick={onBack} className="min-h-[44px] rounded-2xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">{c.back}</button>
        <button type="submit" disabled={busy} className="flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm disabled:opacity-60">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{c.otpVerifyBtn}</span>
        </button>
      </div>
    </form>
  );
}
