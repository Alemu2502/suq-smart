'use client';

import React, { useState } from 'react';
import { Banknote, Smartphone, BookOpen, Delete, Lock } from 'lucide-react';
import { Language, PaymentMethod, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { addMoney, roundMoney } from '@/utils/money';

interface BirrKeypadProps {
  lang: Language;
  role?: UserRole;
  basketTotal: number;
  extraAdjustment: number;
  onAdjustExtra: (delta: number) => void;
  onCompleteSale: (amount: number, method: PaymentMethod) => void;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '.'];

const KEYPAD_COPY: Record<Language, { pressOp: string; pressEq: string; dubieBtn: string; bidrBtn: string }> = {
  am: { pressOp: 'መጀመሪያ + ወይም − ይጫኑ!', pressEq: 'መጀመሪያ = ይጫኑ!', dubieBtn: 'ዱቤ', bidrBtn: 'ብድር' },
  om: { pressOp: 'Dura + ykn − tuqi!', pressEq: 'Dura = tuqi!', dubieBtn: 'Liqii Meeshaa', bidrBtn: 'Liqii Maallaqaa' },
  ti: { pressOp: 'መጀመርታ + ወይ − ጠውቕ!', pressEq: 'መጀመርታ = ጠውቕ!', dubieBtn: 'ልቃሕ ኣቕሓ', bidrBtn: 'ልቃሕ ገንዘብ' },
  en: { pressOp: 'Press + or − first!', pressEq: 'Press = first!', dubieBtn: 'Credit', bidrBtn: 'Loan' },
};

export function BirrKeypad({ lang, role = 'owner', basketTotal, extraAdjustment, onAdjustExtra, onCompleteSale }: BirrKeypadProps) {
  const [raw, setRaw] = useState<string>('0');
  const [op, setOp] = useState<'+' | '-' | null>(null);
  const [hint, setHint] = useState<'none' | 'op' | 'eq'>('none');

  const copy = KEYPAD_COPY[lang];
  const typedNum = roundMoney(Number(raw) || 0);
  const hasBasket = basketTotal > 0 || extraAdjustment !== 0;
  const loanBlockedForHelper = !hasBasket && role !== 'owner';
  const grandTotal = hasBasket
    ? Math.max(0, addMoney(basketTotal, extraAdjustment))
    : typedNum;

  const append = (ch: string) => {
    if (hasBasket && op === null) { setHint('op'); return; }
    setHint('none');
    setRaw((prev) => (ch === '.' && prev.includes('.') ? prev : prev === '0' && ch !== '.' ? (ch === '00' ? '0' : ch) : prev.length >= 8 ? prev : prev + ch));
  };

  const applyOp = (nextOp: '+' | '-') => {
    setHint('none');
    if (op && typedNum > 0) onAdjustExtra(op === '+' ? typedNum : -typedNum);
    else if (!op && !hasBasket && typedNum > 0) onAdjustExtra(typedNum);
    setRaw('0');
    setOp(nextOp);
  };

  const commitEquals = () => {
    setHint('none');
    if (op && typedNum > 0) onAdjustExtra(op === '+' ? typedNum : -typedNum);
    setRaw('0');
    setOp(null);
  };

  const pay = (method: PaymentMethod) => {
    if (op !== null) { setHint('eq'); return; }
    if (grandTotal <= 0) return;
    onCompleteSale(grandTotal, method);
    setRaw('0');
    setOp(null);
    setHint('none');
  };

  return (
    <div className="space-y-2 rounded-2xl bg-white p-2.5 shadow-sm border border-slate-200">
      <div className="rounded-xl bg-slate-900 px-3 py-2 text-right text-white">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>{t(lang, 'total')}</span>
          {op && <span className="font-extrabold text-amber-400">{op} {raw} ETB (=)</span>}
        </div>
        <div className="text-2xl font-extrabold tracking-tight">{grandTotal.toLocaleString()} <span className="text-xs font-semibold text-emerald-400">ETB</span></div>
      </div>

      {hint !== 'none' && (
        <p className="text-center text-xs font-extrabold text-rose-600">
          {hint === 'op' ? copy.pressOp : copy.pressEq}
        </p>
      )}

      <div className="grid grid-cols-4 gap-1.5">
        <div className="col-span-3 grid grid-cols-3 gap-1.5">
          {DIGITS.map((d) => (
            <button key={d} type="button" onClick={() => append(d)} className="h-11 rounded-xl bg-slate-100 text-base font-bold text-slate-900 active:scale-95 active:bg-slate-200">{d}</button>
          ))}
        </div>
        <div className="flex flex-col gap-1.5">
          <button type="button" onClick={() => { setHint('none'); setRaw((p) => (p.length <= 1 ? '0' : p.slice(0, -1))); }} aria-label="Backspace" className="h-11 flex items-center justify-center rounded-xl bg-rose-50 text-rose-600 active:scale-95"><Delete className="h-5 w-5" /></button>
          <button type="button" onClick={() => applyOp('+')} className={`h-11 rounded-xl text-lg font-extrabold active:scale-95 ${op === '+' ? 'bg-emerald-600 text-white' : hint === 'op' ? 'bg-emerald-100 text-emerald-800 ring-2 ring-emerald-500' : 'bg-emerald-50 text-emerald-700'}`}>+</button>
          <button type="button" onClick={() => applyOp('-')} className={`h-11 rounded-xl text-lg font-extrabold active:scale-95 ${op === '-' ? 'bg-amber-600 text-white' : hint === 'op' ? 'bg-amber-100 text-amber-800 ring-2 ring-amber-500' : 'bg-amber-50 text-amber-700'}`}>−</button>
          <button type="button" onClick={commitEquals} className={`h-11 rounded-xl text-lg font-extrabold text-white active:scale-95 ${hint === 'eq' ? 'bg-rose-600 ring-2 ring-rose-400' : 'bg-slate-800'}`}>=</button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 pt-0.5">
        <button type="button" onClick={() => pay('cash')} className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl bg-emerald-600 py-2 text-white font-bold text-[11px] active:scale-95"><Banknote className="h-4 w-4" /><span className="truncate max-w-full px-1">{t(lang, 'cash')}</span></button>
        <button type="button" onClick={() => pay('telebirr')} className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl bg-sky-600 py-2 text-white font-bold text-[11px] active:scale-95"><Smartphone className="h-4 w-4" /><span className="truncate max-w-full px-1">{t(lang, 'telebirrBank')}</span></button>
        <button type="button" disabled={loanBlockedForHelper} onClick={() => pay('credit')} className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-white font-bold text-[11px] active:scale-95 disabled:opacity-40 ${hasBasket ? 'bg-amber-600' : 'bg-sky-700'}`}>{loanBlockedForHelper ? <Lock className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}<span className="truncate max-w-full px-1">{hasBasket ? copy.dubieBtn : copy.bidrBtn}</span></button>
      </div>
    </div>
  );
}
