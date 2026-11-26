'use client';

import React, { useState } from 'react';
import { AlertTriangle, Check, Pencil, Trash2, ShoppingBag } from 'lucide-react';
import { Language, Product, ProductUnit, UserRole } from '@/types/pos';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { clampQty, roundMoney } from '@/utils/money';

export const UNIT_LABELS: Record<Language, Record<ProductUnit, string>> = {
  am: { pcs: 'ፍሬ', kg: 'ኪሎ', liter: 'ሊትር', tasa: 'ጣሳ' },
  om: { pcs: 'Firee', kg: 'Kiiloo', liter: 'Liitira', tasa: 'Xaasaa' },
  ti: { pcs: 'ፍሬ', kg: 'ኪሎ', liter: 'ሊትሮ', tasa: 'ጣሳ' },
  en: { pcs: 'pcs', kg: 'kg', liter: 'L', tasa: 'tasa' },
};

const EDIT_FIELDS: Record<Language, { cost: string; sell: string; qty: string }> = {
  am: { cost: 'መግዣ', sell: 'መሸጫ', qty: 'ብዛት' },
  om: { cost: 'Bittaa', sell: 'Gurgurtaa', qty: 'Baayʼina' },
  ti: { cost: 'መግዝኢ', sell: 'መሸጢ', qty: 'ብዝሒ' },
  en: { cost: 'Buying', sell: 'Selling', qty: 'Qty' },
};

const ROW_ERR: Record<Language, { req: string; int: string; price: string }> = {
  am: { req: 'መግዣ፣ መሸጫ እና ብዛት በትክክል ይሙሉ።', int: 'ብዛት በሙሉ ቁጥር ብቻ መሆን አለበት።', price: 'መሸጫ ዋጋ ከመግዣ ዋጋ መብለጥ አለበት።' },
  om: { req: 'Gatii bittaa, gurgurtaa fi baayʼina sirriitti guuti.', int: 'Baayʼinni lakkoofsa guutuu taʼuu qaba.', price: 'Gatiin gurgurtaa gatii bittaa caaluu qaba.' },
  ti: { req: 'መግዝኢ፣ መሸጢን ብዝሕን ብትኽክል ምላእ።', int: 'ብዝሒ ብሙሉእ ቁጽሪ ክኸውን ኣለዎ።', price: 'ዋጋ መሸጢ ካብ መግዝኢ ክበልጽ ኣለዎ።' },
  en: { req: 'Enter valid cost, selling price, and quantity.', int: 'Quantity must be a whole number.', price: 'Selling price must exceed buying cost.' },
};

const SELL_ACTION: Record<Language, string> = { am: 'ይሽጡ', om: 'Gurguri', ti: 'ሽጡ', en: 'Sell' };
const CONFIRM_DEL: Record<Language, string> = { am: 'ይጥፋ?', om: 'Haqamuu?', ti: 'ይጥፋእ?', en: 'Delete?' };

interface StockItemRowProps {
  lang: Language;
  role: UserRole;
  item: Product;
  onUpdate: (id: string, patch: { buyingCost: number; sellingPrice: number; stockQty: number }) => void;
  onDelete: (id: string) => void;
  onQueueToSell: (product: Product) => void;
}

