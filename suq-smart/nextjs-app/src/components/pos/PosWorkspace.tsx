// 'use client';

// import React, { useEffect, useRef, useSyncExternalStore } from 'react';
// import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
// import { Language } from '@/types/pos';
// import { t } from '@/i18n/translations';
// import { formatDisplayName } from '@/utils/ethiopicScript';
// import { ActiveTab, BottomNav } from './BottomNav';

// interface PosWorkspaceProps {
//   lang: Language;
//   onChangeLang: (lang: Language) => void;
//   shopName: string;
//   unsynced: number;
//   toast: string | null;
//   tab: ActiveTab;
//   basketCount: number;
//   onSelectTab: (tab: ActiveTab) => void;
//   children: React.ReactNode;
// }

// const subNet = (cb: () => void) => {
//   window.addEventListener('online', cb);
//   window.addEventListener('offline', cb);
//   return () => { window.removeEventListener('online', cb); window.removeEventListener('offline', cb); };
// };

// const ONLINE_LABEL: Record<Language, string> = { am: 'ኢንተርኔት አለ', om: 'Intarneetiin Jira', ti: 'ኢንተርነት ኣሎ', en: 'Online' };

// export function PosWorkspace({ lang, onChangeLang, shopName, unsynced, toast, tab, basketCount, onSelectTab, children }: PosWorkspaceProps) {
//   const isOnline = useSyncExternalStore(subNet, () => navigator.onLine, () => true);
//   const scrollRef = useRef<HTMLDivElement>(null);

//   useEffect(() => {
//     if (scrollRef.current) scrollRef.current.scrollTop = 0;
//     document.documentElement.scrollTop = 0;
//     document.body.scrollTop = 0;
//   }, [tab]);

//   return (
//     <div className="flex h-[100dvh] md:min-h-screen md:h-auto w-full flex-col overflow-hidden md:overflow-visible bg-slate-100 touch-manipulation">
//       <div className="mx-auto flex w-full max-w-md md:max-w-7xl min-w-0 flex-1 flex-col overflow-hidden md:overflow-visible p-2.5 md:px-6 md:py-4 gap-3">
//         <header className="shrink-0 rounded-2xl bg-emerald-700 px-3.5 py-2.5 md:px-5 md:py-3.5 text-white shadow-sm flex flex-wrap items-center justify-between gap-2">
//           <div className="min-w-0 flex-1 space-y-0.5">
//             <h1 className="text-sm md:text-base font-extrabold truncate">{formatDisplayName(shopName, lang)}</h1>
//             <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-emerald-100">
//               {isOnline ? (
//                 <span className="inline-flex items-center gap-1 text-emerald-200"><Wifi className="h-3 w-3 shrink-0" /> {ONLINE_LABEL[lang]}</span>
//               ) : (
//                 <span className="inline-flex items-center gap-1 text-amber-200"><WifiOff className="h-3 w-3 shrink-0" /> {t(lang, 'offlineReady')}</span>
//               )}
//               <span>·</span>
//               <span className="inline-flex items-center gap-1"><RefreshCw className="h-3 w-3 shrink-0" /> {unsynced} {t(lang, 'unsynced')}</span>
//             </div>
//           </div>
//           <select aria-label="Language" value={lang} onChange={(e) => onChangeLang(e.target.value as Language)} className="shrink-0 rounded-xl bg-emerald-800 px-2.5 py-1.5 text-xs font-bold text-white border border-emerald-600">
//             <option value="am">አማርኛ</option>
//             <option value="om">Afaan Oromoo</option>
//             <option value="ti">ትግርኛ</option>
//             <option value="en">English</option>
//           </select>
//         </header>
//         {toast && <div className="shrink-0 rounded-xl bg-slate-900 px-3 py-1.5 text-center text-xs font-bold text-white">{toast}</div>}
//         <div ref={scrollRef} className="min-h-0 min-w-0 flex-1 overflow-y-auto md:overflow-visible md:grid md:grid-cols-[230px_minmax(0,1fr)] md:items-start md:gap-5">
//           <div className="hidden md:block md:sticky md:top-4">
//             <BottomNav lang={lang} activeTab={tab} basketCount={basketCount} onSelectTab={onSelectTab} />
//           </div>
//           <div key={tab} className="w-full min-w-0">{children}</div>
//         </div>
//       </div>
//       <div className="shrink-0 md:hidden">
//         <BottomNav lang={lang} activeTab={tab} basketCount={basketCount} onSelectTab={onSelectTab} />
//       </div>
//     </div>
//   );
// }


'use client';

import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { Language } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { ActiveTab, BottomNav } from './BottomNav';

interface Props {
  lang: Language; onChangeLang: (lang: Language) => void; shopName: string; unsynced: number;
  toast: string | null; tab: ActiveTab; basketCount: number; onSelectTab: (tab: ActiveTab) => void; children: React.ReactNode;
}

const subNet = (cb: () => void) => {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => { window.removeEventListener('online', cb); window.removeEventListener('offline', cb); };
};

const ONLINE_LABEL: Record<Language, string> = { am: 'ኢንተርኔት አለ', om: 'Intarneetiin Jira', ti: 'ኢንተርነት ኣሎ', en: 'Online' };

export function PosWorkspace({ lang, onChangeLang, shopName, unsynced, toast, tab, basketCount, onSelectTab, children }: Props) {
  const isOnline = useSyncExternalStore(subNet, () => navigator.onLine, () => true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [tab]);

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-slate-100 touch-manipulation">
      <div className="mx-auto flex w-full max-w-md md:max-w-7xl min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-2.5 md:px-6 md:py-3.5 gap-3">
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
              <span className="inline-flex items-center gap-1"><RefreshCw className="h-3 w-3 shrink-0" /> {unsynced} {t(lang, 'unsynced')}</span>
            </div>
          </div>
          <select aria-label="Language" value={lang} onChange={(e) => onChangeLang(e.target.value as Language)} className="shrink-0 rounded-xl bg-emerald-800 px-2.5 py-1.5 text-xs font-bold text-white border border-emerald-600">
            <option value="am">አማርኛ</option><option value="om">Afaan Oromoo</option><option value="ti">ትግርኛ</option><option value="en">English</option>
          </select>
        </header>
        {toast && <div className="shrink-0 rounded-xl bg-slate-900 px-3 py-1.5 text-center text-xs font-bold text-white">{toast}</div>}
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
