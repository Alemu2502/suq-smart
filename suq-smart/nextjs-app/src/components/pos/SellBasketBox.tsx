// 'use client';

// import React from 'react';
// import { Plus, Minus, Trash2 } from 'lucide-react';
// import { Language } from '@/types/pos';
// import { formatDisplayName } from '@/utils/ethiopicScript';
// import { CartLine } from './SellWorkspace';

// interface SellBasketBoxProps {
//   lang: Language;
//   cart: CartLine[];
//   basketTotal: number;
//   extraAdjustment: number;
//   copy: { title: string; subtotal: string; looseItem: string; discount: string; clear: string };
//   onAdjustCartQty: (id: string, delta: number) => void;
//   onSetCartQty: (id: string, exactQty: number) => void;
//   onClearAll: () => void;
//   onClearExtra: () => void;
// }

// export function SellBasketBox({ lang, cart, basketTotal, extraAdjustment, copy, onAdjustCartQty, onSetCartQty, onClearAll, onClearExtra }: SellBasketBoxProps) {
//   if (cart.length === 0 && extraAdjustment === 0) return null;

//   return (
//     <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-2.5 space-y-1.5">
//       <div className="flex items-center justify-between">
//         <span className="text-[11px] font-extrabold text-emerald-900">{copy.title} ({cart.length}) · {copy.subtotal}: {basketTotal.toLocaleString()} ETB</span>
//         <button type="button" onClick={onClearAll} className="text-rose-600 text-[11px] font-bold flex items-center gap-0.5"><Trash2 className="h-3 w-3" /> {copy.clear}</button>
//       </div>
//       {cart.map((line) => {
//         const isDiscrete = (line.product.unit || 'pcs') === 'pcs' || (line.product.unit || 'pcs') === 'tasa';
//         return (
//           <div key={line.product.id} className="flex items-center justify-between gap-1.5 rounded-xl bg-white px-2.5 py-1.5 text-xs">
//             <span className="font-bold text-slate-900 truncate flex-1">{formatDisplayName(line.product.nameAm, lang)}</span>
//             <div className="flex items-center gap-1 shrink-0">
//               <button type="button" onClick={() => onAdjustCartQty(line.product.id, -1)} className="rounded bg-slate-100 p-1"><Minus className="h-3 w-3" /></button>
//               <input type="number" step={isDiscrete ? '1' : '0.25'} inputMode={isDiscrete ? 'numeric' : 'decimal'} aria-label="Qty" value={line.qty} onChange={(e) => { const v = Number(e.target.value); onSetCartQty(line.product.id, isDiscrete ? Math.floor(v) : v); }} className="w-11 rounded border border-emerald-300 bg-emerald-50/60 py-0.5 text-center font-extrabold text-slate-900" />
//               <button type="button" onClick={() => onAdjustCartQty(line.product.id, 1)} className="rounded bg-slate-100 p-1"><Plus className="h-3 w-3" /></button>
//               <span className="font-extrabold text-emerald-700 w-16 text-right">{(Math.round(line.product.sellingPrice * line.qty * 100) / 100).toLocaleString()}</span>
//             </div>
//           </div>
//         );
//       })}
//       {extraAdjustment !== 0 && (
//         <div className="flex items-center justify-between rounded-xl bg-white px-2.5 py-1.5 text-xs border border-emerald-100">
//           <span className="font-bold text-slate-700">{extraAdjustment > 0 ? copy.looseItem : copy.discount}</span>
//           <div className="flex items-center gap-2 shrink-0">
//             <span className={`font-extrabold ${extraAdjustment > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{extraAdjustment > 0 ? `+${extraAdjustment.toLocaleString()}` : extraAdjustment.toLocaleString()} ETB</span>
//             <button type="button" onClick={onClearExtra} className="text-[11px] font-bold text-slate-400">✕</button>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }


'use client';

import React, { useState } from 'react';
import { Plus, Minus, Trash2 } from 'lucide-react';
import { Language } from '@/types/pos';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { CartLine } from './SellWorkspace';

