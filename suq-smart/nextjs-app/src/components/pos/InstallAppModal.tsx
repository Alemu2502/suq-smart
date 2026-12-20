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

const MODAL_COPY: Record<Language, { notNowBtn: string; storageError: string; installError: string; browserStep1: string; browserStep2: string }> = {
  am: { notNowBtn: 'Not Now / ይቅር', storageError: 'ምርጫዎን ማስቀመጥ አልተቻለም።', installError: 'አፕሊኬሽኑን መጫን አልተቻለም። ከታች ያለውን መመሪያ ይከተሉ።', browserStep1: 'የአሳሹን ሜኑ ይክፈቱ።', browserStep2: 'Install app ወይም Add to Home Screen ይምረጡ።' },
  om: { notNowBtn: 'Booda', storageError: 'Filannoo keessan olkaaʼuun hin dandaʼamne.', installError: 'Appii feʼuun hin dandaʼamne. Qajeelfama armaan gadii hordofaa.', browserStep1: 'Menuu browser banuu.', browserStep2: 'Install app ykn Add to Home Screen filadhu.' },
  ti: { notNowBtn: 'ይቕረ', storageError: 'ምርጫኹም ክዕቀብ ኣይከኣለን።', installError: 'ኣፕ ምጽዓን ኣይተኻእለን። እቲ ኣብ ታሕቲ ዘሎ መምርሒ ተኸተሉ።', browserStep1: 'ናይ browser ሜኑ ክፈቱ።', browserStep2: 'Install app ወይ Add to Home Screen ምረጹ።' },
  en: { notNowBtn: 'Not Now / ይቅር', storageError: 'Could not save your preference.', installError: 'The app could not be installed. Follow the guide below.', browserStep1: 'Open your browser menu.', browserStep2: 'Choose Install app or Add to Home Screen.' },
};

const subscribeStandalone = (callback: () => void) => {
  if (typeof window === 'undefined') return () => {};
  const mql = window.matchMedia('(display-mode: standalone)');
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
};

const getStandaloneSnapshot = () => {
  if (typeof window === 'undefined') return false;
  const legacyNavigator = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean(legacyNavigator.standalone)
  );
};

const subscribeIos = () => () => {};
const getIosSnapshot = () => {
  if (typeof navigator === 'undefined') return false;
  const legacyWindow = window as Window & { MSStream?: unknown };
  return /iphone|ipad|ipod/i.test(navigator.userAgent) && !legacyWindow.MSStream;
};

export function InstallAppModal({ lang }: InstallAppModalProps) {
  const isStandalone = useSyncExternalStore(subscribeStandalone, getStandaloneSnapshot, () => false);
  const isIos = useSyncExternalStore(subscribeIos, getIosSnapshot, () => false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [installError, setInstallError] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const copy = MODAL_COPY[lang];

   useEffect(() => {
    if ('serviceWorker' in navigator) {
      const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      if (isLocalhost) {
        navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => void r.unregister()));
      } else {
        navigator.serviceWorker.register('/sw.js').catch(() => undefined);
      }
    }

    if (isStandalone) return;


    void idbGetMeta<boolean>('pwa_dismissed').then((wasDismissed) => {
      if (!wasDismissed) setDismissed(false);
    }).catch(() => {
      setDismissed(false);
      setStorageError(MODAL_COPY[lang].storageError);
    });

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, [isStandalone, lang]);

  const handleDismiss = async () => {
    setStorageError(null);
    try {
      await idbSetMeta('pwa_dismissed', true);
      setDismissed(true);
    } catch {
      setStorageError(copy.storageError);
    }
  };

  const handleInstallClick = async () => {
    setInstallError(null);
    if (!deferredPrompt) {
      setGuideOpen(true);
      return;
    }

    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome !== 'accepted') {
        setDeferredPrompt(null);
        setGuideOpen(true);
        return;
      }
      try {
        await idbSetMeta('pwa_dismissed', true);
        setDeferredPrompt(null);
        setDismissed(true);
      } catch {
        setStorageError(copy.storageError);
      }
    } catch {
      setDeferredPrompt(null);
      setGuideOpen(true);
      setInstallError(copy.installError);
    }
  };

  if (isStandalone || dismissed) return null;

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

      {isIos && guideOpen && (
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
      {!isIos && !deferredPrompt && guideOpen && (
        <div className="space-y-1.5 rounded-xl bg-white/5 p-2.5 text-[11px] text-slate-200 border border-white/10">
          <div className="flex items-center gap-2 font-medium"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-700 text-[10px] font-extrabold">1</span><span>{copy.browserStep1}</span></div>
          <div className="flex items-center gap-2 font-medium"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-[10px] font-extrabold">2</span><span>{copy.browserStep2}</span></div>
        </div>
      )}
      {storageError && <p role="alert" className="rounded-lg bg-rose-950 px-3 py-2 text-xs font-bold text-rose-200">{storageError}</p>}
      {installError && <p role="alert" className="rounded-lg bg-rose-950 px-3 py-2 text-xs font-bold text-rose-200">{installError}</p>}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void handleDismiss()}
          className="min-h-[38px] rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-white/20 active:scale-95"
        >
          {copy.notNowBtn}
        </button>
        <button
          type="button"
          onClick={() => void handleInstallClick()}
          className="flex flex-1 min-h-[50px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-extrabold text-white shadow hover:bg-emerald-500 active:scale-95"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Install App / ወደ ስልክ ጫን</span>
        </button>
      </div>
    </div>
  );
}
