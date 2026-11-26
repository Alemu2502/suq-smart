'use client';

import React, { useState } from 'react';
import { Ban, FileDown, Send, Loader2, Copy } from 'lucide-react';
import { Customer, ExpenseEntry, Language, Sale, ToastType, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { formatEtDate } from '@/utils/ethiopianDate';
import { printFinancialReportPdf } from '@/utils/reportPdf';
import { subMoney, sumMoney } from '@/utils/money';
import { ExpenseBox } from './ExpenseBox';

type PeriodFilter = 'today' | 'week' | 'month' | 'all' | 'custom';

interface Props {
  lang: Language; role: UserRole; shopName?: string; subCity?: string; referralCode?: string;
  sales: Sale[]; expenses: ExpenseEntry[]; customers?: Customer[];
  onAddExpense: (label: string, amount: number) => void; onDeleteExpense?: (id: string) => void;
  onVoidSale: (saleId: string) => void; onNotify: (msg: string, type?: ToastType) => void;
}

const COPY: Record<Language, { today: string; week: string; month: string; all: string; custom: string; from: string; to: string; needDate: string; pdfBtn: string; tgBtn: string; salesLabel: string; expLabel: string; profitLabel: string; lossLabel: string; quickSale: string; byOwner: string; byHelper: string; voidedTag: string }> = {
  am: { today: 'የዛሬ', week: 'የዚህ ሳምንት', month: 'የዚህ ወር', all: 'የሁሉም ጊዜ', custom: 'ቀን ምረጥ', from: 'ከቀን (መጀመሪያ)', to: 'እስከ ቀን (መጨረሻ)', needDate: 'እባክዎ መጀመሪያ ቀን ይምረጡ።', pdfBtn: 'ሪፖርት PDF አውርድ', tgBtn: 'በTelegram ላክ', salesLabel: 'ጠቅላላ ሽያጭ', expLabel: 'ወጪዎች', profitLabel: 'የተጣራ ትርፍ', lossLabel: 'ኪሳራ (ወጪ በልጧል)', quickSale: 'ፈጣን ሽያጭ', byOwner: 'በባለቤት', byHelper: 'በረዳት', voidedTag: 'ተሰርዟል' },
  om: { today: 'Harʼaa', week: 'Torban Kanaa', month: 'Jiʼa Kanaa', all: 'Yeroo Hundaa', custom: 'Guyyaa Filadhu', from: 'Guyyaa Jalqabaa', to: 'Guyyaa Xumuraa', needDate: 'Maaloo dura guyyaa filadhu.', pdfBtn: 'Gabaasa PDF Buusi', tgBtn: 'Telegram Ergi', salesLabel: 'Gurgurtaa', expLabel: 'Baasii', profitLabel: 'Buʼaa Qulqulluu', lossLabel: 'Kasaaraa', quickSale: 'Gurgurtaa Saffisaa', byOwner: 'Abbaa Suuqii', byHelper: 'Gargaaraa', voidedTag: 'Haqameera' },
  ti: { today: 'ናይ ሎሚ', week: 'ናይዚ ሰሙን', month: 'ናይዚ ወርሒ', all: 'ናይ ኩሉ ግዜ', custom: 'ዕለት ምረጽ', from: 'ካብ ዕለት', to: 'ክሳብ ዕለት', needDate: 'በጃኹም መጀመርታ ዕለት ምረጹ።', pdfBtn: 'ጸብጻብ PDF ኣውርድ', tgBtn: 'ብTelegram ስደድ', salesLabel: 'ጠቕላላ መሸጣ', expLabel: 'ወጻኢታት', profitLabel: 'ጽሩይ መኽሰብ', lossLabel: 'ክሳራ', quickSale: 'ቅልጡፍ መሸጣ', byOwner: 'ብዋና', byHelper: 'ብሓጋዚ', voidedTag: 'ተሰሪዙ' },
  en: { today: 'Today', week: 'This Week', month: 'This Month', all: 'All Time', custom: 'Custom', from: 'From Date', to: 'To Date', needDate: 'Please select a date first.', pdfBtn: 'Download Report PDF', tgBtn: 'Send via Telegram', salesLabel: 'Total Sales', expLabel: 'Expenses', profitLabel: 'Net Profit', lossLabel: 'Net Loss', quickSale: 'Quick Sale', byOwner: 'Owner', byHelper: 'Helper', voidedTag: 'Voided' },
};

export function ReportsExpensesTab({
  lang, role, shopName = 'SuqSmart', subCity = 'Addis Ababa', referralCode = '',
  sales, expenses, customers = [], onAddExpense, onDeleteExpense, onVoidSale, onNotify,
}: Props) {
  const [period, setPeriod] = useState<PeriodFilter>('today');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [dateErr, setDateErr] = useState<string | null>(null);
  const [sendingTg, setSendingTg] = useState(false);
  const [tgPreview, setTgPreview] = useState<string | null>(null);

  const copy = COPY[lang];
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const weekAgoStr = new Date(now.getTime() - 7 * 86400000).toISOString().slice(0, 10);
  const monthPrefix = now.toISOString().slice(0, 7);

  const matchesDate = (iso: string) => {
    const day = iso.slice(0, 10);
    if (period === 'today') return day === todayStr;
    if (period === 'week') return day >= weekAgoStr;
    if (period === 'month') return iso.startsWith(monthPrefix);
    if (period === 'custom') return Boolean(fromDate || toDate) && (!fromDate || day >= fromDate) && (!toDate || day <= toDate);
    return true;
  };

  const filteredSales = sales.filter((s) => matchesDate(s.createdAt));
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
    if (period === 'custom' && !fromDate && !toDate) { setDateErr(copy.needDate); return; }
    setDateErr(null);
    const title = period === 'custom' ? `${fromDate || '—'} → ${toDate || '—'}` : copy[period];
    printFinancialReportPdf(lang, shopName, title, activeSales, filteredExpenses, { grossSales, grossProfit, totalExpenses, netBalance, cashSum, digitalSum, creditSum }, () => onNotify(t(lang, 'popupBlocked'), 'error'));
  };

  const handleSendTelegram = async () => {
    setSendingTg(true);
    try {
      const cadence = period === 'week' ? 'weekly' : period === 'today' ? 'daily' : 'instant';
      const totalDebt = sumMoney(customers.map((c) => c.totalDebt));
      const res = await fetch('/api/telegram/send-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopId: 'current',
          shopName,
          subCity,
          referralCode,
          cadence,
          lang,
          metrics: { grossSales, netProfit: grossProfit, cashTotal: cashSum, digitalTotal: digitalSum, expensesTotal: totalExpenses, totalDebt },
        }),
      });
      const data = (await res.json()) as { ok?: boolean; preview?: boolean; formattedMessage?: string };
      if (data.formattedMessage) {
        setTgPreview(data.formattedMessage);
        onNotify(data.preview ? t(lang, 'reportPreview') : t(lang, 'telegramReportSent'), 'success');
      }
    } catch {
      onNotify(t(lang, 'syncError'), 'error');
    } finally {
      setSendingTg(false);
    }
  };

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
              <button type="button" disabled={sendingTg} onClick={() => void handleSendTelegram()} className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-sky-600 py-2 text-xs font-extrabold text-white active:scale-95 disabled:opacity-50">
                {sendingTg ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />} {copy.tgBtn}
              </button>
            </div>
            {tgPreview && (
              <div className="mt-2 rounded-xl bg-slate-950 p-2.5 border border-slate-800 space-y-1.5 text-left">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold text-sky-400">{t(lang, 'reportPreview')}</span>
                  <button type="button" onClick={() => setTgPreview(null)} className="text-xs text-slate-400 hover:text-white">✕</button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-300 max-h-36 overflow-y-auto">{tgPreview}</pre>
                <button type="button" onClick={() => { navigator.clipboard?.writeText(tgPreview).catch(() => undefined); onNotify(t(lang, 'reportCopied'), 'info'); }} className="flex w-full min-h-[32px] items-center justify-center gap-1 rounded-lg bg-sky-700 py-1 text-xs font-extrabold text-white hover:bg-sky-600 active:scale-95">
                  <Copy className="h-3 w-3" /> {t(lang, 'copyReport')}
                </button>
              </div>
            )}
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
