
// 'use client';

// import React, { useState } from 'react';
// import { CheckCircle2, Phone, Check, Trash2, Send, MessageSquare, Pencil } from 'lucide-react';
// import { Customer, Language, UserRole } from '@/types/pos';
// import { formatDisplayName } from '@/utils/ethiopicScript';
// import { formatEtDate } from '@/utils/ethiopianDate';
// import { buildReminderText, isValidEtPhone, printCreditLedgerPdf, sanitizeEtPhone, toIntlPhone } from '@/utils/creditPdf';
// import { DebtorItemsList } from './DebtorItemsList';

// interface DebtorCardProps {
//   lang: Language;
//   role: UserRole;
//   shopName: string;
//   customer: Customer;
//   onRecordPayment: (id: string, paid: number) => void;
//   onEditDebt?: (id: string, newTotal: number) => void;
//   onUpdatePhone?: (id: string, newPhone: string) => void;
//   onRemoveEntry?: (customerId: string, entryId: string) => void;
//   onDelete?: (id: string) => void;
//   onNotify: (msg: string) => void;
// }

// const ERR_PHONE: Record<Language, string> = {
//   am: 'ትክክለኛ ስልክ ያስገቡ (09... / 07... / +2519...)',
//   om: 'Bilbila sirrii galchi (09... / 07... / +2519...)',
//   ti: 'ቅኑዕ ስልኪ ኣእቱ (09... / 07... / +2519...)',
//   en: 'Valid phone required (09... / 07... / +2519...)',
// };

// const TAG_LABELS: Record<Language, { dubie: string; bidr: string; both: string }> = {
//   am: { dubie: 'ዱቤ', bidr: 'ብድር', both: 'ዱቤ + ብድር' },
//   om: { dubie: 'Liqii Meeshaa', bidr: 'Liqii Maallaqaa', both: 'Meeshaa + Maallaqa' },
//   ti: { dubie: 'ልቃሕ ኣቕሓ', bidr: 'ልቃሕ ገንዘብ', both: 'ኣቕሓ + ገንዘብ' },
//   en: { dubie: 'Goods Credit', bidr: 'Loan (Bidr)', both: 'Credit + Loan' },
// };

// export function DebtorCard({ lang, role, shopName, customer: c, onRecordPayment, onEditDebt, onUpdatePhone, onRemoveEntry, onDelete, onNotify }: DebtorCardProps) {
//   const [mode, setMode] = useState<'none' | 'pay' | 'edit' | 'phone' | 'del'>('none');
//   const [amtInput, setAmtInput] = useState('');
//   const [phoneInput, setPhoneInput] = useState('');
//   const [inlineErr, setInlineErr] = useState<string | null>(null);

//   const intl = toIntlPhone(c.phone);
//   const entries = (c.entries ?? []).filter((e) => e.total > 0);
//   const hasDubie = entries.some((e) => (e.entryType ?? 'dubie') === 'dubie');
//   const hasBidr = entries.some((e) => e.entryType === 'bidr');
//   const tags = TAG_LABELS[lang];
//   const badgeText = hasDubie && hasBidr ? tags.both : hasBidr ? tags.bidr : tags.dubie;
//   const badgeStyle = hasDubie && hasBidr ? 'bg-indigo-50 text-indigo-700' : hasBidr ? 'bg-sky-50 text-sky-700' : 'bg-amber-50 text-amber-800';

//   const paidLabel = lang === 'am' ? 'ተከፍሏል' : lang === 'om' ? 'Kaffalame' : lang === 'ti' ? 'ተኸፊሉ' : 'Paid';
//   const addPhoneLabel = lang === 'am' ? '+ ስልክ ጨምር' : lang === 'om' ? '+ Bilbila Dabali' : lang === 'ti' ? '+ ስልኪ ወስኽ' : '+ Add Phone';

