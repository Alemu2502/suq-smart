// 'use client';

// import React, { useEffect, useRef, useState } from 'react';
// import { Package, TrendingUp, Search, X } from 'lucide-react';
// import { CreditEntry, Customer, Language, PaymentMethod, Product, Sale, UserRole } from '@/types/pos';
// import { t } from '@/i18n/translations';
// import { formatDisplayName, matchesBilingual } from '@/utils/ethiopicScript';
// import { addisDateKey } from '@/utils/ethiopianDate';
// import { addMoney, mulMoney, subMoney, sumMoney } from '@/utils/money';
// import { DigitalMeta } from '@/utils/usePosStore';
// import { BirrKeypad } from './BirrKeypad';
// import { DigitalVerifyDrawer } from './DigitalVerifyDrawer';
// import { CreditAssignDrawer } from './CreditAssignDrawer';
// import { SellBasketBox } from './SellBasketBox';
// import { UNIT_LABELS } from './StockItemRow';

// export interface CartLine { product: Product; qty: number; }

// interface SellWorkspaceProps {
//   lang: Language; role: UserRole; products: Product[]; cart: CartLine[];
//   onAddToCart: (product: Product) => void; onAdjustCartQty: (id: string, delta: number) => void;
//   onSetCartQty: (id: string, exactQty: number) => void; onClearCart: () => void;
//   customers: Customer[]; sales: Sale[];
//   onCompleteSale: (amount: number, method: PaymentMethod, productId?: string, qtySold?: number, customerId?: string, digitalMeta?: DigitalMeta) => void;
//   onAssignCreditSale: (amount: number, customerId: string | null, newCustomer?: { name: string; phone: string }, entries?: Omit<CreditEntry, 'id' | 'createdAt'>[]) => void;
// }

// const BASKET_COPY: Record<Language, { title: string; subtotal: string; looseItem: string; bidrLoan: string; discount: string; clear: string }> = {
//   am: { title: 'የተመረጡ ዕቃዎች', subtotal: 'የዕቃዎች ድምር', looseItem: 'ተጨማሪ ዕቃ (ያልተመዘገበ)', bidrLoan: 'ጥሬ ብር ብድር', discount: 'ቅናሽ / ተቀናሽ', clear: 'አጽዳ' },
//   om: { title: 'Meeshaalee Filataman', subtotal: 'Idaʼama Meeshaa', looseItem: 'Meeshaa Dabalataa', bidrLoan: 'Liqii Callaa', discount: 'Hirʼina Gatii', clear: 'Haqi' },
//   ti: { title: 'ዝተመርጹ ኣቑሑት', subtotal: 'ድምር ኣቑሑት', looseItem: 'ተወሳኺ ኣቕሓ (ዘይተመዝገበ)', bidrLoan: 'ልቃሕ ጥረ ገንዘብ', discount: 'ቅናሽ ዋጋ', clear: 'ኣጽሪ' },
//   en: { title: 'Selected Items', subtotal: 'Items Total', looseItem: 'Extra / Unlisted Item', bidrLoan: 'Cash Loan', discount: 'Discount / Minus', clear: 'Clear' },
// };

// export function SellWorkspace({
//   lang, role, products, cart, onAddToCart, onAdjustCartQty, onSetCartQty,
//   onClearCart, customers, sales, onCompleteSale, onAssignCreditSale,
// }: SellWorkspaceProps) {
//   const [itemQuery, setItemQuery] = useState('');
//   const [searchFocused, setSearchFocused] = useState(false);
//   const [extraAdjustment, setExtraAdjustment] = useState<number>(0);
//   const [pendingDigital, setPendingDigital] = useState<number | null>(null);
//   const [pendingCredit, setPendingCredit] = useState<number | null>(null);
//   const drawerRef = useRef<HTMLDivElement>(null);

//   useEffect(() => {
//     if (pendingDigital !== null || pendingCredit !== null) {
//       setTimeout(() => drawerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
//     }
//   }, [pendingDigital, pendingCredit]);

