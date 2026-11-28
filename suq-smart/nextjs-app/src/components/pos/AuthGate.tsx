'use client';

import React, { useState } from 'react';
import { Loader2, Sparkles, Store } from 'lucide-react';
import { Language } from '@/types/pos';
import { AuthRequestError } from '@/services/authClient';
import { AUTH_COPY } from './authCopy';
import { RegistrationDetails, ShopRegisterForm } from './ShopRegisterForm';

interface AuthGateProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  demoLoading?: boolean;
  onRegister: (details: RegistrationDetails) => Promise<void> | void;
  onSignIn: (identifier: string, password: string) => Promise<void> | void;
  onLaunchDemo: () => Promise<void> | void;
}

export function AuthGate({
  lang,
  onChangeLang,
  demoLoading = false,
  onRegister,
  onSignIn,
  onLaunchDemo,
}: AuthGateProps) {
  const c = AUTH_COPY[lang];
  const [mode, setMode] = useState<'sign-in' | 'register'>('sign-in');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showError = (reason: unknown) => {
    if (reason instanceof AuthRequestError && reason.code === 'INVALID_CREDENTIALS') {
      setError(c.invalidCredentials);
    } else if (reason instanceof AuthRequestError && reason.code === 'ACCOUNT_EXISTS') {
      setError(c.accountExists);
    } else if (reason instanceof Error) {
      setError(reason.message);
    } else {
      setError(c.required);
    }
  };

  const run = async (action: () => Promise<void> | void) => {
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
    if (!identifier.trim() || !password) {
      setError(c.required);
      return;
    }
    void run(() => onSignIn(identifier.trim(), password));
  };

  return (
    <main className="flex min-h-[100dvh] w-full items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-slate-100 p-4 text-slate-900">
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
          <select
            aria-label="Language"
            value={lang}
            onChange={(event) => onChangeLang(event.target.value as Language)}
            className="min-h-[40px] shrink-0 rounded-xl border border-emerald-200 bg-white px-2.5 py-2 text-xs font-bold text-emerald-900 shadow-sm"
          >
            <option value="am">አማርኛ</option>
            <option value="om">Afaan Oromoo</option>
            <option value="ti">ትግርኛ</option>
            <option value="en">English</option>
          </select>
        </header>

        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => { setMode('sign-in'); setError(null); }}
            className={`min-h-[42px] rounded-xl px-2 py-2 text-xs font-extrabold transition ${mode === 'sign-in' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            {c.signIn}
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(null); }}
            className={`min-h-[42px] rounded-xl px-2 py-2 text-xs font-extrabold transition ${mode === 'register' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            {c.register}
          </button>
        </div>

        {mode === 'sign-in' ? (
          <form onSubmit={handleSignIn} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-md">
            <label className="block space-y-1 text-xs font-bold text-slate-700">
              <span>{c.identifier}</span>
              <input
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(event) => { setError(null); setIdentifier(event.target.value); }}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs font-bold text-slate-700">
              <span>{c.password}</span>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => { setError(null); setPassword(event.target.value); }}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </label>
            {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}
            <button type="submit" disabled={busy} className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm active:scale-[0.99] disabled:opacity-60">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {c.signInButton}
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}
            <fieldset disabled={busy} className="disabled:opacity-70">
              <ShopRegisterForm
                lang={lang}
                onCompleteRegistration={(details) => run(() => onRegister(details))}
              />
            </fieldset>
          </div>
        )}

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5">
          <p className="mb-2 text-center text-[11px] font-medium text-amber-900">{c.demoNote}</p>
          <button
            type="button"
            disabled={busy || demoLoading}
            onClick={() => void run(onLaunchDemo)}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-extrabold text-amber-950 shadow-sm transition hover:bg-amber-400 active:scale-[0.99] disabled:opacity-60"
          >
            {demoLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {c.demoButton}
          </button>
        </div>
      </div>
    </main>
  );
}
