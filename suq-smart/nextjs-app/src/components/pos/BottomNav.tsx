'use client';

import React from 'react';
import { ShoppingBag, BookOpenCheck, Package, BarChart3, UserCog } from 'lucide-react';
import { Language } from '@/types/pos';
import { t } from '@/i18n/translations';

export type ActiveTab = 'sell' | 'credit' | 'stock' | 'reports' | 'profile';

interface BottomNavProps {
  lang: Language;
  activeTab: ActiveTab;
  basketCount?: number;
  onSelectTab: (tab: ActiveTab) => void;
}

export function BottomNav({ lang, activeTab, basketCount = 0, onSelectTab }: BottomNavProps) {
  const navItems: { id: ActiveTab; icon: typeof ShoppingBag; label: string }[] = [
    { id: 'sell', icon: ShoppingBag, label: t(lang, 'sellTab') },
    { id: 'credit', icon: BookOpenCheck, label: t(lang, 'creditTab') },
    { id: 'stock', icon: Package, label: t(lang, 'stockTab') },
    { id: 'reports', icon: BarChart3, label: t(lang, 'reportsTab') },
    { id: 'profile', icon: UserCog, label: t(lang, 'profileTab') },
  ];

  return (
    <nav className="sticky bottom-0 z-40 mt-auto w-full border-t border-slate-200 bg-white/95 backdrop-blur px-1.5 py-1.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] md:static md:mt-0 md:w-56 md:shrink-0 md:rounded-2xl md:border md:p-3 md:shadow-sm">
      <div className="mx-auto grid max-w-md grid-cols-5 gap-1 md:flex md:flex-col md:gap-1.5">
        {navItems.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            className={`relative flex flex-col md:flex-row items-center justify-center md:justify-start md:gap-3 rounded-xl py-1.5 md:px-3 md:py-2.5 text-[10px] md:text-sm font-bold transition ${
              activeTab === id ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-4 w-4 md:h-5 md:w-5 mb-0.5 md:mb-0 shrink-0" />
            <span className="truncate">{label}</span>
            {id === 'sell' && basketCount > 0 && (
              <span className="absolute top-1 right-2 md:static md:ml-auto rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-extrabold text-white">
                {basketCount}
              </span>
            )}
          </button>
        ))}
      </div>
    </nav>
  );
}