//   const copy = BASKET_COPY[lang];
//   const units = UNIT_LABELS[lang];
//   const todayStr = addisDateKey(new Date());
//   const todayCompleted = sales.filter((s) => s.status === 'completed' && addisDateKey(s.createdAt) === todayStr);
//   const todayTotal = sumMoney(todayCompleted.map((s) => s.totalAmount));
//   const todayProfit = sumMoney(todayCompleted.map((s) => s.totalProfit));
//   const basketTotal = sumMoney(cart.map((l) => mulMoney(l.product.sellingPrice, l.qty)));
//   const hasBasket = cart.length > 0 || extraAdjustment !== 0;

//   const q = itemQuery.trim();
//   const visibleProducts = q ? products.filter((p) => matchesBilingual(p.nameAm, q) || (p.barcode && p.barcode.includes(q))).slice(0, 12) : products.slice(0, 8);
//   const compactTop = searchFocused || q.length > 0;

//   const finalizeSale = (grandTotal: number, method: PaymentMethod, digitalMeta?: DigitalMeta) => {
//     if (cart.length > 0) {
//       cart.forEach((line) => onCompleteSale(mulMoney(line.product.sellingPrice, line.qty), method, line.product.id, line.qty, undefined, digitalMeta));
//       const loose = subMoney(grandTotal, basketTotal);
//       if (loose > 0) onCompleteSale(loose, method, undefined, 1, undefined, digitalMeta);
//     } else {
//       onCompleteSale(grandTotal, method, undefined, 1, undefined, digitalMeta);
//     }
//     onClearCart();
//     setExtraAdjustment(0);
//     setItemQuery('');
//   };

//   const handleCreditConfirm = (id: string | null, nc?: { name: string; phone: string }, reason?: string) => {
//     if (pendingCredit === null) return;
//     if (!hasBasket) {
//       if (role !== 'owner') {
//         setPendingCredit(null);
//         return;
//       }
//       const loanLabel = reason ? `${copy.bidrLoan} (${reason})` : copy.bidrLoan;
//       onAssignCreditSale(pendingCredit, id, nc, [{ itemName: loanLabel, qty: 1, unitPrice: pendingCredit, total: pendingCredit, entryType: 'bidr' }]);
//     } else {
//       const entries: Omit<CreditEntry, 'id' | 'createdAt'>[] = cart.map((l) => ({
//         itemName: l.product.nameAm, qty: l.qty, unitPrice: l.product.sellingPrice, total: mulMoney(l.product.sellingPrice, l.qty), entryType: 'dubie',
//       }));
//       const loose = subMoney(pendingCredit, basketTotal);
//       if (loose !== 0) entries.push({ itemName: loose > 0 ? copy.looseItem : copy.discount, qty: 1, unitPrice: loose, total: loose, entryType: 'dubie' });
//       onAssignCreditSale(pendingCredit, id, nc, entries);
//     }
//     onClearCart();
//     setExtraAdjustment(0);
//     setPendingCredit(null);
//     setItemQuery('');
//   };

//   return (
//     <div className="space-y-2 pb-2">
//       {!compactTop && (
//         <div className={`grid ${role === 'owner' ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
//           <div className="rounded-2xl bg-white p-2.5 border border-slate-200 shadow-sm"><p className="text-[11px] font-medium text-slate-500">{t(lang, 'todaySales')}</p><p className="text-base font-extrabold text-slate-900">{todayTotal.toLocaleString()} ETB</p></div>
//           {role === 'owner' && <div className="rounded-2xl bg-emerald-50 p-2.5 border border-emerald-200 shadow-sm"><p className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700"><TrendingUp className="h-3 w-3" /> {t(lang, 'netProfit')}</p><p className="text-base font-extrabold text-emerald-800">{todayProfit.toLocaleString()} ETB</p></div>}
//         </div>
//       )}

