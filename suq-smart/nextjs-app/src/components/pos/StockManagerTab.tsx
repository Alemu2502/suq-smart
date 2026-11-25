'use client';

import React, { useState } from 'react';
import { Search, Sparkles, PackagePlus, AlertTriangle, RefreshCw, X } from 'lucide-react';
import { Language, Product, ProductUnit, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName, matchesBilingual } from '@/utils/ethiopicScript';
import { StockItemRow, UNIT_LABELS } from './StockItemRow';
import { BarcodeScanButton } from './BarcodeScanButton';

interface StockManagerTabProps {
  lang: Language;
  role: UserRole;
  products: Product[];
  onAddProduct: (item: Omit<Product, 'id' | 'shopId' | 'updatedAt'>) => void;
  onUpdateProduct: (id: string, patch: { buyingCost: number; sellingPrice: number; stockQty: number }) => void;
  onDeleteProduct: (id: string) => void;
  onQueueToSell: (product: Product) => void;
  onOpenAiScanner: () => void;
}

const DUP_LABEL: Record<Language, { badge: string; btn: string }> = {
  am: { badge: 'ይህ ምርት ቀድሞ ተመዝግቧል — ዋጋና ብዛት ያስተካክሉ፡', btn: 'ነባሩን ምርት አዘምን' },
  om: { badge: 'Meeshaan kun duraan galmaaʼeera — gatii fi baayʼina haaromsi:', btn: 'Meeshaa Duraa Haaromsi' },
  ti: { badge: 'እዚ ኣቕሓ ቅድሚ ሕጂ ተመዝጊቡ እዩ — ዋጋን ብዝሕን ኣመሓይሹ፡', btn: 'ነባር ኣቕሓ ኣሐድስ' },
  en: { badge: 'Product already exists in stock — update its prices or quantity:', btn: 'Update Existing Product' },
};