//   const handleTelegram = async () => {
//     const text = buildReminderText(lang, shopName, c);
//     navigator.clipboard?.writeText(text).catch(() => {});
//     if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
//       try { await navigator.share({ title: formatDisplayName(c.name, lang), text }); return; } catch {}
//     }
//     if (!intl) { onNotify(ERR_PHONE[lang]); return; }
//     onNotify(lang === 'am' ? 'መልዕክቱ ተቀድቷል — በTelegram ይለጥፉ' : 'Message copied — paste in Telegram');
//     window.open(`https://t.me{intl}`, '_blank', 'noopener,noreferrer');
//   };

//   const commitMode = () => {
//     setInlineErr(null);
//     if (mode === 'phone' && onUpdatePhone) {
//       if (phoneInput.trim() && !isValidEtPhone(phoneInput)) { setInlineErr(ERR_PHONE[lang]); return; }
//       onUpdatePhone(c.id, sanitizeEtPhone(phoneInput.trim()));
//       setMode('none');
//       return;
//     }
//     const val = Math.max(0, Number(amtInput) || 0);
//     if (mode === 'pay' && val > 0) onRecordPayment(c.id, Math.min(c.totalDebt, val));
//     if (mode === 'edit' && onEditDebt) onEditDebt(c.id, val);
//     setMode('none');
//   };

//   return (
//     <div className="rounded-2xl bg-white p-3 border border-slate-200 shadow-sm space-y-2">
//       <div className="flex items-start justify-between gap-2">
//         <div className="min-w-0 flex-1">
//           <div className="flex items-center gap-1.5">
//             <p className="text-sm font-bold text-slate-900 truncate">{formatDisplayName(c.name, lang)}</p>
//             <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${badgeStyle}`}>{badgeText}</span>
//           </div>
//           <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
//             {c.phone ? (
//               <span className="inline-flex items-center gap-1">
//                 <a href={`tel:${intl || c.phone}`} className="inline-flex items-center gap-0.5 font-semibold text-sky-700"><Phone className="h-3 w-3" /> {c.phone}</a>
//                 {onUpdatePhone && <button type="button" onClick={() => { setPhoneInput(c.phone || ''); setInlineErr(null); setMode('phone'); }} className="rounded bg-slate-100 px-1 text-[10px] font-bold text-slate-600">✎</button>}
//               </span>
//             ) : (
//               onUpdatePhone && <button type="button" onClick={() => { setPhoneInput(''); setInlineErr(null); setMode('phone'); }} className="font-bold text-sky-700">{addPhoneLabel}</button>
//             )}
//             <span>· {formatEtDate(c.updatedAt, lang)}</span>
//           </div>
//         </div>
//         <div className="flex items-center gap-1 shrink-0">
//           <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-sm font-extrabold text-amber-700">{c.totalDebt.toLocaleString()} ETB</span>
//           {role === 'owner' && onEditDebt && <button type="button" onClick={() => { setAmtInput(String(c.totalDebt)); setInlineErr(null); setMode('edit'); }} aria-label="Edit Debt" className="rounded-lg bg-sky-50 p-1.5 text-sky-700"><Pencil className="h-3.5 w-3.5" /></button>}
//         </div>
//       </div>

//       <DebtorItemsList lang={lang} role={role} customerId={c.id} entries={entries} totalDebt={c.totalDebt} onRemoveEntry={onRemoveEntry} />

//       {(mode === 'pay' || mode === 'edit' || mode === 'phone') && (
//         <div className="space-y-1">
//           <div className="flex items-center gap-1.5">
//             <input type={mode === 'phone' ? 'tel' : 'number'} inputMode={mode === 'phone' ? 'tel' : 'decimal'} maxLength={mode === 'phone' ? 13 : undefined} placeholder={mode === 'phone' ? '0911223344 / +251911223344' : 'ETB'} autoFocus value={mode === 'phone' ? phoneInput : amtInput} onChange={(e) => { setInlineErr(null); mode === 'phone' ? setPhoneInput(sanitizeEtPhone(e.target.value)) : setAmtInput(e.target.value); }} className={`min-w-0 flex-1 rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold ${inlineErr ? 'border-rose-500 bg-rose-50/40' : 'border-emerald-500'}`} />
//             <button type="button" onClick={commitMode} className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white"><Check className="h-4 w-4" /></button>
//             <button type="button" onClick={() => { setMode('none'); setInlineErr(null); }} className="rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-600">✕</button>
//           </div>
//           {inlineErr && <p className="text-[11px] font-bold text-rose-600 px-1">{inlineErr}</p>}
//         </div>
//       )}

