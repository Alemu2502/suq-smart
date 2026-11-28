'use client';

import React, { useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { CreditEntry, Language, UserRole } from '@/types/pos';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { formatEtDate } from '@/utils/ethiopianDate';
import { sumMoney } from '@/utils/money';

interface DebtorItemsListProps {
  lang: Language;
  role: UserRole;
  customerId: string;
  entries: CreditEntry[];
  payments?: CreditEntry[];
  adjustments?: CreditEntry[];
  totalDebt: number;
  onRemoveEntry?: (customerId: string, entryId: string) => void;
}

const LIST_LABELS: Record<Language, { dubie: string; bidr: string; both: string; paid: string; unpaid: string; adjustments: string }> = {
  am: { dubie: 'የተወሰዱ ዕቃዎች', bidr: 'የተወሰዱ ብድሮች', both: 'የተወሰዱ ዕቃዎች እና ብድሮች', paid: 'የተከፈለ ክፍያ', unpaid: 'ቀሪ ያልተከፈለ ብር', adjustments: 'የቀሪ ሂሳብ ማስተካከያዎች' },
  om: { dubie: 'Meeshaalee Fudhataman', bidr: 'Liqii Maallaqaa', both: 'Meeshaa fi Liqii Maallaqaa', paid: 'Kaffaltii Kaffalame', unpaid: 'Liqii Hafe', adjustments: 'Sirreeffama Idaʼama Liqii' },
  ti: { dubie: 'ዝተወስዱ ኣቑሑት', bidr: 'ዝተወስዱ ልቃሕ ገንዘብ', both: 'ዝተወስዱ ኣቑሑትን ልቃሕን', paid: 'ዝተኸፍለ ክፍሊት', unpaid: 'ዝተረፈ ዘይተኸፍለ ብር', adjustments: 'ምትዕርራይ ዝተረፈ ሒሳብ' },
  en: { dubie: 'Items Taken', bidr: 'Loans Taken', both: 'Items & Loans Taken', paid: 'Payments Received', unpaid: 'Total Unpaid', adjustments: 'Balance Adjustments' },
};

export function DebtorItemsList({ lang, role, customerId, entries, payments = [], adjustments = [], totalDebt, onRemoveEntry }: DebtorItemsListProps) {
  const [expanded, setExpanded] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  if (entries.length === 0 && payments.length === 0 && adjustments.length === 0) return null;
  const paidTotal = sumMoney(payments.map((entry) => Math.max(0, -entry.total)));
  const hasDubie = entries.some((e) => (e.entryType ?? 'dubie') === 'dubie');
  const hasBidr = entries.some((e) => e.entryType === 'bidr');
  const copy = LIST_LABELS[lang];
  const headerLabel = entries.length === 0 && adjustments.length > 0
    ? copy.adjustments
    : hasDubie && hasBidr
      ? copy.both
      : hasBidr
        ? copy.bidr
        : copy.dubie;

  return (
    <div>
      <button type="button" onClick={() => setExpanded((v) => !v)} className="flex items-center gap-1 py-1 text-[11px] font-extrabold text-amber-800">
        <ChevronDown className={`h-3.5 w-3.5 transition ${expanded ? 'rotate-180' : ''}`} /> {headerLabel} ({entries.length + payments.length + adjustments.length})
      </button>
      {expanded && (
        <div className="mt-1.5 rounded-xl bg-amber-50/70 p-2 space-y-1 text-[11px]">
          {entries.map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-1.5">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-800 truncate">
                  {formatDisplayName(e.itemName, lang)} {e.entryType !== 'bidr' ? `× ${e.qty} (${e.unitPrice})` : ''}
                </p>
                <p className="text-[9px] text-slate-500">{formatEtDate(e.createdAt, lang)}</p>
              </div>
              <span className="font-extrabold text-slate-900 shrink-0">{e.total.toLocaleString()} ETB</span>
              {role === 'owner' && onRemoveEntry && (
                confirmId === e.id ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => { onRemoveEntry(customerId, e.id); setConfirmId(null); }} className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">OK</button>
                    <button type="button" onClick={() => setConfirmId(null)} className="rounded bg-slate-200 px-1 py-0.5 text-[10px] font-bold text-slate-700">✕</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmId(e.id)} aria-label="Remove item" className="rounded bg-rose-100 p-1 text-rose-700"><X className="h-3 w-3" /></button>
                )
              )}
            </div>
          ))}

          {payments.length > 0 && (
            <div className="border-t border-emerald-200 pt-1 mt-1 space-y-1">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-1.5 text-emerald-800">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold truncate">{formatDisplayName(p.itemName, lang)}</p>
                    <p className="text-[9px] text-emerald-600">{formatEtDate(p.createdAt, lang)}</p>
                  </div>
                  <span className="font-extrabold shrink-0">{p.total.toLocaleString()} ETB</span>
                </div>
              ))}
            </div>
          )}

          {adjustments.length > 0 && (
            <div className="border-t border-sky-200 pt-1 mt-1 space-y-1">
              <p className="text-[10px] font-extrabold text-sky-800">{copy.adjustments}</p>
              {adjustments.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between gap-1.5 text-sky-800">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold truncate">{formatDisplayName(entry.itemName, lang)}</p>
                    <p className="text-[9px] text-sky-600">{formatEtDate(entry.createdAt, lang)}</p>
                  </div>
                  <span className="font-extrabold shrink-0">{entry.total > 0 ? '+' : ''}{entry.total.toLocaleString()} ETB</span>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-amber-200/80 pt-1 mt-1 space-y-0.5 text-right">
            {paidTotal > 0 && <p className="text-[10px] font-bold text-emerald-700">{copy.paid}: -{paidTotal.toLocaleString()} ETB</p>}
            <p className="text-xs font-extrabold text-amber-900">{copy.unpaid}: {totalDebt.toLocaleString()} ETB</p>
          </div>
        </div>
      )}
    </div>
  );
}
