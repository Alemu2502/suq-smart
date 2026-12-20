'use client';

import React, { useEffect, useState } from 'react';
import { KeyRound, Loader2, ShieldCheck, Sparkles, Store, UserCheck } from 'lucide-react';
import { Language } from '@/types/pos';
import { AuthRequestError } from '@/services/authClient';
import { sanitizeEtPhone } from '@/utils/phoneEt';
import { AUTH_COPY } from './authCopy';
import { OtpChallengeState, OtpVerifyPanel } from './OtpVerifyPanel';
import { PasswordResetPanel } from './PasswordResetPanel';
import { SecretInput } from './SecretInput';
import { RegistrationDetails, ShopRegisterForm } from './ShopRegisterForm';

interface AuthGateProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  demoLoading?: boolean;
  otpChallenge: OtpChallengeState | null;
  onUpdateOtpChallenge: (next: OtpChallengeState | null) => void;
  onVerifyOtp: (code: string) => Promise<void>;
  onRegister: (details: RegistrationDetails) => Promise<void>;
  onSignIn: (identifier: string, password: string) => Promise<void>;
  onSignInHelper: (identifier: string, pin: string) => Promise<void>;
  onLaunchDemo: () => Promise<void>;
}

const FORGOT_LABEL: Record<Language, string> = {
  am: 'የይለፍ ቃል ረስተዋል?',
  om: 'Jecha darbii irraanfattee?',
  ti: 'መሕለፊ ቃል ረሲዕካ?',
  en: 'Forgot Password?',
};

