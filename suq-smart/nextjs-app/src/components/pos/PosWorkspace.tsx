'use client';

import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { Wifi, WifiOff, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { Language, ToastMessage } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { ActiveTab, BottomNav } from './BottomNav';
import { InstallAppModal } from './InstallAppModal';

interface Props {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  shopName: string;
  isDemo?: boolean;
  unsynced: number;
  isSyncing?: boolean;
  onSyncNow?: () => void;
  toast: ToastMessage | null;
  tab: ActiveTab;
  basketCount: number;
  onSelectTab: (tab: ActiveTab) => void;
  children: React.ReactNode;
}

const subNet = (cb: () => void) => {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => { window.removeEventListener('online', cb); window.removeEventListener('offline', cb); };
};

const ONLINE_LABEL: Record<Language, string> = { am: 'ኢንተርኔት አለ', om: 'Intarneetiin Jira', ti: 'ኢንተርነት ኣሎ', en: 'Online' };
const DEMO_LOCAL_LABEL: Record<Language, string> = {
  am: 'የሙከራ ሁነታ (በመሣሪያዎ ብቻ)',
  om: 'Haala Yaalii (Biraawuzerii Qofa)',
  ti: 'ናይ ፈተነ ሁነታ (ኣብዚ መሳርሒ ጥራይ)',
  en: 'Local Demo (Browser Only)',
};

export function PosWorkspace({
  lang, onChangeLang, shopName, isDemo = false, unsynced, isSyncing = false, onSyncNow,
  toast, tab, basketCount, onSelectTab, children,
}: Props) {
  const isOnline = useSyncExternalStore(subNet, () => navigator.onLine, () => true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasApiUrl = Boolean(process.env.NEXT_PUBLIC_API_URL) || process.env.NODE_ENV !== 'production';

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [tab]);

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-slate-100 touch-manipulation">
      <div className="mx-auto flex w-full max-w-md md:max-w-7xl min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-2.5 md:px-6 md:py-3.5 gap-2.5">
        <header className="shrink-0 rounded-2xl bg-emerald-700 px-3.5 py-2.5 md:px-5 md:py-3 text-white shadow-sm flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <h1 className="text-sm md:text-base font-extrabold truncate">{formatDisplayName(shopName, lang)}</h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-emerald-100">
              {isOnline ? (
                <span className="inline-flex items-center gap-1 text-emerald-200"><Wifi className="h-3 w-3 shrink-0" /> {ONLINE_LABEL[lang]}</span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-200"><WifiOff className="h-3 w-3 shrink-0" /> {t(lang, 'offlineReady')}</span>
              )}
              <span>·</span>
              {isDemo ? (
                <span className="text-emerald-100">{DEMO_LOCAL_LABEL[lang]}</span>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1">
                    <RefreshCw className={`h-3 w-3 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
                    {unsynced} {t(lang, 'unsynced')}
                  </span>
                  {hasApiUrl && unsynced > 0 && isOnline && onSyncNow && (
                    <button
                      type="button"
                      disabled={isSyncing}
                      onClick={onSyncNow}
                      className="rounded-md bg-emerald-900/70 px-1.5 py-0.5 text-[10px] font-extrabold text-white hover:bg-emerald-900 disabled:opacity-50"
                    >
                      {t(lang, 'syncNow')}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
          <select aria-label="Language" value={lang} onChange={(e) => onChangeLang(e.target.value as Language)} className="shrink-0 min-h-[36px] rounded-xl bg-emerald-800 px-2.5 py-1.5 text-xs font-bold text-white border border-emerald-600">
            <option value="am">አማርኛ</option><option value="om">Afaan Oromoo</option><option value="ti">ትግርኛ</option><option value="en">English</option>
          </select>
        </header>

        <InstallAppModal lang={lang} />

        {toast && (
          <div role="status" className={`shrink-0 flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-center text-xs font-bold text-white shadow-sm ${toast.type === 'error' ? 'bg-rose-600' : toast.type === 'success' ? 'bg-emerald-800' : 'bg-slate-900'}`}>
            {toast.type === 'error' ? <AlertCircle className="h-3.5 w-3.5 shrink-0" /> : <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
            <span className="truncate">{toast.message}</span>
          </div>
        )}

        <div className="min-h-0 min-w-0 flex-1 overflow-hidden md:grid md:grid-cols-[224px_minmax(0,1fr)] md:gap-5">
          <div className="hidden md:block">
            <BottomNav lang={lang} activeTab={tab} basketCount={basketCount} onSelectTab={onSelectTab} />
          </div>
          <div ref={scrollRef} key={tab} className="h-full w-full min-w-0 overflow-y-auto pr-0.5">{children}</div>
        </div>
      </div>
      <div className="shrink-0 md:hidden">
        <BottomNav lang={lang} activeTab={tab} basketCount={basketCount} onSelectTab={onSelectTab} />
      </div>
    </div>
  );
}
