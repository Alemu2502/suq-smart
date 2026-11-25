// 'use client';

// import React, { useState } from 'react';
// import { Receipt, PlusCircle, Trash2 } from 'lucide-react';
// import { Language, UserRole } from '@/types/pos';
// import { t } from '@/i18n/translations';

// export type ExpenseEntry = { id: string; label: string; amount: number; createdAt: string };

// interface ExpenseBoxProps {
//   lang: Language;
//   role: UserRole;
//   expenses: ExpenseEntry[];
//   onAddExpense: (label: string, amount: number) => void;
//   onDeleteExpense?: (id: string) => void;
// }

// export function ExpenseBox({ lang, role, expenses, onAddExpense, onDeleteExpense }: ExpenseBoxProps) {
//   const [label, setLabel] = useState('');
//   const [amount, setAmount] = useState('');

//   const handleSave = (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!label.trim() || Number(amount) <= 0) return;
//     onAddExpense(label.trim(), Number(amount));
//     setLabel('');
//     setAmount('');
//   };

//   return (
//     <form onSubmit={handleSave} className="space-y-1.5 rounded-2xl bg-white p-2.5 border border-slate-200">
//       <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
//         <Receipt className="h-4 w-4 text-rose-600" /> {t(lang, 'dailyExpenses')} ({expenses.length})
//       </p>
//       <div className="flex gap-1.5">
//         <input type="text" placeholder={t(lang, 'expenseReasonPh')} value={label} onChange={(e) => setLabel(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs" />
//         <input type="number" placeholder="ETB" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-20 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold" />
//         <button type="submit" aria-label="Add Expense" className="rounded-xl bg-rose-600 px-3 text-white active:scale-95"><PlusCircle className="h-4 w-4" /></button>
//       </div>
//       {expenses.length > 0 && (
//         <div className="max-h-24 overflow-y-auto space-y-1 pt-1 border-t border-slate-100">
//           {expenses.map((e) => (
//             <div key={e.id} className="flex items-center justify-between gap-2 text-xs">
//               <span className="text-slate-700 font-semibold truncate flex-1">{e.label}</span>
//               <span className="font-extrabold text-rose-600 shrink-0">{e.amount.toLocaleString()} ETB</span>
//               {role === 'owner' && onDeleteExpense && (
//                 <button type="button" onClick={() => onDeleteExpense(e.id)} aria-label="Delete Expense" className="text-slate-400 hover:text-rose-600"><Trash2 className="h-3 w-3" /></button>
//               )}
//             </div>
//           ))}
//         </div>
//       )}
//     </form>
//   );
// }

'use client';

import React, { useState } from 'react';
import { Receipt, PlusCircle, Trash2 } from 'lucide-react';
import { Language, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';

export type ExpenseEntry = { id: string; label: string; amount: number; createdAt: string };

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

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || Number(amount) <= 0) return;
    onAddExpense(label.trim(), Number(amount));
    setLabel('');
    setAmount('');
  };

  return (
    <form onSubmit={handleSave} className="space-y-1.5 rounded-2xl bg-white p-2.5 border border-slate-200">
      <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
        <Receipt className="h-4 w-4 text-rose-600" /> {EXP_TITLE[lang]} ({expenses.length})
      </p>
      <div className="flex gap-1.5">
        <input type="text" placeholder={t(lang, 'expenseReasonPh')} value={label} onChange={(e) => setLabel(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs" />
        <input type="number" placeholder="ETB" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-20 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold" />
        <button type="submit" aria-label="Add Expense" className="rounded-xl bg-rose-600 px-3 text-white active:scale-95"><PlusCircle className="h-4 w-4" /></button>
      </div>
      {expenses.length > 0 && (
        <div className="max-h-24 overflow-y-auto space-y-1 pt-1 border-t border-slate-100">
          {expenses.map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-700 font-semibold truncate flex-1">{e.label}</span>
              <span className="font-extrabold text-rose-600 shrink-0">{e.amount.toLocaleString()} ETB</span>
              {role === 'owner' && onDeleteExpense && (
                <button type="button" onClick={() => onDeleteExpense(e.id)} aria-label="Delete Expense" className="text-slate-400 hover:text-rose-600"><Trash2 className="h-3 w-3" /></button>
              )}
            </div>
          ))}
        </div>
      )}
    </form>
  );
}