//       {products.length > 0 && (
//         <div className="sticky top-0 z-10 bg-slate-100 py-1 space-y-1.5">
//           {products.length > 4 && (
//             <div className="relative">
//               <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
//               <input type="text" enterKeyHint="search" placeholder={t(lang, 'searchStockPh')} value={itemQuery} onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)} onChange={(e) => setItemQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} className="w-full min-h-[38px] rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-8 text-xs" />
//               {itemQuery && <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setItemQuery('')} aria-label="Clear item search" className="absolute right-2 top-2 rounded-full bg-slate-200 p-1 text-slate-600"><X className="h-3 w-3" /></button>}
//             </div>
//           )}
//           <div className="flex gap-1.5 overflow-x-auto pb-0.5">
//             {visibleProducts.map((item) => (
//               <button key={item.id} type="button" disabled={item.stockQty <= 0} onMouseDown={(e) => e.preventDefault()} onClick={() => onAddToCart(item)} className="shrink-0 min-h-[44px] flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left shadow-sm active:scale-95 disabled:opacity-40">
//                 <Package className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
//                 <div><p className="text-[11px] font-bold text-slate-900">{formatDisplayName(item.nameAm, lang)}</p><p className="text-[10px] font-extrabold text-emerald-700">{item.sellingPrice} ETB · {item.stockQty} {units[item.unit || 'pcs']}</p></div>
//               </button>
//             ))}
//           </div>
//         </div>
//       )}

//       <SellBasketBox lang={lang} cart={cart} basketTotal={basketTotal} extraAdjustment={extraAdjustment} copy={copy} onAdjustCartQty={onAdjustCartQty} onSetCartQty={onSetCartQty} onClearAll={() => { onClearCart(); setExtraAdjustment(0); }} onClearExtra={() => setExtraAdjustment(0)} />

//       <div ref={drawerRef}>
//         {pendingDigital !== null && (
//           <DigitalVerifyDrawer
//             lang={lang}
//             role={role}
//             amount={pendingDigital}
//             onSuccess={(provider, ref, verifyMode) => {
//               finalizeSale(pendingDigital, 'telebirr', { provider, ref, verifyMode });
//               setPendingDigital(null);
//             }}
//             onCancel={() => setPendingDigital(null)}
//           />
//         )}
//         {pendingCredit !== null && <CreditAssignDrawer lang={lang} amount={pendingCredit} mode={hasBasket ? 'dubie' : 'bidr'} customers={customers} onAssign={handleCreditConfirm} onCancel={() => setPendingCredit(null)} />}
//       </div>

//       <BirrKeypad lang={lang} role={role} basketTotal={basketTotal} extraAdjustment={extraAdjustment} onAdjustExtra={(d) => setExtraAdjustment((prev) => addMoney(prev, d))} onCompleteSale={(g, m) => { if (m === 'telebirr') { setPendingDigital(g); return; } if (m === 'credit') { if (!hasBasket && role !== 'owner') return; setPendingCredit(g); return; } finalizeSale(g, m); }} />
//     </div>
//   );
// }



'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Package, TrendingUp, Search, X } from 'lucide-react';
import { CreditEntry, Customer, Language, PaymentMethod, Product, Sale, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName, matchesBilingual } from '@/utils/ethiopicScript';
import { addisDateKey } from '@/utils/ethiopianDate';
import { addMoney, mulMoney, subMoney, sumMoney } from '@/utils/money';
import { DigitalMeta } from '@/utils/usePosStore';
import { BirrKeypad } from './BirrKeypad';
import { DigitalVerifyDrawer } from './DigitalVerifyDrawer';
import { CreditAssignDrawer } from './CreditAssignDrawer';
import { SellBasketBox } from './SellBasketBox';
import { UNIT_LABELS } from './StockItemRow';

export interface CartLine { product: Product; qty: number; }

interface SellWorkspaceProps {
  lang: Language; role: UserRole; products: Product[]; cart: CartLine[];
  onAddToCart: (product: Product) => void; onAdjustCartQty: (id: string, delta: number) => void;
  onSetCartQty: (id: string, exactQty: number) => void; onClearCart: () => void;
  customers: Customer[]; sales: Sale[];
  onCompleteSale: (amount: number, method: PaymentMethod, productId?: string, qtySold?: number, customerId?: string, digitalMeta?: DigitalMeta) => void;
  onAssignCreditSale: (amount: number, customerId: string | null, newCustomer?: { name: string; phone: string }, entries?: Omit<CreditEntry, 'id' | 'createdAt'>[]) => void;
}