export function StockItemRow({ lang, role, item, onUpdate, onDelete, onQueueToSell }: StockItemRowProps) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [cost, setCost] = useState(String(item.buyingCost));
  const [price, setPrice] = useState(String(item.sellingPrice));
  const [qty, setQty] = useState(String(item.stockQty));

  const unit = item.unit || 'pcs';
  const isDiscrete = unit === 'pcs' || unit === 'tasa';
  const isLow = item.stockQty <= item.minStockAlert;
  const unitLabel = UNIT_LABELS[lang][unit];
  const fLabels = EDIT_FIELDS[lang];
  const errCopy = ROW_ERR[lang];

  const handleCommit = () => {
    const c = roundMoney(Number(cost)), s = roundMoney(Number(price)), rawQ = Number(qty);
    if (cost === '' || price === '' || qty === '' || c <= 0 || s <= 0 || rawQ < 0) {
      setEditError(errCopy.req);
      return;
    }
    if (isDiscrete && !Number.isInteger(rawQ)) {
      setEditError(errCopy.int);
      return;
    }
    if (s <= c) { setEditError(errCopy.price); return; }
    const cleanQ = isDiscrete ? Math.floor(rawQ) : clampQty(rawQ);
    onUpdate(item.id, { buyingCost: c, sellingPrice: s, stockQty: cleanQ });
    setEditError(null);
    setEditing(false);
  };

  if (editing && role === 'owner') {
    return (
      <div className="rounded-2xl bg-white px-3 py-2.5 border border-sky-300 shadow-sm space-y-2">
        <p className="text-xs font-extrabold text-slate-900">{formatDisplayName(item.nameAm, lang)} ({unitLabel})</p>
        <div className="grid grid-cols-3 gap-1.5">
          <div>
            <span className="block text-[10px] font-bold text-slate-500 mb-0.5">{fLabels.cost}</span>
            <input type="number" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} className="w-full min-h-[36px] rounded-lg border border-slate-300 px-2 py-1 text-xs" />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-emerald-700 mb-0.5">{fLabels.sell}</span>
            <input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full min-h-[36px] rounded-lg border border-slate-300 px-2 py-1 text-xs font-bold" />
          </div>
          <div>
            <span className="block text-[10px] font-bold text-sky-700 mb-0.5">{fLabels.qty} ({unitLabel})</span>
            <input type="number" step={isDiscrete ? '1' : '0.25'} inputMode={isDiscrete ? 'numeric' : 'decimal'} value={qty} onChange={(e) => setQty(e.target.value)} className="w-full min-h-[36px] rounded-lg border-2 border-sky-500 px-2 py-1 text-xs font-extrabold" />
          </div>
        </div>
        {editError && <p className="text-[11px] font-bold text-rose-600">{editError}</p>}
        <div className="flex justify-end gap-1.5">
          <button type="button" onClick={() => { setEditing(false); setEditError(null); }} className="min-h-[34px] rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">✕</button>
          <button type="button" onClick={handleCommit} className="min-h-[34px] flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white"><Check className="h-3.5 w-3.5" /> OK</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl bg-white px-3 py-2.5 border border-slate-200 shadow-sm">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-bold text-slate-900 truncate">{formatDisplayName(item.nameAm, lang)}</p>
          {isLow && <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600" />}
        </div>
        <p className="text-[11px] text-slate-500 truncate">
          <strong className="text-emerald-700">{item.sellingPrice} ETB/{unitLabel}</strong>
          {role === 'owner' && ` · ${item.buyingCost}`} · <strong className={isLow ? 'text-rose-600' : 'text-slate-700'}>{item.stockQty} {unitLabel}</strong>
        </p>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {confirmDelete && role === 'owner' ? (
          <>
            <span className="text-[11px] font-extrabold text-rose-700">{CONFIRM_DEL[lang]}</span>
            <button type="button" onClick={() => onDelete(item.id)} className="min-h-[34px] rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-extrabold text-white">OK</button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="min-h-[34px] rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">✕</button>
          </>
        ) : (
          <>
            <button type="button" disabled={item.stockQty <= 0} onClick={() => onQueueToSell(item)} className="min-h-[36px] flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-extrabold text-white disabled:opacity-40 active:scale-95">
              <ShoppingBag className="h-3 w-3" /> {SELL_ACTION[lang]}
            </button>
            {role === 'owner' && (
              <>
                <button type="button" onClick={() => { setCost(String(item.buyingCost)); setPrice(String(item.sellingPrice)); setQty(String(item.stockQty)); setEditError(null); setEditing(true); }} aria-label="Edit" className="min-h-[36px] rounded-lg bg-sky-50 border border-sky-200 p-2 text-sky-800 active:scale-95"><Pencil className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => setConfirmDelete(true)} aria-label="Delete" className="min-h-[36px] rounded-lg bg-rose-50 border border-rose-200 p-2 text-rose-700 active:scale-95"><Trash2 className="h-3.5 w-3.5" /></button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
