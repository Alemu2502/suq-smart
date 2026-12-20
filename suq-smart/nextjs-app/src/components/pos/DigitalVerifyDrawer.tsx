'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { ShieldCheck, CheckCircle2, AlertTriangle, Building2, KeyRound, WifiOff } from 'lucide-react';
import { Language, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { ETHIOPIAN_PROVIDERS, getProviderLabel } from '@/utils/ethiopianProviders';
import { parsePaymentSMS } from '@/services/smsParser';
import { toCents } from '@/utils/money';

const COPY: Record<Language, { offlineWarn: string; refPh: string; refErr: string; amountMismatchErr: string; helperBtn: string; helperWarn: string; ownerBtn: string }> = {
  am: { offlineWarn: 'ያለ ኢንተርኔት: የተላከው ብር ከትክክለኛው ባንክ/ዋሌት መግባቱን በስልክዎ ያረጋግጡ', refPh: 'Transaction ID ወይም SMS ይለጥፉ...', refErr: 'ትክክለኛ Transaction ID ወይም SMS ያስገቡ', amountMismatchErr: 'በSMS ውስጥ ያለው የብር መጠን ከሽያጩ ጋር አይመሳሰልም!', helperBtn: 'በረዳት ተረጋግጧል (ያለ ሲስተም)', helperWarn: 'በረዳት የተረጋገጠ ሽያጭ በባለቤት ሪፖርት ይታያል', ownerBtn: 'በባለቤት ተረጋግጧል' },
  om: { offlineWarn: 'Intarneetii malee: Maallaqni sirriin baankii/waaleetii filatameen galuu isaa mirkaneessi', refPh: 'Transaction ID ykn SMS galchi...', refErr: 'Transaction ID sirrii ykn ergaa SMS sirrii galchi', amountMismatchErr: 'Hamma maallaqaa SMS keessaa gatii gurgurtaa waliin wal hin simu!', helperBtn: 'Gargaaraadhaan Mirkanaaʼe', helperWarn: 'Gurgurtaan gargaaraadhaan mirkanaaʼe gabaasa abbaa irratti mulʼata', ownerBtn: 'Abbaa Suuqiitiin Mirkanaaʼe' },
  ti: { offlineWarn: 'ብዘይ ኢንተርነት: ዝተላእከ ገንዘብ ብቕኑዕ ባንኪ/ዋሌት ምእታዉ ብስልክኹም ኣረጋግጹ', refPh: 'Transaction ID ወይ SMS ኣእቱ...', refErr: 'ቅኑዕ Transaction ID ወይ SMS ኣእቱ', amountMismatchErr: 'ኣብ SMS ዘሎ መጠን ገንዘብ ምስ መሸጣ ኣይሰማማዕን!', helperBtn: 'ብሓጋዚ ተረጋጊጹ (ብዘይ ሲስተም)', helperWarn: 'ብሓጋዚ ዝተረጋገጸ መሸጣ ኣብ ጸብጻብ ዋና ይረኣይ', ownerBtn: 'ብዋና ዱካን ተረጋጊጹ' },
  en: { offlineWarn: 'Offline: Confirm on your phone that exact Birr arrived from the selected Bank/Wallet', refPh: 'Paste Telebirr/CBE SMS or Transaction ID...', refErr: 'Enter a valid Transaction ID or official payment SMS', amountMismatchErr: 'SMS amount does not match the sale total!', helperBtn: 'Confirmed by Helper (Manual)', helperWarn: 'Helper-confirmed sales are flagged in Owner Reports', ownerBtn: 'Confirmed by Owner' },
};

const subNet = (cb: () => void) => { window.addEventListener('online', cb); window.addEventListener('offline', cb); return () => { window.removeEventListener('online', cb); window.removeEventListener('offline', cb); }; };

function isValidEthiopianTxnRef(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  const clean = trimmed.toUpperCase();
  if (!/^[A-Z0-9]{8,20}$/.test(clean)) return null;
  const hasAlphaNum = /[A-Z]/.test(clean) && /\d/.test(clean);
  const isOfficialNumericReceipt = /^\d{10,16}$/.test(clean);
  return hasAlphaNum || isOfficialNumericReceipt ? clean : null;
}

interface DigitalVerifyDrawerProps {
  lang: Language;
  role?: UserRole;
  amount: number;
  onSuccess: (provider: string, ref: string, verifyMode: 'auto_sms' | 'manual_override') => void;
  onCancel: () => void;
}

export function DigitalVerifyDrawer({ lang, role = 'owner', amount, onSuccess, onCancel }: DigitalVerifyDrawerProps) {
  const [provider, setProvider] = useState<string>('Telebirr');
  const [refInput, setRefInput] = useState('');
  const [refErr, setRefErr] = useState<string | null>(null);
  const isOnline = useSyncExternalStore(subNet, () => navigator.onLine, () => true);

  const copy = COPY[lang];
  const activeLabel = getProviderLabel(provider, lang);

  const handleRefVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setRefErr(null);
    const senderKey = provider.toLowerCase().startsWith('cbe') ? 'cbe' : provider.toLowerCase().includes('mpesa') ? 'mpesa' : 'telebirr';
    const parsed = parsePaymentSMS(senderKey, refInput);
    if (parsed) {
      if (toCents(parsed.amount) !== toCents(amount)) {
        setRefErr(copy.amountMismatchErr);
        return;
      }
      onSuccess(parsed.provider, parsed.txnRef, 'auto_sms');
      return;
    }
    const validRef = isValidEthiopianTxnRef(refInput);
    if (!validRef) {
      setRefErr(copy.refErr);
      return;
    }
    onSuccess(senderKey, `SYS-${validRef}`, 'auto_sms');
  };

  return (
    <form noValidate onSubmit={handleRefVerify} className="space-y-2.5 rounded-2xl border-2 border-sky-600 bg-white p-3 shadow-lg">
      <div className="flex items-center justify-between rounded-xl bg-slate-900 px-3 py-2 text-white">
        <span className="flex items-center gap-1.5 text-xs font-extrabold"><ShieldCheck className="h-4 w-4 text-sky-400" /> {t(lang, 'verifySmsTitle')}</span>
        <span className="rounded-lg bg-sky-600 px-2 py-0.5 text-xs font-extrabold">{amount.toLocaleString()} ETB</span>
      </div>

      <div className="relative">
        <Building2 className="absolute left-2.5 top-3 h-3.5 w-3.5 text-slate-400" />
        <select aria-label="Provider" value={provider} onChange={(e) => { setProvider(e.target.value); setRefErr(null); }} className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white py-2 pl-8 pr-2 text-xs font-bold text-slate-900">
          {ETHIOPIAN_PROVIDERS.map((b) => <option key={b.id} value={b.id}>{b.labels[lang]}</option>)}
        </select>
      </div>

      {!isOnline ? (
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-300 px-3 py-2.5 text-xs font-bold text-amber-900">
          <WifiOff className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <span>{copy.offlineWarn} ({activeLabel} · {amount.toLocaleString()} ETB)</span>
        </div>
      ) : (
        <>
          <div className="relative">
            <KeyRound className="absolute left-2.5 top-3 h-3.5 w-3.5 text-slate-400" />
            <input type="text" placeholder={copy.refPh} value={refInput} onChange={(e) => { setRefErr(null); setRefInput(e.target.value); }} className={`w-full min-h-[40px] rounded-xl border py-2 pl-8 pr-2.5 text-xs font-extrabold ${refErr ? 'border-rose-500 bg-rose-50/30' : 'border-slate-300 bg-white'}`} />
          </div>
          {refErr && <p role="alert" className="text-xs font-bold text-rose-600">{refErr}</p>}
        </>
      )}

      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="min-h-[42px] rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-600">✕</button>
        {isOnline && (
          <button type="submit" className="flex-1 min-h-[42px] flex items-center justify-center gap-1 rounded-xl bg-sky-600 py-2 text-xs font-extrabold text-white active:scale-95"><CheckCircle2 className="h-4 w-4" /> {t(lang, 'verifyBtn')}</button>
        )}
        {!isOnline && role === 'owner' && (
          <button type="button" onClick={() => onSuccess(provider.toLowerCase(), `OWN-${Date.now()}`, 'manual_override')} className="flex-1 min-h-[42px] flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-extrabold text-white active:scale-95"><CheckCircle2 className="h-4 w-4" /> {copy.ownerBtn}</button>
        )}
        {!isOnline && role !== 'owner' && (
          <button type="button" onClick={() => onSuccess(provider.toLowerCase(), `HLP-${Date.now()}`, 'manual_override')} className="flex-1 min-h-[42px] flex items-center justify-center gap-1 rounded-xl bg-amber-600 py-2 text-xs font-extrabold text-white active:scale-95"><AlertTriangle className="h-4 w-4" /> {copy.helperBtn}</button>
        )}
      </div>

      {isOnline && role === 'owner' && (
        <button type="button" onClick={() => onSuccess(provider.toLowerCase(), `OWN-${Date.now()}`, 'manual_override')} className="flex w-full min-h-[36px] items-center justify-center gap-1 rounded-xl bg-emerald-50 border border-emerald-200 py-1.5 text-[11px] font-extrabold text-emerald-800 active:scale-95">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> {copy.ownerBtn}
        </button>
      )}
      {isOnline && role !== 'owner' && (
        <div className="space-y-1">
          <button type="button" onClick={() => onSuccess(provider.toLowerCase(), `HLP-${Date.now()}`, 'manual_override')} className="flex w-full min-h-[36px] items-center justify-center gap-1 rounded-xl border border-amber-300 bg-amber-50 py-1.5 text-[11px] font-extrabold text-amber-900 active:scale-95">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" /> {copy.helperBtn}
          </button>
          <p className="text-[10px] text-center text-slate-500">{copy.helperWarn}</p>
        </div>
      )}
      {!isOnline && role !== 'owner' && <p className="text-[10px] text-center text-slate-500">{copy.helperWarn}</p>}
    </form>
  );
}