const BASKET_COPY: Record<Language, { title: string; subtotal: string; looseItem: string; bidrLoan: string; discount: string; clear: string }> = {
  am: { title: 'የተመረጡ ዕቃዎች', subtotal: 'የዕቃዎች ድምር', looseItem: 'ተጨማሪ ዕቃ (ያልተመዘገበ)', bidrLoan: 'ጥሬ ብር ብድር', discount: 'ቅናሽ / ተቀናሽ', clear: 'አጽዳ' },
  om: { title: 'Meeshaalee Filataman', subtotal: 'Idaʼama Meeshaa', looseItem: 'Meeshaa Dabalataa', bidrLoan: 'Liqii Callaa', discount: 'Hirʼina Gatii', clear: 'Haqi' },
  ti: { title: 'ዝተመርጹ ኣቑሑት', subtotal: 'ድምር ኣቑሑት', looseItem: 'ተወሳኺ ኣቕሓ (ዘይተመዝገበ)', bidrLoan: 'ልቃሕ ጥረ ገንዘብ', discount: 'ቅናሽ ዋጋ', clear: 'ኣጽሪ' },
  en: { title: 'Selected Items', subtotal: 'Items Total', looseItem: 'Extra / Unlisted Item', bidrLoan: 'Cash Loan', discount: 'Discount / Minus', clear: 'Clear' },
};

