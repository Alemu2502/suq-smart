'use client';

import React, { useState } from 'react';
import { Receipt, PlusCircle, Trash2 } from 'lucide-react';
import { ExpenseEntry, Language, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { roundMoney } from '@/utils/money';

interface ExpenseBoxProps {
  lang: Language;
  role: UserRole;
  expenses: ExpenseEntry[];
  onAddExpense: (label: string, amount: number) => void;
  onDeleteExpense?: (id: string) => void;
}

const EXP_TITLE: Record<Language, string> = { am: 'ወጪዎች', om: 'Baasiiwwan', ti: 'ወጻኢታት', en: 'Expenses' };

export function ExpenseBox({ lang, role, expenses, onAddExpense, onDeleteExpense }: ExpenseBoxProps) {
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const deleteCopy: Record<Language, { confirm: string; yes: string; cancel: string }> = {
    am: { confirm: 'ይህን ወጪ ማጥፋት ይፈልጋሉ?', yes: 'አጥፋ', cancel: 'ይቅር' },
    om: { confirm: 'Baasii kana haquu barbaaddaa?', yes: 'Haqi', cancel: 'Dhiisi' },
    ti: { confirm: 'እዚ ወጻኢ ክትስርዞ ትደሊ?', yes: 'ስርዝ', cancel: 'ሰርዝ' },
    en: { confirm: 'Delete this expense?', yes: 'Delete', cancel: 'Cancel' },
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const num = roundMoney(Number(amount) || 0);
    if (!label.trim() || num <= 0) return;
    onAddExpense(label.trim(), num);
    setLabel('');
    setAmount('');
  };

  return (
    <form onSubmit={handleSave} className="space-y-1.5 rounded-2xl bg-white p-2.5 border border-slate-200">
      <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
        <Receipt className="h-4 w-4 text-rose-600" /> {EXP_TITLE[lang]} ({expenses.length})
      </p>
      <div className="flex gap-1.5">
        <input type="text" placeholder={t(lang, 'expenseReasonPh')} value={label} onChange={(e) => setLabel(e.target.value)} className="min-w-0 flex-1 min-h-[38px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs" />
        <input type="number" step="0.01" min="0" placeholder="ETB" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-20 min-h-[38px] rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold" />
        <button type="submit" aria-label="Add Expense" className="min-h-[38px] rounded-xl bg-rose-600 px-3 text-white active:scale-95"><PlusCircle className="h-4 w-4" /></button>
      </div>
      {expenses.length > 0 && (
        <div className="max-h-24 overflow-y-auto space-y-1 pt-1 border-t border-slate-100">
          {expenses.map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-700 font-semibold truncate flex-1">{e.label}</span>
              <span className="font-extrabold text-rose-600 shrink-0">{e.amount.toLocaleString()} ETB</span>
              {role === 'owner' && onDeleteExpense && (
                confirmDeleteId === e.id ? (
                  <span className="flex shrink-0 items-center gap-1">
                    <span className="max-w-[90px] truncate text-[10px] font-semibold text-rose-700">{deleteCopy[lang].confirm}</span>
                    <button type="button" onClick={() => { onDeleteExpense(e.id); setConfirmDeleteId(null); }} className="min-h-[30px] rounded-lg bg-rose-600 px-2 py-1 text-[10px] font-extrabold text-white">{deleteCopy[lang].yes}</button>
                    <button type="button" onClick={() => setConfirmDeleteId(null)} className="min-h-[30px] rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">{deleteCopy[lang].cancel}</button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirmDeleteId(e.id)} aria-label="Delete Expense" className="p-1 text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                )
              )}
            </div>
          ))}
        </div>
      )}
    </form>
  );
}