export function StockManagerTab({ lang, role, products, onAddProduct, onUpdateProduct, onDeleteProduct, onQueueToSell, onOpenAiScanner }: StockManagerTabProps) {
  const [query, setQuery] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [nameAm, setNameAm] = useState('');
  const [unit, setUnit] = useState<ProductUnit>('pcs');
  const [barcode, setBarcode] = useState('');
  const [cost, setCost] = useState('');
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);

  const units = UNIT_LABELS[lang];
  const dupCopy = DUP_LABEL[lang];
  const isDiscrete = unit === 'pcs' || unit === 'tasa';
  const lowCount = products.filter((p) => p.stockQty <= p.minStockAlert).length;

  const existingMatch = products.find(
    (p) =>
      (nameAm.trim() !== '' && p.nameAm.trim().toLowerCase() === nameAm.trim().toLowerCase()) ||
      (barcode.trim() !== '' && p.barcode && p.barcode.trim() === barcode.trim())
  );

  const filtered = products.filter((p) => {
    if (onlyLowStock && p.stockQty > p.minStockAlert) return false;
    return matchesBilingual(p.nameAm, query) || (p.barcode && p.barcode.includes(query.trim()));
  });

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    const c = Number(cost), s = Number(price), rawQ = Number(qty);
    if (!nameAm.trim() || cost === '' || price === '' || qty === '' || c <= 0 || s <= 0 || rawQ < 0) {
      setFormErr(lang === 'am' ? 'ስም፣ መግዣ፣ መሸጫ እና ብዛት መሞላት አለባቸው።' : 'All fields except barcode are required.');
      return;
    }
    if (isDiscrete && !Number.isInteger(rawQ)) {
      setFormErr(lang === 'am' ? `${units[unit]} በሙሉ ቁጥር ብቻ መሆን አለበት (ለምሳሌ 10)።` : `${units[unit]} must be a whole number.`);
      return;
    }
    if (s <= c) { setFormErr(lang === 'am' ? 'መሸጫ ዋጋ ከመግዣ ዋጋ መብለጥ አለበት።' : 'Selling price must exceed buying cost.'); return; }

    const cleanQ = isDiscrete ? Math.floor(rawQ) : Math.round(rawQ * 100) / 100;
    if (existingMatch) onUpdateProduct(existingMatch.id, { buyingCost: c, sellingPrice: s, stockQty: cleanQ });
    else onAddProduct({ nameAm: nameAm.trim(), unit, barcode: barcode.trim() || undefined, buyingCost: c, sellingPrice: s, stockQty: cleanQ, minStockAlert: 5 });
    setNameAm(''); setUnit('pcs'); setBarcode(''); setCost(''); setPrice(''); setQty(''); setFormErr(null); setShowAdd(false);
  };

  return (
    <div className="space-y-2.5 pb-4">
      <div className="sticky top-0 z-10 bg-slate-100 pb-2 space-y-2">
        {role === 'owner' && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { setShowAdd((v) => !v); setFormErr(null); }} className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white shadow-sm active:scale-95">
              <PackagePlus className="h-4 w-4" /> {t(lang, 'addItem')}
            </button>
            <button type="button" onClick={onOpenAiScanner} className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-extrabold text-white shadow-sm active:scale-95">
              <Sparkles className="h-4 w-4 text-amber-400" /> {t(lang, 'scanNotebook')}
            </button>
          </div>
        )}

        {showAdd && role === 'owner' && (
          <form onSubmit={handleSaveItem} className="space-y-2 rounded-2xl bg-white p-3 border border-slate-200 shadow-sm">
            <div className="flex gap-1.5">
              <input type="text" required placeholder={`${t(lang, 'itemNamePh')} *`} value={nameAm} onChange={(e) => setNameAm(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              <select aria-label="Unit" value={unit} onChange={(e) => setUnit(e.target.value as ProductUnit)} className="shrink-0 rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-extrabold text-slate-800">
                <option value="pcs">{units.pcs}</option><option value="kg">{units.kg}</option><option value="liter">{units.liter}</option><option value="tasa">{units.tasa}</option>
              </select>
            </div>
            {existingMatch && (
              <div className="rounded-xl bg-amber-50 border border-amber-300 p-2 text-xs space-y-1">
                <p className="font-bold text-amber-900">{dupCopy.badge}</p>
                <button type="button" onClick={() => { setCost(String(existingMatch.buyingCost)); setPrice(String(existingMatch.sellingPrice)); setQty(String(existingMatch.stockQty)); }} className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-extrabold text-white">
                  <RefreshCw className="h-3 w-3" /> {formatDisplayName(existingMatch.nameAm, lang)} ({existingMatch.stockQty} {units[existingMatch.unit || 'pcs']})
                </button>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <input type="number" step="0.01" required placeholder={`${t(lang, 'costPh')} *`} value={cost} onChange={(e) => setCost(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-2 text-sm" />
              <input type="number" step="0.01" required placeholder={`${t(lang, 'sellPh')} *`} value={price} onChange={(e) => setPrice(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-bold" />
              <input type="number" step={isDiscrete ? '1' : '0.25'} inputMode={isDiscrete ? 'numeric' : 'decimal'} required placeholder={`${t(lang, 'qtyPh')} *`} value={qty} onChange={(e) => setQty(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-2 text-sm" />
            </div>
            <div className="flex gap-1.5">
              <input type="text" placeholder={t(lang, 'barcodePh')} value={barcode} onChange={(e) => setBarcode(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-600" />
              <BarcodeScanButton onDetected={setBarcode} />
            </div>
            {formErr && <p className="text-xs font-bold text-rose-600">{formErr}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => { setShowAdd(false); setFormErr(null); }} className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-600">✕</button>
              <button type="submit" className="flex-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white">{existingMatch ? dupCopy.btn : t(lang, 'saveProduct')}</button>
            </div>
          </form>
        )}

        <div className="flex gap-1.5">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input type="text" enterKeyHint="search" placeholder={t(lang, 'searchStockPh')} value={query} onChange={(e) => setQuery(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm" />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-2.5 top-2.5 rounded-full bg-slate-200 p-0.5 text-slate-600"><X className="h-3.5 w-3.5" /></button>}
          </div>
          <BarcodeScanButton onDetected={setQuery} />
          <button type="button" onClick={() => setOnlyLowStock((v) => !v)} className={`shrink-0 flex items-center gap-1 rounded-xl px-2.5 text-xs font-extrabold border ${onlyLowStock ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-rose-600 border-slate-200'}`}>
            <AlertTriangle className="h-3.5 w-3.5" /> {lowCount}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        {filtered.map((item) => (
          <StockItemRow key={item.id} lang={lang} role={role} item={item} onUpdate={onUpdateProduct} onDelete={onDeleteProduct} onQueueToSell={onQueueToSell} />
        ))}
      </div>
    </div>
  );
}