//       {mode === 'del' && role === 'owner' && onDelete && (
//         <div className="flex items-center justify-end gap-1.5">
//           <span className="text-xs font-extrabold text-rose-700">{lang === 'am' ? 'ይጥፋ?' : 'Delete?'}</span>
//           <button type="button" onClick={() => onDelete(c.id)} className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-extrabold text-white">OK</button>
//           <button type="button" onClick={() => setMode('none')} className="rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-600">✕</button>
//         </div>
//       )}

//       {mode === 'none' && (
//         <div className="flex items-center gap-1">
//           <button type="button" onClick={() => { setAmtInput(String(c.totalDebt)); setInlineErr(null); setMode('pay'); }} className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-[11px] font-extrabold text-white active:scale-95"><CheckCircle2 className="h-3.5 w-3.5" /> {paidLabel}</button>
//           <button type="button" onClick={handleTelegram} className="flex items-center justify-center gap-1 rounded-xl bg-sky-600 px-2 py-2 text-[11px] font-extrabold text-white active:scale-95"><Send className="h-3 w-3" /> Telegram</button>
//           {intl && <a href={`sms:${intl}?body=${encodeURIComponent(buildReminderText(lang, shopName, c))}`} aria-label="SMS" className="rounded-xl bg-slate-100 p-2 text-slate-700"><MessageSquare className="h-3.5 w-3.5" /></a>}
//           <button type="button" onClick={() => printCreditLedgerPdf(lang, shopName, formatDisplayName(c.name, lang), [c], () => onNotify('Allow popups to save PDF'))} className="rounded-xl bg-slate-100 px-2 py-2 text-[11px] font-bold text-slate-700">PDF</button>
//           {role === 'owner' && onDelete && <button type="button" onClick={() => setMode('del')} aria-label="Delete" className="rounded-xl bg-rose-50 p-2 text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>}
//         </div>
//       )}
//     </div>
//   );
// }


'use client';

import React, { useState } from 'react';
import { CheckCircle2, Phone, Check, Trash2, Send, MessageSquare, Pencil } from 'lucide-react';
import { Customer, Language, UserRole } from '@/types/pos';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { formatEtDate } from '@/utils/ethiopianDate';
import { buildReminderText, calcCustomerSplit, isValidEtPhone, PdfScope, printCreditLedgerPdf, sanitizeEtPhone, toIntlPhone } from '@/utils/creditPdf';
import { DebtorItemsList } from './DebtorItemsList';

interface DebtorCardProps {
  lang: Language;
  role: UserRole;
  shopName: string;
  customer: Customer;
  scope?: PdfScope;
  onRecordPayment: (id: string, paid: number) => void;
  onEditDebt?: (id: string, newTotal: number) => void;
  onUpdatePhone?: (id: string, newPhone: string) => void;
  onRemoveEntry?: (customerId: string, entryId: string) => void;
  onDelete?: (id: string) => void;
  onNotify: (msg: string) => void;
}

const ERR_PHONE: Record<Language, string> = {
  am: 'ትክክለኛ ስልክ ያስገቡ (09... / 07... / +2519...)',
  om: 'Bilbila sirrii galchi (09... / 07... / +2519...)',
  ti: 'ቅኑዕ ስልኪ ኣእቱ (09... / 07... / +2519...)',
  en: 'Valid phone required (09... / 07... / +2519...)',
};

const TAG_LABELS: Record<Language, { dubie: string; bidr: string; both: string }> = {
  am: { dubie: 'ዱቤ', bidr: 'ብድር', both: 'ዱቤ + ብድር' },
  om: { dubie: 'Liqii Meeshaa', bidr: 'Liqii Maallaqaa', both: 'Meeshaa + Maallaqa' },
  ti: { dubie: 'ልቃሕ ኣቕሓ', bidr: 'ልቃሕ ገንዘብ', both: 'ኣቕሓ + ገንዘብ' },
  en: { dubie: 'Goods Credit', bidr: 'Loan (Bidr)', both: 'Credit + Loan' },
};

