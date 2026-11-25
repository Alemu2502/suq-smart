'use client';

import React, { useState } from 'react';
import { UserCheck } from 'lucide-react';
import { Customer, Language } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName, matchesBilingual } from '@/utils/ethiopicScript';
import { isValidEtPhone, sanitizeEtPhone } from '@/utils/creditPdf';

export type LoanChannel = 'cash' | 'telebirr' | 'mpesa' | 'bank';

interface AddCustomerFormProps {
  lang: Language;
  customers: Customer[];
  onSave: (name: string, phone: string, amount: number, reason?: string, channel?: LoanChannel) => void;
  onCancel?: () => void;
}

const COPY: Record<Language, { namePh: string; phonePh: string; amtPh: string; reasonPh: string; errName: string; errPhone: string; errAmt: string }> = {
  am: { namePh: 'የደንበኛ ሙሉ ስም *', phonePh: 'ስልክ 09... / 07... (አማራጭ)', amtPh: 'የብድር መጠን (ETB) *', reasonPh: 'ምክንያት (አማራጭ - ለምሳሌ: ታክሲ / ጥሬ ብር)', errName: 'እባክዎ የደንበኛውን ስም ያስገቡ', errPhone: 'ትክክለኛ ስልክ ያስገቡ (09... / 07... / +2519...)', errAmt: 'እባክዎ የብሩን መጠን ያስገቡ' },
  om: { namePh: 'Maqaa Guutuu Maamilaa *', phonePh: 'Bilbila 09... / 07... (Filannoo)', amtPh: 'Hamma Liqii (ETB) *', reasonPh: 'Sababa (Filannoo - fkn: Taaksii)', errName: 'Maaloo maqaa maamilaa galchi', errPhone: 'Bilbila sirrii galchi (09... / 07... / +2519...)', errAmt: 'Maaloo hamma maallaqaa galchi' },
  ti: { namePh: 'ምሉእ ስም ዓሚል *', phonePh: 'ስልኪ 09... / 07... (ኣማራጺ)', amtPh: 'መጠን ልቃሕ (ETB) *', reasonPh: 'ምኽንያት (ኣማራጺ - ንኣብነት: ታክሲ)', errName: 'በጃኹም ስም ዓሚል ኣእትዉ', errPhone: 'ቅኑዕ ስልኪ ኣእቱ (09... / 07... / +2519...)', errAmt: 'በጃኹም መጠን ገንዘብ ኣእትዉ' },
  en: { namePh: 'Customer Full Name *', phonePh: 'Phone 09... / 07... (Optional)', amtPh: 'Loan Amount (ETB) *', reasonPh: 'Reason (Optional - e.g. Taxi, Cash)', errName: 'Please enter the customer name', errPhone: 'Valid phone required (09... / 07... / +2519...)', errAmt: 'Please enter a valid Birr amount' },
};

export function AddCustomerForm({ lang, customers, onSave, onCancel }: AddCustomerFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const c = COPY[lang];
  const q = name.trim();
  const pClean = sanitizeEtPhone(phone.trim());
  const matches = (q.length >= 1 || pClean.length >= 2)
    ? customers.filter((cust) => ((q.length >= 1 && matchesBilingual(cust.name, q)) || (pClean.length >= 2 && cust.phone && cust.phone.includes(pClean))) && cust.name.toLowerCase() !== q.toLowerCase()).slice(0, 4)
    : [];

  const handleSubmit = () => {
    setError(null);
    if (!q) { setError(c.errName); return; }
    if (phone.trim() && !isValidEtPhone(phone)) { setError(c.errPhone); return; }
    const numAmt = Math.max(0, Number(amount) || 0);
    if (numAmt <= 0) { setError(c.errAmt); return; }
    onSave(q, pClean, numAmt, reason.trim(), 'cash');
    setName(''); setPhone(''); setAmount(''); setReason('');
  };

  return (
    <div className="space-y-2 rounded-2xl bg-white p-3 border border-slate-200 shadow-sm">
      <input type="text" placeholder={c.namePh} value={name} onChange={(e) => { setError(null); setName(e.target.value); }} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold" />

      {matches.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {matches.map((m) => (
            <button key={m.id} type="button" onClick={() => { setName(m.name); if (m.phone) setPhone(m.phone); setError(null); }} className="flex items-center gap-1 rounded-lg bg-sky-50 border border-sky-300 px-2 py-1 text-[11px] font-bold text-sky-900 active:scale-95">
              <UserCheck className="h-3 w-3 text-sky-700" />
              <span>{formatDisplayName(m.name, lang)}</span>
              {m.phone && <span className="text-slate-500">· {m.phone}</span>}
              <span className="text-sky-700">({m.totalDebt.toLocaleString()} ETB)</span>
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <input type="tel" maxLength={13} placeholder={c.phonePh} value={phone} onChange={(e) => { setError(null); setPhone(sanitizeEtPhone(e.target.value)); }} className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <input type="number" min={0} inputMode="decimal" placeholder={c.amtPh} value={amount} onChange={(e) => { setError(null); setAmount(e.target.value); }} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold" />
      </div>

      <input type="text" placeholder={c.reasonPh} value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs" />
      {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
      <div className="flex gap-2">
        {onCancel && <button type="button" onClick={onCancel} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 active:scale-95">✕</button>}
        <button type="button" onClick={handleSubmit} className="flex-1 rounded-xl bg-sky-700 py-2 text-xs font-extrabold text-white active:scale-95">{t(lang, 'saveProduct')}</button>
      </div>
    </div>
  );
}