export function AuthGate({
  lang,
  onChangeLang,
  demoLoading = false,
  otpChallenge,
  onUpdateOtpChallenge,
  onVerifyOtp,
  onRegister,
  onSignIn,
  onSignInHelper,
  onLaunchDemo,
}: AuthGateProps) {
  const c = AUTH_COPY[lang];
  const [mode, setMode] = useState<'sign-in' | 'register'>('sign-in');
  const [signInRole, setSignInRole] = useState<'owner' | 'helper'>('owner');
  const [forgotPw, setForgotPw] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [helperPin, setHelperPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!statusMsg && !error) return;
    const timer = window.setTimeout(() => { setStatusMsg(null); setError(null); }, 6500);
    return () => window.clearTimeout(timer);
  }, [error, statusMsg]);

  const showError = (reason: unknown) => {
    if (reason instanceof AuthRequestError && reason.code === 'INVALID_CREDENTIALS') setError(c.invalidCredentials);
    else if (reason instanceof AuthRequestError && reason.code === 'ACCOUNT_EXISTS') setError(c.accountExists);
    else if (reason instanceof AuthRequestError && reason.code === 'ACCOUNT_NOT_VERIFIED') setError(c.accountNotVerified);
    else if (reason instanceof Error) setError(reason.message);
    else setError(c.required);
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (reason) {
      showError(reason);
    } finally {
      setBusy(false);
    }
  };

  const handleSignIn = (event: React.FormEvent) => {
    event.preventDefault();
    if (!identifier.trim()) { setError(c.required); return; }
    if (signInRole === 'owner') {
      if (!password) { setError(c.required); return; }
      void run(() => onSignIn(identifier.trim(), password));
    } else {
      if (!/^\d{4}$/.test(helperPin)) { setError(c.required); return; }
      void run(() => onSignInHelper(identifier.trim(), helperPin));
    }
  };

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-linear-to-br from-emerald-50 via-white to-slate-100 p-4 text-slate-900">
      <div className="mx-auto w-full max-w-md space-y-4">
        <header className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
              <Store className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-extrabold text-emerald-950">Suq Smart</p>
              <p className="text-xs font-medium text-slate-500">{c.welcome}</p>
            </div>
          </div>
          <select aria-label="Language" value={lang} onChange={(e) => onChangeLang(e.target.value as Language)} className="min-h-10 shrink-0 rounded-xl border border-emerald-200 bg-white px-2.5 py-2 text-xs font-bold text-emerald-900 shadow-sm">
            <option value="am">አማርኛ</option>
            <option value="om">Afaan Oromoo</option>
            <option value="ti">ትግርኛ</option>
            <option value="en">English</option>
          </select>
        </header>

        {otpChallenge ? (
          <OtpVerifyPanel lang={lang} challenge={otpChallenge} onUpdateChallenge={onUpdateOtpChallenge} onVerifyCode={onVerifyOtp} onBack={() => onUpdateOtpChallenge(null)} />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
              <button type="button" onClick={() => { setMode('sign-in'); setForgotPw(false); setError(null); setStatusMsg(null); }} className={`min-h-10.5 rounded-xl px-2 py-2 text-xs font-extrabold transition ${mode === 'sign-in' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}>{c.signIn}</button>
              <button type="button" onClick={() => { setMode('register'); setForgotPw(false); setError(null); setStatusMsg(null); }} className={`min-h-10.5 rounded-xl px-2 py-2 text-xs font-extrabold transition ${mode === 'register' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}>{c.register}</button>
            </div>

            {mode === 'sign-in' && forgotPw ? (
              <PasswordResetPanel
                lang={lang}
                initialPhone={identifier}
                onSuccess={(cleanPhone, msg) => { setIdentifier(cleanPhone); setPassword(''); setForgotPw(false); setStatusMsg(msg); }}
                onBack={() => setForgotPw(false)}
              />
            ) : mode === 'sign-in' ? (
              <form onSubmit={handleSignIn} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-md">
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                  <button type="button" onClick={() => { setSignInRole('owner'); setError(null); }} className={`flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold ${signInRole === 'owner' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600'}`}>
                    <ShieldCheck className="h-3.5 w-3.5" /> {c.signInOwner}
                  </button>
                  <button type="button" onClick={() => { setSignInRole('helper'); setError(null); }} className={`flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold ${signInRole === 'helper' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600'}`}>
                    <UserCheck className="h-3.5 w-3.5" /> {c.signInHelper}
                  </button>
                </div>

                <label className="block space-y-1 text-xs font-bold text-slate-700">
                  <span>{c.phone}</span>
                  <input type="tel" maxLength={13} autoComplete="tel" placeholder="09... or 07..." value={identifier} onChange={(e) => { setError(null); setIdentifier(sanitizeEtPhone(e.target.value)); }} className="w-full min-h-11 rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold" />
                </label>

                {signInRole === 'owner' ? (
                  <label className="block space-y-1 text-xs font-bold text-slate-700">
                    <span>{c.password}</span>
                    <SecretInput autoComplete="current-password" value={password} onChange={(e) => { setError(null); setPassword(e.target.value); }} className="w-full min-h-11 rounded-xl border border-slate-300 py-2.5 text-sm" />
                  </label>
                ) : (
                  <label className="block space-y-1 text-xs font-bold text-slate-700">
                    <span>{c.helperPin}</span>
                    <SecretInput leftIcon={<KeyRound className="h-4 w-4 text-sky-600" />} inputMode="numeric" autoComplete="one-time-code" maxLength={4} value={helperPin} onChange={(e) => { setError(null); setHelperPin(e.target.value.replace(/\D/g, '')); }} className="w-full min-h-11 rounded-xl border border-slate-300 py-2.5 text-sm font-extrabold tracking-widest" />
                  </label>
                )}

                {statusMsg && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">{statusMsg}</p>}
                {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}
                <button type="submit" disabled={busy} className={`flex min-h-11.5 w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold text-white shadow-sm active:scale-[0.99] disabled:opacity-60 ${signInRole === 'helper' ? 'bg-sky-600' : 'bg-emerald-600'}`}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {signInRole === 'owner' ? c.signInButton : c.helperSignInButton}
                </button>
                {signInRole === 'owner' && (
                  <div className="text-center">
                    <button type="button" onClick={() => { setForgotPw(true); setError(null); setStatusMsg(null); }} className="inline-flex min-h-8 items-center gap-1 text-xs font-bold text-emerald-700 hover:underline">
                      <KeyRound className="h-3.5 w-3.5" /> {FORGOT_LABEL[lang]}
                    </button>
                  </div>
                )}
              </form>
            ) : (
              <div className="space-y-3">
                {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}
                <fieldset disabled={busy} className="disabled:opacity-70">
                  <ShopRegisterForm lang={lang} onCompleteRegistration={(details) => run(() => onRegister(details))} />
                </fieldset>
              </div>
            )}
          </>
        )}

        <button type="button" disabled={busy || demoLoading} onClick={() => void run(onLaunchDemo)} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 px-4 py-3 text-sm font-extrabold text-amber-950 shadow-sm transition hover:bg-amber-400 active:scale-[0.99] disabled:opacity-60">
          {demoLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {c.demoButton}
        </button>
      </div>
    </main>
  );
}
