'use client';

import React, { useState } from 'react';
import { UserPlus, UserCheck, Users } from 'lucide-react';
import { Customer, Language } from '@/types/pos';
import { t } from '@/i18n/translations';
import { formatDisplayName, matchesBilingual } from '@/utils/ethiopicScript';
import { calcCustomerSplit, isValidEtPhone, sanitizeEtPhone } from '@/utils/creditPdf';

const ASSIGN_COPY: Record<Language, { dubieTitle: string; bidrTitle: string; nameErr: string; phoneErr: string; newOption: string; namePh: string; phonePh: string; reasonPh: string; existingFound: string }> = {
  am: { dubieTitle: 'ዱቤ መዝግብ', bidrTitle: 'ብድር መዝግብ', nameErr: 'እባክዎ የደንበኛውን ስም ያስገቡ', phoneErr: 'ትክክለኛ 10 አሃዝ ስልክ ያስገቡ (09... / 07... / +2519...)', newOption: '+ አዲስ ደንበኛ መዝግብ', namePh: 'የደንበኛ ሙሉ ስም *', phonePh: 'ስልክ 09... / 07... (አማራጭ)', reasonPh: 'ምክንያት (አማራጭ - ለምሳሌ: ታክሲ / ጥሬ ብር)', existingFound: 'ነባር ደንበኛ ተገኝቷል — ይምረጡ:' },
  om: { dubieTitle: 'Liqii Meeshaa Galmeessi', bidrTitle: 'Liqii Maallaqaa Galmeessi', nameErr: 'Maaloo maqaa maamilaa galchi', phoneErr: 'Bilbila sirrii galchi (09... / 07... / +2519...)', newOption: '+ Maamila Haaraa Galmeessi', namePh: 'Maqaa maamilaa *', phonePh: 'Bilbila 09... / 07... (Filannoo)', reasonPh: 'Sababa (Filannoo - fkn: Taaksii)', existingFound: 'Maamilli duraanii argameera — filadhu:' },
  ti: { dubieTitle: 'ልቃሕ ኣቕሓ መዝግብ', bidrTitle: 'ልቃሕ ገንዘብ መዝግብ', nameErr: 'በጃኹም ስም ዓሚል ኣእትዉ', phoneErr: 'ቅኑዕ ስልኪ ኣእቱ (09... / 07... / +2519...)', newOption: '+ ሓድሽ ዓሚል መዝግብ', namePh: 'ስም ዓሚል *', phonePh: 'ስልኪ 09... / 07... (ኣማራጺ)', reasonPh: 'ምኽንያት (ኣማራጺ - ንኣብነት: ታክሲ)', existingFound: 'ነባር ዓሚል ተረኺቡ — ምረጽ:' },
  en: { dubieTitle: 'Assign Goods Credit (Dubie)', bidrTitle: 'Record Cash Loan (Bidr)', nameErr: 'Please enter the customer name', phoneErr: 'Valid phone required (09... / 07... / +2519...)', newOption: '+ Add New Customer', namePh: 'Customer full name *', phonePh: 'Phone 09... / 07... (Optional)', reasonPh: 'Reason (Optional - e.g. Taxi, Cash)', existingFound: 'Existing customer found — tap to select:' },
};