export function SellWorkspace({
  lang, role, products, cart, onAddToCart, onAdjustCartQty, onSetCartQty,
  onClearCart, customers, sales, onCompleteSale, onAssignCreditSale,
}: SellWorkspaceProps) {
  const [itemQuery, setItemQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [extraAdjustment, setExtraAdjustment] = useState<number>(0);
  const [pendingDigital, setPendingDigital] = useState<number | null>(null);
  const [pendingCredit, setPendingCredit] = useState<number | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (pendingDigital !== null || pendingCredit !== null) {
      setTimeout(() => drawerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
    }
  }, [pendingDigital, pendingCredit]);

  const copy = BASKET_COPY[lang];
  const units = UNIT_LABELS[lang];
  const todayStr = addisDateKey(new Date());
  const todayCompleted = sales.filter((s) => s.status === 'completed' && addisDateKey(s.createdAt) === todayStr);
  const todayTotal = sumMoney(todayCompleted.map((s) => s.totalAmount));
  const todayProfit = sumMoney(todayCompleted.map((s) => s.totalProfit));
  const basketTotal = sumMoney(cart.map((l) => mulMoney(l.product.sellingPrice, l.qty)));
  const hasBasket = cart.length > 0 || extraAdjustment !== 0;

  const q = itemQuery.trim();
  const visibleProducts = q ? products.filter((p) => matchesBilingual(p.nameAm, q) || (p.barcode && p.barcode.includes(q))).slice(0, 12) : products.slice(0, 8);
  const compactTop = searchFocused || q.length > 0;

  const finalizeSale = (grandTotal: number, method: PaymentMethod, digitalMeta?: DigitalMeta) => {
    if (cart.length > 0) {
      cart.forEach((line) => onCompleteSale(mulMoney(line.product.sellingPrice, line.qty), method, line.product.id, line.qty, undefined, digitalMeta));
      const loose = subMoney(grandTotal, basketTotal);
      if (loose > 0) onCompleteSale(loose, method, undefined, 1, undefined, digitalMeta);
    } else {
      onCompleteSale(grandTotal, method, undefined, 1, undefined, digitalMeta);
    }
    onClearCart();
    setExtraAdjustment(0);
    setItemQuery('');
  };

  const handleCreditConfirm = (id: string | null, nc?: { name: string; phone: string }, reason?: string) => {
    if (pendingCredit === null) return;
    if (!hasBasket) {
      if (role !== 'owner') {
        setPendingCredit(null);
        return;
      }
      const loanLabel = reason ? `${copy.bidrLoan} (${reason})` : copy.bidrLoan;
      onAssignCreditSale(pendingCredit, id, nc, [{ itemName: loanLabel, qty: 1, unitPrice: pendingCredit, total: pendingCredit, entryType: 'bidr' }]);
    } else {
      const entries: Omit<CreditEntry, 'id' | 'createdAt'>[] = cart.map((l) => ({
        itemName: l.product.nameAm, qty: l.qty, unitPrice: l.product.sellingPrice, total: mulMoney(l.product.sellingPrice, l.qty), entryType: 'dubie',
      }));
      const loose = subMoney(pendingCredit, basketTotal);
      if (loose !== 0) entries.push({ itemName: loose > 0 ? copy.looseItem : copy.discount, qty: 1, unitPrice: loose, total: loose, entryType: 'dubie' });
      onAssignCreditSale(pendingCredit, id, nc, entries);
    }
    onClearCart();
    setExtraAdjustment(0);
    setPendingCredit(null);
    setItemQuery('');
  };

  return (
    <div className="space-y-2 pb-2">
      {!compactTop && (
        <div className={`grid ${role === 'owner' ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
          <div className="rounded-2xl bg-white p-2.5 border border-slate-200 shadow-sm"><p className="text-[11px] font-medium text-slate-500">{t(lang, 'todaySales')}</p><p className="text-base font-extrabold text-slate-900">{todayTotal.toLocaleString()} ETB</p></div>
          {role === 'owner' && <div className="rounded-2xl bg-emerald-50 p-2.5 border border-emerald-200 shadow-sm"><p className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700"><TrendingUp className="h-3 w-3" /> {t(lang, 'netProfit')}</p><p className="text-base font-extrabold text-emerald-800">{todayProfit.toLocaleString()} ETB</p></div>}
        </div>
      )}

      {products.length > 0 && (
        <div className="sticky top-0 z-10 bg-slate-100 py-1 space-y-1.5">
          {products.length > 4 && (
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input type="text" enterKeyHint="search" placeholder={t(lang, 'searchStockPh')} value={itemQuery} onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)} onChange={(e) => setItemQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} className="w-full min-h-[38px] rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-8 text-xs" />
              {itemQuery && <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setItemQuery('')} aria-label="Clear item search" className="absolute right-2 top-2 rounded-full bg-slate-200 p-1 text-slate-600"><X className="h-3 w-3" /></button>}
            </div>
          )}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {visibleProducts.map((item) => (
              <button key={item.id} type="button" disabled={item.stockQty <= 0} onMouseDown={(e) => e.preventDefault()} onClick={() => onAddToCart(item)} className="shrink-0 min-h-[44px] flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left shadow-sm active:scale-95 disabled:opacity-40">
                <Package className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <div><p className="text-[11px] font-bold text-slate-900">{formatDisplayName(item.nameAm, lang)}</p><p className="text-[10px] font-extrabold text-emerald-700">{item.sellingPrice} ETB · {item.stockQty} {units[item.unit || 'pcs']}</p></div>
              </button>
            ))}
          </div>
        </div>
      )}

      <SellBasketBox lang={lang} cart={cart} basketTotal={basketTotal} extraAdjustment={extraAdjustment} copy={copy} onAdjustCartQty={onAdjustCartQty} onSetCartQty={onSetCartQty} onClearAll={() => { onClearCart(); setExtraAdjustment(0); }} onClearExtra={() => setExtraAdjustment(0)} />

      <div ref={drawerRef}>
        {pendingDigital !== null && (
          <DigitalVerifyDrawer
            lang={lang}
            role={role}
            amount={pendingDigital}
            onSuccess={(provider, ref, verifyMode, paidAmount, remainingDebt) => {
              const settledDigital = paidAmount ?? pendingDigital;
              finalizeSale(settledDigital, 'telebirr', { provider, ref, verifyMode });
              setPendingDigital(null);
              if (remainingDebt && remainingDebt > 0) {
                setPendingCredit(remainingDebt);
              }
            }}
            onCancel={() => setPendingDigital(null)}
          />
        )}
        {pendingCredit !== null && <CreditAssignDrawer lang={lang} amount={pendingCredit} mode={hasBasket ? 'dubie' : 'bidr'} customers={customers} onAssign={handleCreditConfirm} onCancel={() => setPendingCredit(null)} />}
      </div>

      <BirrKeypad lang={lang} role={role} basketTotal={basketTotal} extraAdjustment={extraAdjustment} onAdjustExtra={(d) => setExtraAdjustment((prev) => addMoney(prev, d))} onCompleteSale={(g, m) => { if (m === 'telebirr') { setPendingDigital(g); return; } if (m === 'credit') { if (!hasBasket && role !== 'owner') return; setPendingCredit(g); return; } finalizeSale(g, m); }} />
    </div>
  );
}
