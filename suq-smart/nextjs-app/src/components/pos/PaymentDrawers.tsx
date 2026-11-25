// 'use client';

// import React, { useState } from 'react';
// import { ShieldCheck, CheckCircle2, UserPlus, UserCheck, MessageSquareText } from 'lucide-react';
// import { Customer, Language } from '@/types/pos';
// import { t } from '@/i18n/translations';
// import { formatDisplayName } from '@/utils/ethiopicScript';
// import { isValidEtPhone, sanitizeEtPhone } from '@/utils/creditPdf';

// const PAYMENT_PROVIDERS = ['Telebirr', 'CBE Birr', 'M-Pesa', 'CBE Mobile'] as const;

// const DRAWER_ERR: Record<Language, { name: string; phone: string }> = {
//   am: { name: 'እባክዎ የደንበኛውን ስም ያስገቡ', phone: 'ትክክለኛ 10 አሃዝ ስልክ ያስገቡ (በ 09... ወይም 07... የሚጀምር)' },
//   om: { name: 'Maaloo maqaa maamilaa galchi', phone: 'Lakkoofsa bilbilaa sirrii galchi (09... ykn 07...)' },
//   ti: { name: 'በጃኹም ስም ዓሚል ኣእትዉ', phone: 'ቅኑዕ 10 ኣሃዝ ስልኪ ኣእቱ (ብ 09... ወይ 07...)' },
//   en: { name: 'Please enter the customer name', phone: 'Enter valid 10-digit Ethiopian phone (starts with 09... or 07...)' },
// };

// export function DigitalVerifyDrawer({ lang, amount, onSuccess, onCancel }: { lang: Language; amount: number; onSuccess: (provider: string, ref: string) => void; onCancel: () => void }) {
//   const [provider, setProvider] = useState<string>('Telebirr');
//   const [smsText, setSmsText] = useState('');
//   const [error, setError] = useState(false);

//   const handleVerifySms = (e: React.FormEvent) => {
//     e.preventDefault();
//     const match = smsText.toUpperCase().match(/\b([A-Z0-9]{8,14})\b/);
//     const hasAmount = smsText.replace(/,/g, '').includes(String(Math.floor(amount)));
//     if (!match || !hasAmount) { setError(true); return; }
//     onSuccess(provider, match[1]);
//   };

//   return (
//     <form noValidate onSubmit={handleVerifySms} className="space-y-2.5 rounded-2xl border-2 border-sky-500 bg-sky-50/90 p-3 shadow-md">
//       <div className="flex items-center justify-between">
//         <span className="flex items-center gap-1.5 text-xs font-extrabold text-sky-900"><ShieldCheck className="h-4 w-4 text-sky-600" /> {t(lang, 'verifyDigitalTitle')}</span>
//         <span className="rounded-lg bg-sky-600 px-2 py-0.5 text-xs font-extrabold text-white">{amount.toLocaleString()} ETB</span>
//       </div>
//       <div className="grid grid-cols-4 gap-1">
//         {PAYMENT_PROVIDERS.map((p) => (
//           <button key={p} type="button" onClick={() => setProvider(p)} className={`rounded-lg py-1.5 text-[10px] font-bold border ${provider === p ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-700 border-slate-200'}`}>{p}</button>
//         ))}
//       </div>
//       <div className="space-y-1">
//         <label className="flex items-center gap-1 text-[11px] font-bold text-sky-900"><MessageSquareText className="h-3.5 w-3.5" /> {t(lang, 'pasteSmsLabel')}</label>
//         <textarea rows={2} value={smsText} onChange={(e) => { setError(false); setSmsText(e.target.value); }} placeholder={t(lang, 'pasteSmsPh')} className="w-full rounded-xl border border-sky-300 bg-white p-2 text-xs" />
//       </div>
//       {error && <p className="text-xs font-bold text-rose-600">{t(lang, 'smsMismatchError')} ({amount.toLocaleString()} ETB)</p>}
//       <div className="flex gap-2">
//         <button type="button" onClick={onCancel} className="flex-1 rounded-xl bg-white py-2 text-xs font-bold text-slate-600 border border-slate-200">✕</button>
//         <button type="submit" className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-sky-600 py-2 text-xs font-extrabold text-white"><CheckCircle2 className="h-4 w-4" /> {t(lang, 'confirmReceived')}</button>
//       </div>
//     </form>
//   );
// }

