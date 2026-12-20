
'use client';

import React, { useState } from 'react';
import { Ban, FileDown, ExternalLink } from 'lucide-react';
import { ExpenseEntry, Language, Sale, ToastType, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { formatEtDate } from '@/utils/ethiopianDate';
import { printFinancialReportPdf } from '@/utils/reportPdf';
import { subMoney, sumMoney } from '@/utils/money';
import { ExpenseBox } from './ExpenseBox';

type PeriodFilter = 'today' | 'week' | 'month' | 'all' | 'custom';

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`;
}

function addisDateKey(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Addis_Ababa', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  return `${values.year}-${values.month}-${values.day}`;
}

interface Props {
  lang: Language; role: UserRole; shopName?: string;
  sales: Sale[]; expenses: ExpenseEntry[];
  onAddExpense: (label: string, amount: number) => void; onDeleteExpense?: (id: string) => void;
  onVoidSale: (saleId: string) => void; onNotify: (msg: string, type?: ToastType) => void;
}

const COPY: Record<Language, { today: string; week: string; month: string; all: string; custom: string; from: string; to: string; needDate: string; invalidRange: string; pdfBtn: string; tgBtn: string; salesLabel: string; expLabel: string; profitLabel: string; lossLabel: string; quickSale: string; byOwner: string; byHelper: string; voidedTag: string }> = {
  am: { today: 'የዛሬ', week: 'የዚህ ሳምንት', month: 'የዚህ ወር', all: 'የሁሉም ጊዜ', custom: 'ቀን ምረጥ', from: 'ከቀን (መጀመሪያ)', to: 'እስከ ቀን (መጨረሻ)', needDate: 'እባክዎ መጀመሪያ ቀን ይምረጡ።', invalidRange: 'የመጀመሪያ ቀን ከመጨረሻው ቀን በፊት መሆን አለበት።', pdfBtn: 'ሪፖርት PDF አውርድ', tgBtn: 'Telegram ቦት ክፈት', salesLabel: 'ጠቅላላ ሽያጭ', expLabel: 'ወጪዎች', profitLabel: 'የተጣራ ትርፍ', lossLabel: 'ኪሳራ (ወጪ በልጧል)', quickSale: 'ፈጣን ሽያጭ', byOwner: 'በባለቤት', byHelper: 'በረዳት', voidedTag: 'ተሰርዟል' },
  om: { today: 'Harʼaa', week: 'Torban Kanaa', month: 'Jiʼa Kanaa', all: 'Yeroo Hundaa', custom: 'Guyyaa Filadhu', from: 'Guyyaa Jalqabaa', to: 'Guyyaa Xumuraa', needDate: 'Maaloo dura guyyaa filadhu.', invalidRange: 'Guyyaan jalqabaa guyyaa xumuraa dura taʼuu qaba.', pdfBtn: 'Gabaasa PDF Buusi', tgBtn: 'Bootii Telegram Bani', salesLabel: 'Gurgurtaa', expLabel: 'Baasii', profitLabel: 'Buʼaa Qulqulluu', lossLabel: 'Kasaaraa', quickSale: 'Gurgurtaa Saffisaa', byOwner: 'Abbaa Suuqii', byHelper: 'Gargaaraa', voidedTag: 'Haqameera' },
  ti: { today: 'ናይ ሎሚ', week: 'ናይዚ ሰሙን', month: 'ናይዚ ወርሒ', all: 'ናይ ኩሉ ግዜ', custom: 'ዕለት ምረጽ', from: 'ካብ ዕለት', to: 'ክሳብ ዕለት', needDate: 'በጃኹም መጀመርታ ዕለት ምረጹ።', invalidRange: 'መጀመርታ ዕለት ካብ መወዳእታ ዕለት ቀዲሙ ክኸውን ኣለዎ።', pdfBtn: 'ጸብጻብ PDF ኣውርድ', tgBtn: 'Telegram ቦት ክፈት', salesLabel: 'ጠቕላላ መሸጣ', expLabel: 'ወጻኢታት', profitLabel: 'ጽሩይ መኽሰብ', lossLabel: 'ክሳራ', quickSale: 'ቅልጡፍ መሸጣ', byOwner: 'ብዋና', byHelper: 'ብሓጋዚ', voidedTag: 'ተሰሪዙ' },
  en: { today: 'Today', week: 'This Week', month: 'This Month', all: 'All Time', custom: 'Custom', from: 'From Date', to: 'To Date', needDate: 'Please select a date first.', invalidRange: 'The start date must be on or before the end date.', pdfBtn: 'Download Report PDF', tgBtn: 'Open Telegram Bot', salesLabel: 'Total Sales', expLabel: 'Expenses', profitLabel: 'Net Profit', lossLabel: 'Net Loss', quickSale: 'Quick Sale', byOwner: 'Owner', byHelper: 'Helper', voidedTag: 'Voided' },
};

export function ReportsExpensesTab({
  lang, role, shopName = 'SuqSmart',
  sales, expenses, onAddExpense, onDeleteExpense, onVoidSale, onNotify,
}: Props) {
  const [period, setPeriod] = useState<PeriodFilter>('today');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [dateErr, setDateErr] = useState<string | null>(null);
  const copy = COPY[lang];
  const now = new Date();
  const todayStr = addisDateKey(now);
  const weekday = new Date(`${todayStr}T00:00:00Z`).getUTCDay();
  const weekStartStr = addDays(todayStr, -((weekday + 6) % 7));
  const monthPrefix = todayStr.slice(0, 7);

  const matchesDate = (iso: string) => {
    const day = addisDateKey(iso);
    if (period === 'today') return day === todayStr;
    if (period === 'week') return day >= weekStartStr && day <= todayStr;
    if (period === 'month') return day.startsWith(monthPrefix);
    if (period === 'custom') return Boolean(fromDate || toDate) && (!fromDate || day >= fromDate) && (!toDate || day <= toDate) && (!fromDate || !toDate || fromDate <= toDate);
    return true;
  };

  const roleScopedSales = role === 'helper' ? sales.filter((s) => s.userId === 'helper') : sales;
  const filteredSales = roleScopedSales.filter((s) => matchesDate(s.createdAt));
  const filteredExpenses = expenses.filter((e) => matchesDate(e.createdAt));
  const activeSales = filteredSales.filter((s) => s.status === 'completed');
  const grossSales = sumMoney(activeSales.map((s) => s.totalAmount));
  const grossProfit = sumMoney(activeSales.map((s) => s.totalProfit));
  const totalExpenses = sumMoney(filteredExpenses.map((e) => e.amount));
  const netBalance = subMoney(grossProfit, totalExpenses);
  const isLoss = netBalance < 0;
  const cashSum = sumMoney(activeSales.filter((s) => s.paymentMethod === 'cash').map((s) => s.totalAmount));
  const digitalSum = sumMoney(activeSales.filter((s) => s.paymentMethod === 'telebirr').map((s) => s.totalAmount));
  const creditSum = sumMoney(activeSales.filter((s) => s.paymentMethod === 'credit').map((s) => s.totalAmount));

  const handlePdf = () => {
    if (role !== 'owner') return;
    if (period === 'custom' && !fromDate && !toDate) { setDateErr(copy.needDate); return; }
    if (period === 'custom' && fromDate && toDate && fromDate > toDate) { setDateErr(copy.invalidRange); return; }
    setDateErr(null);
    const title = period === 'custom' ? `${fromDate || '—'} → ${toDate || '—'}` : copy[period];
    printFinancialReportPdf(lang, shopName, title, activeSales, filteredExpenses, { grossSales, grossProfit, totalExpenses, netBalance, cashSum, digitalSum, creditSum }, () => onNotify(t(lang, 'popupBlocked'), 'error'));
  };

  const botUsername = (process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'suqsmart_addis_bot').replace(/^@/, '');
  const botUrl = new URL(botUsername, 'https://t.me').toString();

  return (
    <div className="space-y-2.5 pb-4">
      <div className="sticky top-0 z-10 bg-slate-100 pb-2 space-y-2">
        <div className="grid grid-cols-5 gap-1 rounded-xl bg-white p-1 border border-slate-200">
          {(['today', 'week', 'month', 'all', 'custom'] as PeriodFilter[]).map((key) => (
            <button key={key} type="button" onClick={() => { setPeriod(key); setDateErr(null); }} className={`min-h-[34px] rounded-lg py-1.5 px-1 text-[10px] font-extrabold truncate transition ${period === key ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>{copy[key]}</button>
          ))}
        </div>
        {period === 'custom' && (
          <div className={`space-y-1.5 rounded-2xl bg-white p-2.5 border ${dateErr ? 'border-rose-500' : 'border-slate-200'}`}>
            <div className="grid grid-cols-2 gap-2">
              <div><span className="block text-[10px] font-extrabold text-slate-600 mb-0.5">{copy.from}</span><input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setDateErr(null); }} className="w-full min-h-[36px] rounded-xl border border-slate-300 px-2 py-1 text-xs font-bold" /></div>
              <div><span className="block text-[10px] font-extrabold text-slate-600 mb-0.5">{copy.to}</span><input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setDateErr(null); }} className="w-full min-h-[36px] rounded-xl border border-slate-300 px-2 py-1 text-xs font-bold" /></div>
            </div>
            {dateErr && <p className="text-[11px] font-bold text-rose-600">{dateErr}</p>}
          </div>
        )}
        {role === 'owner' && (
          <div className="rounded-2xl bg-slate-900 p-3 text-white space-y-2">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div><p className="text-[10px] text-slate-400">{copy.salesLabel}</p><p className="text-sm font-extrabold">{grossSales.toLocaleString()}</p></div>
              <div><p className="text-[10px] text-rose-300">{copy.expLabel}</p><p className="text-sm font-extrabold text-rose-300">{totalExpenses.toLocaleString()}</p></div>
              <div><p className={`text-[10px] ${isLoss ? 'text-rose-300' : 'text-emerald-300'}`}>{isLoss ? copy.lossLabel : copy.profitLabel}</p><p className={`text-sm font-extrabold ${isLoss ? 'text-rose-400' : 'text-emerald-400'}`}>{Math.abs(netBalance).toLocaleString()}</p></div>
            </div>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-white/10 p-1.5 text-[10px] text-center">
              <div><span className="text-slate-300 block truncate">{t(lang, 'cash')}</span><strong>{cashSum.toLocaleString()}</strong></div>
              <div><span className="text-sky-300 block truncate">{t(lang, 'telebirrBank')}</span><strong>{digitalSum.toLocaleString()}</strong></div>
              <div><span className="text-amber-300 block truncate">{t(lang, 'creditEda')}</span><strong>{creditSum.toLocaleString()}</strong></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={handlePdf} className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-extrabold text-white active:scale-95"><FileDown className="h-3.5 w-3.5" /> {copy.pdfBtn}</button>
              <a href={botUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-sky-600 py-2 text-xs font-extrabold text-white active:scale-95">
                <ExternalLink className="h-3.5 w-3.5" /> {copy.tgBtn}
              </a>
            </div>
          </div>
        )}
        <ExpenseBox lang={lang} role={role} expenses={filteredExpenses} onAddExpense={onAddExpense} onDeleteExpense={onDeleteExpense} />
      </div>
      <div className="space-y-1.5">
        <p className="text-xs font-extrabold text-slate-700">{t(lang, 'recentSales')} ({filteredSales.length})</p>
        {filteredSales.slice(0, 30).map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 border border-slate-200 text-xs">
            <div className="min-w-0 flex-1">
              <p className={`font-extrabold truncate ${s.status === 'voided' ? 'line-through text-slate-400' : 'text-slate-900'}`}>{(s.items?.length ? s.items.map((it) => `${it.qty} × ${formatDisplayName(it.productName, lang)}`).join(', ') : copy.quickSale)} · <span className="text-emerald-700">{s.totalAmount.toLocaleString()} ETB</span></p>
              <p className="text-[10px] text-slate-500 mt-0.5">{s.paymentMethod === 'cash' ? t(lang, 'cash') : s.paymentMethod === 'telebirr' ? t(lang, 'telebirrBank') : t(lang, 'creditEda')} · {s.userId === 'helper' ? copy.byHelper : copy.byOwner} · {formatEtDate(s.createdAt, lang, true)}{s.status === 'voided' ? ` (${copy.voidedTag})` : ''}</p>
            </div>
            {role === 'owner' && s.status === 'completed' && <button type="button" onClick={() => onVoidSale(s.id)} className="shrink-0 min-h-[34px] flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 font-bold text-rose-600 active:scale-95"><Ban className="h-3 w-3" /> {t(lang, 'voidSale')}</button>}
          </div>
        ))}
      </div>
    </div>
  );
}