export function CreditAssignDrawer({ lang, amount, mode = 'dubie', customers, onAssign, onCancel }: { lang: Language; amount: number; mode?: 'dubie' | 'bidr'; customers: Customer[]; onAssign: (customerId: string | null, newCustomer?: { name: string; phone: string }, reason?: string) => void; onCancel: () => void }) {
  const [selectedId, setSelectedId] = useState<string>('new');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [reason, setReason] = useState('');
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const copy = ASSIGN_COPY[lang];
  const isBidr = mode === 'bidr';

  const scopedCustomers = customers
    .map((c) => ({ cust: c, scopedBal: isBidr ? calcCustomerSplit(c).remBidr : calcCustomerSplit(c).remDubie }))
    .filter((item) => item.scopedBal > 0);

  const qName = newName.trim();
  const cleanPhone = sanitizeEtPhone(newPhone.trim());
  const matchedList = selectedId === 'new' && (qName.length >= 1 || cleanPhone.length >= 2)
    ? scopedCustomers.filter(({ cust }) => (qName.length >= 1 && matchesBilingual(cust.name, qName)) || (cleanPhone.length >= 2 && cust.phone && cust.phone.includes(cleanPhone))).slice(0, 4)
    : [];
  const showNewReason = isBidr && selectedId === 'new' && qName.length > 0 && matchedList.length === 0;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    const cleanReason = showNewReason && reason.trim() ? reason.trim() : undefined;
    if (selectedId === 'new') {
      if (!qName) { setErrMsg(copy.nameErr); return; }
      if (newPhone.trim() && !isValidEtPhone(newPhone)) { setErrMsg(copy.phoneErr); return; }
      onAssign(null, { name: qName, phone: cleanPhone }, cleanReason);
      return;
    }
    onAssign(selectedId);
  };

  return (
    <form noValidate onSubmit={handleConfirm} className={`space-y-2.5 rounded-2xl border-2 bg-white p-3 shadow-lg ${isBidr ? 'border-sky-600' : 'border-amber-500'}`}>
      <div className="flex items-center justify-between rounded-xl bg-slate-900 px-3 py-2 text-white">
        <span className="flex items-center gap-1.5 text-xs font-extrabold"><UserCheck className={`h-4 w-4 ${isBidr ? 'text-sky-400' : 'text-amber-400'}`} /> {isBidr ? copy.bidrTitle : copy.dubieTitle}</span>
        <span className={`rounded-lg px-2 py-0.5 text-xs font-extrabold ${isBidr ? 'bg-sky-600 text-white' : 'bg-amber-500 text-slate-950'}`}>{amount.toLocaleString()} ETB</span>
      </div>

      {scopedCustomers.length > 0 && (
        <div className="relative">
          <Users className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <select aria-label={isBidr ? copy.bidrTitle : copy.dubieTitle} value={selectedId} onChange={(e) => { setSelectedId(e.target.value); setErrMsg(null); }} className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-8 pr-2 text-xs font-bold text-slate-900">
            <option value="new">{copy.newOption}</option>
            {scopedCustomers.map(({ cust, scopedBal }) => (
              <option key={cust.id} value={cust.id}>{formatDisplayName(cust.name, lang)} ({scopedBal.toLocaleString()} ETB)</option>
            ))}
          </select>
        </div>
      )}

      {selectedId === 'new' && (
        <div className="space-y-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <input type="text" placeholder={copy.namePh} value={newName} onChange={(e) => { setErrMsg(null); setNewName(e.target.value); }} className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900" />
            <input type="tel" maxLength={13} placeholder={copy.phonePh} value={newPhone} onChange={(e) => { setErrMsg(null); setNewPhone(sanitizeEtPhone(e.target.value)); }} className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900" />
          </div>
          {showNewReason && (
            <input type="text" placeholder={copy.reasonPh} value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-xl border border-sky-200 bg-sky-50/40 px-2.5 py-1.5 text-xs text-slate-900" />
          )}
          {matchedList.length > 0 && (
            <div className={`rounded-xl border p-2 space-y-1 ${isBidr ? 'bg-sky-50 border-sky-300' : 'bg-amber-50 border-amber-300'}`}>
              <p className={`text-[10px] font-extrabold ${isBidr ? 'text-sky-900' : 'text-amber-900'}`}>{copy.existingFound}</p>
              <div className="flex flex-wrap gap-1">
                {matchedList.map(({ cust, scopedBal }) => (
                  <button key={cust.id} type="button" onClick={() => { setSelectedId(cust.id); setErrMsg(null); }} className="rounded-lg bg-white border border-slate-300 px-2 py-1 text-[11px] font-extrabold text-slate-900 active:scale-95">
                    {formatDisplayName(cust.name, lang)} ({scopedBal.toLocaleString()} ETB)
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {errMsg && <p className="text-xs font-bold text-rose-600">{errMsg}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600">✕</button>
        <button type="submit" className={`flex-1 flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold text-white active:scale-95 ${isBidr ? 'bg-sky-700' : 'bg-amber-600'}`}><UserPlus className="h-4 w-4" /> {t(lang, 'saveProduct')}</button>
      </div>
    </form>
  );
}