export function DebtorCard({ lang, role, shopName, customer: c, scope = 'all', onRecordPayment, onEditDebt, onUpdatePhone, onRemoveEntry, onDelete, onNotify }: DebtorCardProps) {
  const [mode, setMode] = useState<'none' | 'pay' | 'edit' | 'phone' | 'del'>('none');
  const [amtInput, setAmtInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [inlineErr, setInlineErr] = useState<string | null>(null);

  const intl = toIntlPhone(c.phone);
  const split = calcCustomerSplit(c);
  const displayDebt = scope === 'dubie' ? split.remDubie : scope === 'bidr' ? split.remBidr : c.totalDebt;
  const entries = (c.entries ?? []).filter((e) => e.total > 0 && (scope === 'all' || (e.entryType ?? 'dubie') === scope));

  const tags = TAG_LABELS[lang];
  const badgeText = scope === 'dubie' ? tags.dubie : scope === 'bidr' ? tags.bidr : split.remDubie > 0 && split.remBidr > 0 ? tags.both : split.remBidr > 0 ? tags.bidr : tags.dubie;
  const badgeStyle = scope === 'bidr' || (scope === 'all' && split.remDubie === 0 && split.remBidr > 0) ? 'bg-sky-50 text-sky-700' : scope === 'all' && split.remDubie > 0 && split.remBidr > 0 ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-800';

  const paidLabel = lang === 'am' ? 'ተከፍሏል' : lang === 'om' ? 'Kaffalame' : lang === 'ti' ? 'ተኸፊሉ' : 'Paid';
  const addPhoneLabel = lang === 'am' ? '+ ስልክ ጨምር' : lang === 'om' ? '+ Bilbila Dabali' : lang === 'ti' ? '+ ስልኪ ወስኽ' : '+ Add Phone';

  const handleTelegram = async () => {
    const scopedCust: Customer = { ...c, totalDebt: displayDebt, entries };
    const text = buildReminderText(lang, shopName, scopedCust);
    navigator.clipboard?.writeText(text).catch(() => {});
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try { await navigator.share({ title: formatDisplayName(c.name, lang), text }); return; } catch {}
    }
    if (!intl) { onNotify(ERR_PHONE[lang]); return; }
    onNotify(lang === 'am' ? 'መልዕክቱ ተቀድቷል — በTelegram ይለጥፉ' : 'Message copied — paste in Telegram');
    window.open(`https://t.me{intl}`, '_blank', 'noopener,noreferrer');
  };

  const commitMode = () => {
    setInlineErr(null);
    if (mode === 'phone' && onUpdatePhone) {
      if (phoneInput.trim() && !isValidEtPhone(phoneInput)) { setInlineErr(ERR_PHONE[lang]); return; }
      onUpdatePhone(c.id, sanitizeEtPhone(phoneInput.trim()));
      setMode('none');
      return;
    }
    const val = Math.max(0, Number(amtInput) || 0);
    if (mode === 'pay' && val > 0) onRecordPayment(c.id, Math.min(c.totalDebt, val));
    if (mode === 'edit' && onEditDebt) onEditDebt(c.id, val);
    setMode('none');
  };

  return (
    <div className="rounded-2xl bg-white p-3 border border-slate-200 shadow-sm space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-bold text-slate-900 truncate">{formatDisplayName(c.name, lang)}</p>
            <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${badgeStyle}`}>{badgeText}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
            {c.phone ? (
              <span className="inline-flex items-center gap-1">
                <a href={`tel:${intl || c.phone}`} className="inline-flex items-center gap-0.5 font-semibold text-sky-700"><Phone className="h-3 w-3" /> {c.phone}</a>
                {onUpdatePhone && <button type="button" onClick={() => { setPhoneInput(c.phone || ''); setInlineErr(null); setMode('phone'); }} className="rounded bg-slate-100 px-1 text-[10px] font-bold text-slate-600">✎</button>}
              </span>
            ) : (
              onUpdatePhone && <button type="button" onClick={() => { setPhoneInput(''); setInlineErr(null); setMode('phone'); }} className="font-bold text-sky-700">{addPhoneLabel}</button>
            )}
            <span>· {formatEtDate(c.updatedAt, lang)}</span>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-sm font-extrabold text-amber-700">{displayDebt.toLocaleString()} ETB</span>
          {role === 'owner' && onEditDebt && scope === 'all' && <button type="button" onClick={() => { setAmtInput(String(c.totalDebt)); setInlineErr(null); setMode('edit'); }} aria-label="Edit Debt" className="rounded-lg bg-sky-50 p-1.5 text-sky-700"><Pencil className="h-3.5 w-3.5" /></button>}
        </div>
      </div>

      <DebtorItemsList lang={lang} role={role} customerId={c.id} entries={entries} totalDebt={displayDebt} onRemoveEntry={onRemoveEntry} />

      {(mode === 'pay' || mode === 'edit' || mode === 'phone') && (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <input type={mode === 'phone' ? 'tel' : 'number'} inputMode={mode === 'phone' ? 'tel' : 'decimal'} maxLength={mode === 'phone' ? 13 : undefined} placeholder={mode === 'phone' ? '0911223344 / +251911223344' : 'ETB'} autoFocus value={mode === 'phone' ? phoneInput : amtInput} onChange={(e) => { setInlineErr(null); mode === 'phone' ? setPhoneInput(sanitizeEtPhone(e.target.value)) : setAmtInput(e.target.value); }} className={`min-w-0 flex-1 rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold ${inlineErr ? 'border-rose-500 bg-rose-50/40' : 'border-emerald-500'}`} />
            <button type="button" onClick={commitMode} className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white"><Check className="h-4 w-4" /></button>
            <button type="button" onClick={() => { setMode('none'); setInlineErr(null); }} className="rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-600">✕</button>
          </div>
          {inlineErr && <p className="text-[11px] font-bold text-rose-600 px-1">{inlineErr}</p>}
        </div>
      )}

      {mode === 'del' && role === 'owner' && onDelete && (
        <div className="flex items-center justify-end gap-1.5">
          <span className="text-xs font-extrabold text-rose-700">{lang === 'am' ? 'ይጥፋ?' : 'Delete?'}</span>
          <button type="button" onClick={() => onDelete(c.id)} className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-extrabold text-white">OK</button>
          <button type="button" onClick={() => setMode('none')} className="rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-600">✕</button>
        </div>
      )}

      {mode === 'none' && (
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => { setAmtInput(String(displayDebt)); setInlineErr(null); setMode('pay'); }} className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-[11px] font-extrabold text-white active:scale-95"><CheckCircle2 className="h-3.5 w-3.5" /> {paidLabel}</button>
          <button type="button" onClick={handleTelegram} className="flex items-center justify-center gap-1 rounded-xl bg-sky-600 px-2 py-2 text-[11px] font-extrabold text-white active:scale-95"><Send className="h-3 w-3" /> Telegram</button>
          {intl && <a href={`sms:${intl}?body=${encodeURIComponent(buildReminderText(lang, shopName, { ...c, totalDebt: displayDebt, entries }))}`} aria-label="SMS" className="rounded-xl bg-slate-100 p-2 text-slate-700"><MessageSquare className="h-3.5 w-3.5" /></a>}
          <button type="button" onClick={() => printCreditLedgerPdf(lang, shopName, formatDisplayName(c.name, lang), [c], () => onNotify('Allow popups to save PDF'), scope)} className="rounded-xl bg-slate-100 px-2 py-2 text-[11px] font-bold text-slate-700">PDF</button>
          {role === 'owner' && onDelete && scope === 'all' && <button type="button" onClick={() => setMode('del')} aria-label="Delete" className="rounded-xl bg-rose-50 p-2 text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>}
        </div>
      )}
    </div>
  );
}
