'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Download, Share2, PlusSquare, X } from 'lucide-react';
import { Language } from '@/types/pos';
import { t } from '@/i18n/translations';
import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface InstallAppPromptProps {
  lang: Language;
}

const subscribeStandalone = (callback: () => void) => {
  if (typeof window === 'undefined') return () => {};
  const mql = window.matchMedia('(display-mode: standalone)');
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
};

const getStandaloneSnapshot = () => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((navigator as unknown as { standalone?: boolean }).standalone)
  );
};

export function InstallAppPrompt({ lang }: InstallAppPromptProps) {
  const isStandalone = useSyncExternalStore(subscribeStandalone, getStandaloneSnapshot, () => false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);
  const [isIos] = useState(() => {
    if (typeof window === 'undefined') return false;
    const ua = navigator.userAgent.toLowerCase();
    return /iphone|ipad|ipod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;
  });

  useEffect(() => {
    if (isStandalone) return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    void idbGetMeta<number>('pwa_dismissed_at').then((savedTime) => {
      const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
      if (!savedTime || Date.now() - savedTime > threeDaysMs) {
        setDismissed(false);
      }
    });

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, [isStandalone]);

  const handleDismiss = () => {
    setDismissed(true);
    void idbSetMeta('pwa_dismissed_at', Date.now());
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
      setDismissed(true);
    }
  };

  if (isStandalone || dismissed) return null;
  if (!deferredPrompt && !isIos) return null;

  return (
    <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950 p-3 text-white shadow-lg space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Download className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-extrabold text-emerald-300">{t(lang, 'installApp')}</h3>
            <p className="text-[10px] text-slate-300">{t(lang, 'installAppDesc')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t(lang, 'close')}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {deferredPrompt && (
        <button
          type="button"
          onClick={() => void handleInstallClick()}
          className="flex w-full min-h-[36px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white shadow hover:bg-emerald-500 active:scale-98"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{t(lang, 'installBtn')}</span>
        </button>
      )}

      {isIos && !deferredPrompt && (
        <div className="space-y-1 rounded-xl bg-white/5 p-2 text-[11px] text-slate-200 border border-white/10">
          <div className="flex items-center gap-1.5 font-medium">
            <Share2 className="h-3.5 w-3.5 text-sky-400 shrink-0" />
            <span>1. {t(lang, 'iosInstallGuideStep1')}</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium">
            <PlusSquare className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>2. {t(lang, 'iosInstallGuideStep2')}</span>
          </div>
        </div>
      )}
    </div>
  );
}