interface SellBasketBoxProps {
  lang: Language;
  cart: CartLine[];
  basketTotal: number;
  extraAdjustment: number;
  copy: { title: string; subtotal: string; looseItem: string; discount: string; clear: string };
  onAdjustCartQty: (id: string, delta: number) => void;
  onSetCartQty: (id: string, exactQty: number) => void;
  onClearAll: () => void;
  onClearExtra: () => void;
}

export function SellBasketBox({ lang, cart, basketTotal, extraAdjustment, copy, onAdjustCartQty, onSetCartQty, onClearAll, onClearExtra }: SellBasketBoxProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  if (cart.length === 0 && extraAdjustment === 0) return null;

  const commitDraft = (id: string, isDiscrete: boolean) => {
    const raw = drafts[id];
    setDrafts((prev) => { const next = { ...prev }; delete next[id]; return next; });
    if (raw === undefined || raw.trim() === '') return;
    const num = Number(raw);
    if (Number.isNaN(num)) return;
    onSetCartQty(id, isDiscrete ? Math.floor(num) : num);
  };

  return (
    <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-2.5 space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-extrabold text-emerald-900">{copy.title} ({cart.length}) · {copy.subtotal}: {basketTotal.toLocaleString()} ETB</span>
        <button type="button" onClick={onClearAll} className="text-rose-600 text-[11px] font-bold flex items-center gap-0.5"><Trash2 className="h-3 w-3" /> {copy.clear}</button>
      </div>
      {cart.map((line) => {
        const id = line.product.id;
        const isDiscrete = (line.product.unit || 'pcs') === 'pcs' || (line.product.unit || 'pcs') === 'tasa';
        const val = drafts[id] !== undefined ? drafts[id] : String(line.qty);
        return (
          <div key={id} className="flex items-center justify-between gap-1.5 rounded-xl bg-white px-2.5 py-1.5 text-xs">
            <span className="font-bold text-slate-900 truncate flex-1">{formatDisplayName(line.product.nameAm, lang)}</span>
            <div className="flex items-center gap-1 shrink-0">
              <button type="button" onClick={() => onAdjustCartQty(id, -1)} className="rounded bg-slate-100 p-1"><Minus className="h-3 w-3" /></button>
              <input
                type="number"
                step={isDiscrete ? '1' : '0.25'}
                inputMode={isDiscrete ? 'numeric' : 'decimal'}
                aria-label="Qty"
                value={val}
                onFocus={(e) => { setDrafts((p) => ({ ...p, [id]: String(line.qty) })); e.currentTarget.select(); }}
                onChange={(e) => setDrafts((p) => ({ ...p, [id]: e.target.value }))}
                onBlur={() => commitDraft(id, isDiscrete)}
                onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                className="w-12 rounded border border-emerald-300 bg-emerald-50/60 py-0.5 text-center font-extrabold text-slate-900"
              />
              <button type="button" onClick={() => onAdjustCartQty(id, 1)} className="rounded bg-slate-100 p-1"><Plus className="h-3 w-3" /></button>
              <span className="font-extrabold text-emerald-700 w-16 text-right">{(Math.round(line.product.sellingPrice * line.qty * 100) / 100).toLocaleString()}</span>
            </div>
          </div>
        );
      })}
      {extraAdjustment !== 0 && (
        <div className="flex items-center justify-between rounded-xl bg-white px-2.5 py-1.5 text-xs border border-emerald-100">
          <span className="font-bold text-slate-700">{extraAdjustment > 0 ? copy.looseItem : copy.discount}</span>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`font-extrabold ${extraAdjustment > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{extraAdjustment > 0 ? `+${extraAdjustment.toLocaleString()}` : extraAdjustment.toLocaleString()} ETB</span>
            <button type="button" onClick={onClearExtra} className="text-[11px] font-bold text-slate-400">✕</button>
          </div>
        </div>
      )}
    </div>
  );
}