// export function CreditAssignDrawer({ lang, amount, customers, onAssign, onCancel }: { lang: Language; amount: number; customers: Customer[]; onAssign: (customerId: string | null, newCustomer?: { name: string; phone: string }) => void; onCancel: () => void }) {
//   const [selectedId, setSelectedId] = useState<string>(customers[0]?.id ?? 'new');
//   const [newName, setNewName] = useState('');
//   const [newPhone, setNewPhone] = useState('');
//   const [errMsg, setErrMsg] = useState<string | null>(null);

//   const handleConfirm = (e: React.FormEvent) => {
//     e.preventDefault();
//     setErrMsg(null);
//     if (selectedId === 'new') {
//       if (!newName.trim()) { setErrMsg(DRAWER_ERR[lang].name); return; }
//       if (newPhone.trim() && !isValidEtPhone(newPhone)) { setErrMsg(DRAWER_ERR[lang].phone); return; }
//       onAssign(null, { name: newName.trim(), phone: sanitizeEtPhone(newPhone.trim()) });
//       return;
//     }
//     onAssign(selectedId);
//   };

//   return (
//     <form noValidate onSubmit={handleConfirm} className="space-y-2.5 rounded-2xl border-2 border-amber-500 bg-amber-50/90 p-3 shadow-md">
//       <div className="flex items-center justify-between">
//         <span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900"><UserCheck className="h-4 w-4 text-amber-600" /> {t(lang, 'assignCreditTitle')}</span>
//         <span className="rounded-lg bg-amber-600 px-2 py-0.5 text-xs font-extrabold text-white">{amount.toLocaleString()} ETB</span>
//       </div>
//       <select value={selectedId} onChange={(e) => { setErrMsg(null); setSelectedId(e.target.value); }} className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-slate-900">
//         {customers.map((c) => (
//           <option key={c.id} value={c.id}>{formatDisplayName(c.name, lang)} ({c.totalDebt.toLocaleString()} ETB)</option>
//         ))}
//         <option value="new">+ {t(lang, 'addCustomer')}</option>
//       </select>
//       {selectedId === 'new' && (
//         <div className="grid grid-cols-2 gap-1.5">
//           <input type="text" placeholder={t(lang, 'searchCustomerPh')} value={newName} onChange={(e) => { setErrMsg(null); setNewName(e.target.value); }} className="rounded-xl border border-amber-300 bg-white px-2.5 py-2 text-xs" />
//           <input type="tel" maxLength={13} placeholder="09... / 07..." value={newPhone} onChange={(e) => { setErrMsg(null); setNewPhone(sanitizeEtPhone(e.target.value)); }} className="rounded-xl border border-amber-300 bg-white px-2.5 py-2 text-xs" />
//         </div>
//       )}
//       {errMsg && <p className="text-xs font-bold text-rose-600">{errMsg}</p>}
//       <div className="flex gap-2">
//         <button type="button" onClick={onCancel} className="flex-1 rounded-xl bg-white py-2 text-xs font-bold text-slate-600 border border-slate-200">✕</button>
//         <button type="submit" className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-amber-600 py-2 text-xs font-extrabold text-white"><UserPlus className="h-4 w-4" /> {t(lang, 'confirmCredit')}</button>
//       </div>
//     </form>
//   );
// }


export { DigitalVerifyDrawer } from './DigitalVerifyDrawer';
export { CreditAssignDrawer } from './CreditAssignDrawer';
