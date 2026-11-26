'use client';

import React, { useRef, useState } from 'react';
import { Search, HandCoins, FileDown, X } from 'lucide-react';
import { Customer, Language, ToastType, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { matchesBilingual } from '@/utils/ethiopicScript';
import { calcCustomerSplit } from '@/utils/phoneEt';
import { PdfScope, printCreditLedgerPdf } from '@/utils/creditPdf';
import { sumMoney } from '@/utils/money';
import { DebtorCard } from './DebtorCard';
import { AddCustomerForm, LoanChannel } from './AddCustomerForm';

interface CreditLedgerTabProps {
  lang: Language;
  role?: UserRole;
  shopName?: string;
  customers: Customer[];
  onAddCustomer: (name: string, phone: string, initialDebt: number, reason?: string, channel?: LoanChannel) => void;
  onRecordPayment: (customerId: string, paidAmount: number) => void;
  onEditDebt?: (customerId: string, newTotal: number) => void;
  onUpdatePhone?: (customerId: string, newPhone: string) => void;
  onRemoveEntry?: (customerId: string, entryId: string) => void;
  onDeleteCustomer?: (customerId: string) => void;
  onNotify: (message: string, type?: ToastType) => void;
}

const TAB_COPY: Record<Language, { dubieTitle: string; bidrTitle: string; addLoanBtn: string; emptyAll: string; emptyDubie: string; emptyBidr: string; notFound: string; allTab: string; dubieTab: string; bidrTab: string; pdfAll: string; pdfDubie: string; pdfBidr: string }> = {
  am: { dubieTitle: 'የሚፈለግ ዱቤ', bidrTitle: 'የሚፈለግ ብድር', addLoanBtn: '+ ብድር መዝግብ', emptyAll: 'ምንም ያልተከፈለ ዱቤ ወይም ብድር የለም።', emptyDubie: 'ምንም ያልተከፈለ ዱቤ የለም።', emptyBidr: 'ምንም ያልተከፈለ ብድር የለም።', notFound: 'የተፈለገው ደንበኛ አልተገኘም።', allTab: 'ሁሉም', dubieTab: 'ዱቤ ብቻ', bidrTab: 'ብድር ብቻ', pdfAll: 'ሁሉም ዱቤና ብድር (PDF)', pdfDubie: 'የሚፈለግ ዱቤ ብቻ (PDF)', pdfBidr: 'የሚፈለግ ብድር ብቻ (PDF)' },
  om: { dubieTitle: 'Liqii Meeshaa', bidrTitle: 'Liqii Maallaqaa', addLoanBtn: '+ Liqii Galmeessi', emptyAll: 'Liqiin hin kaffalamne hin jiru.', emptyDubie: 'Liqiin meeshaa hin kaffalamne hin jiru.', emptyBidr: 'Liqiin maallaqaa hin kaffalamne hin jiru.', notFound: 'Maamilli barbaadame hin argamne.', allTab: 'Hundaa', dubieTab: 'Meeshaa Qofa', bidrTab: 'Maallaqa Qofa', pdfAll: 'Liqii Hundaa (PDF)', pdfDubie: 'Liqii Meeshaa Qofa (PDF)', pdfBidr: 'Liqii Maallaqaa Qofa (PDF)' },
  ti: { dubieTitle: 'ዝድለ ልቃሕ ኣቕሓ', bidrTitle: 'ዝድለ ልቃሕ ገንዘብ', addLoanBtn: '+ ልቃሕ መዝግብ', emptyAll: 'ዘይተኸፍለ ልቃሕ የለን።', emptyDubie: 'ዘይተኸፍለ ልቃሕ ኣቕሓ የለን።', emptyBidr: 'ዘይተኸፍለ ልቃሕ ገንዘብ የለን።', notFound: 'ዝተደልየ ዓሚል ኣይተረኽበን።', allTab: 'ኩሉ', dubieTab: 'ኣቕሓ ጥራይ', bidrTab: 'ገንዘብ ጥራይ', pdfAll: 'ኩሉ ልቃሕ (PDF)', pdfDubie: 'ልቃሕ ኣቕሓ ጥራይ (PDF)', pdfBidr: 'ልቃሕ ገንዘብ ጥራይ (PDF)' },
  en: { dubieTitle: 'Goods Credit (Dubie)', bidrTitle: 'Cash/Digital Lent (Bidr)', addLoanBtn: '+ Record Loan', emptyAll: 'No unpaid credit or loans recorded yet.', emptyDubie: 'No unpaid goods credit (Dubie) yet.', emptyBidr: 'No unpaid loans (Bidr) yet.', notFound: 'No matching customer found.', allTab: 'All', dubieTab: 'Credit Only', bidrTab: 'Loans Only', pdfAll: 'All Credit & Loans (PDF)', pdfDubie: 'Goods Credit Only (PDF)', pdfBidr: 'Loans Only (PDF)' },
};

export function CreditLedgerTab({ lang, role = 'owner', shopName = 'SuqSmart', customers, onAddCustomer, onRecordPayment, onEditDebt, onUpdatePhone, onRemoveEntry, onDeleteCustomer, onNotify }: CreditLedgerTabProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<PdfScope>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const cCopy = TAB_COPY[lang];
  const totalDubie = sumMoney(customers.map((c) => calcCustomerSplit(c).remDubie));
  const totalBidr = sumMoney(customers.map((c) => calcCustomerSplit(c).remBidr));

  const filtered = customers
    .filter((c) => {
      const split = calcCustomerSplit(c);
      if (filter === 'dubie') return split.remDubie > 0;
      if (filter === 'bidr') return split.remBidr > 0;
      return true;
    })
    .filter((c) => matchesBilingual(c.name, query) || (c.phone && c.phone.includes(query)))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const pdfTitle = filter === 'dubie' ? cCopy.pdfDubie : filter === 'bidr' ? cCopy.pdfBidr : cCopy.pdfAll;
  const compactTop = searchFocused || query.length > 0;
  const emptyMsg = query.trim()
    ? `${cCopy.notFound} ("${query.trim()}")`
    : filter === 'dubie'
      ? cCopy.emptyDubie
      : filter === 'bidr'
        ? cCopy.emptyBidr
        : cCopy.emptyAll;

  return (
    <div className="space-y-2.5 pb-[45dvh] md:pb-8">
      {!compactTop && (
        <div className="rounded-2xl bg-slate-900 p-3 text-white shadow-sm space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-amber-600/90 p-2.5">
              <p className="text-[10px] font-bold text-amber-100 truncate">{cCopy.dubieTitle}</p>
              <p className="text-sm sm:text-base font-extrabold">{totalDubie.toLocaleString()} ETB</p>
            </div>
            <div className="rounded-xl bg-sky-700/90 p-2.5">
              <p className="text-[10px] font-bold text-sky-100 truncate">{cCopy.bidrTitle}</p>
              <p className="text-sm sm:text-base font-extrabold">{totalBidr.toLocaleString()} ETB</p>
            </div>
          </div>

          <div className={`grid ${role === 'owner' ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5`}>
            {role === 'owner' && (
              <button type="button" onClick={() => setShowAdd((v) => !v)} className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-white py-2 text-xs font-extrabold text-slate-900 active:scale-95">
                <HandCoins className="h-3.5 w-3.5 text-sky-700" /> {cCopy.addLoanBtn}
              </button>
            )}
            <button type="button" disabled={filtered.length === 0} onClick={() => printCreditLedgerPdf(lang, shopName, pdfTitle, filtered, () => onNotify(t(lang, 'popupBlocked'), 'error'), filter)} className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-amber-500 py-2 text-xs font-extrabold text-slate-950 disabled:opacity-40 active:scale-95">
              <FileDown className="h-3.5 w-3.5" /> PDF
            </button>
          </div>
        </div>
      )}

      {showAdd && role === 'owner' && !compactTop && (
        <AddCustomerForm lang={lang} customers={customers} onSave={(n, p, a, r, ch) => { onAddCustomer(n, p, a, r, ch); setShowAdd(false); }} onCancel={() => setShowAdd(false)} />
      )}

      <div ref={searchWrapRef} className="sticky top-0 z-10 bg-slate-100 pt-1 pb-1.5 space-y-1.5">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-white p-1 border border-slate-200">
          {(['all', 'dubie', 'bidr'] as PdfScope[]).map((key) => (
            <button key={key} type="button" onClick={() => setFilter(key)} className={`min-h-[34px] rounded-lg py-1.5 text-[11px] font-extrabold transition ${filter === key ? 'bg-amber-600 text-white' : 'text-slate-600'}`}>
              {key === 'all' ? cCopy.allTab : key === 'dubie' ? cCopy.dubieTab : cCopy.bidrTab}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            enterKeyHint="search"
            placeholder={t(lang, 'searchCustomerPh')}
            value={query}
            onFocus={() => {
              setSearchFocused(true);
              setTimeout(() => searchWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
            }}
            onBlur={() => setSearchFocused(false)}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
            className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm"
          />
          {query && (
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-2.5 top-2.5 rounded-full bg-slate-200 p-1 text-slate-600">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-xs font-semibold text-slate-400 border border-slate-200">{emptyMsg}</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
          {filtered.map((c) => (
            <DebtorCard key={c.id} lang={lang} role={role} shopName={shopName} customer={c} scope={filter} onRecordPayment={onRecordPayment} onEditDebt={onEditDebt} onUpdatePhone={onUpdatePhone} onRemoveEntry={onRemoveEntry} onDelete={onDeleteCustomer} onNotify={onNotify} />
          ))}
        </div>
      )}
    </div>
  );
}
