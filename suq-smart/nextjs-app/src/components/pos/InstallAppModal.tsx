'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Download, Share2, PlusSquare } from 'lucide-react';
import { Language } from '@/types/pos';
import { t } from '@/i18n/translations';
import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface InstallAppModalProps {
  lang: Language;
}

const MODAL_COPY: Record<Language, { installBtn: string; notNowBtn: string }> = {
  am: { installBtn: 'ወደ ስልክ ጫን', notNowBtn: 'ይቅር' },
  om: { installBtn: 'Bilbila Irratti Feʼi', notNowBtn: 'Booda' },
  ti: { installBtn: 'ናብ ስልኪ ጽዓን', notNowBtn: 'ይቕረ' },
  en: { installBtn: 'Install App', notNowBtn: 'Not Now' },
};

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

export function InstallAppModal({ lang }: InstallAppModalProps) {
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

  const copy = MODAL_COPY[lang] ?? MODAL_COPY.am;

  return (
    <div
      role="dialog"
      aria-label={t(lang, 'installApp')}
      className="fixed bottom-20 inset-x-3 md:bottom-6 md:left-auto md:right-6 md:w-96 z-50 rounded-2xl border border-emerald-500/40 bg-slate-900/95 p-4 text-white shadow-2xl backdrop-blur space-y-3"
    >
      <div className="flex items-start gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
          <Download className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-xs font-extrabold text-emerald-300">{t(lang, 'installApp')}</h3>
          <p className="text-[11px] text-slate-300 leading-snug mt-0.5">{t(lang, 'installAppDesc')}</p>
        </div>
      </div>

      {isIos && !deferredPrompt && (
        <div className="space-y-1.5 rounded-xl bg-white/5 p-2.5 text-[11px] text-slate-200 border border-white/10">
          <div className="flex items-center gap-2 font-medium">
            <Share2 className="h-3.5 w-3.5 text-sky-400 shrink-0" />
            <span>1. {t(lang, 'iosInstallGuideStep1')}</span>
          </div>
          <div className="flex items-center gap-2 font-medium">
            <PlusSquare className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>2. {t(lang, 'iosInstallGuideStep2')}</span>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleDismiss}
          className="min-h-[38px] rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-white/20 active:scale-95"
        >
          {copy.notNowBtn}
        </button>
        {deferredPrompt && (
          <button
            type="button"
            onClick={() => void handleInstallClick()}
            className="flex flex-1 min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white shadow hover:bg-emerald-500 active:scale-95"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{copy.installBtn}</span>
          </button>
        )}
      </div>
    </div>
  );
}
