'use client';

import React, { useState } from 'react';
import { CheckCircle2, Key, Loader2 } from 'lucide-react';
import { Language } from '@/types/pos';
import { idbSetMeta } from '@/db/idbStorage';
import { changeAccountPassword } from '@/services/authClient';
import { createPasswordRecord, getPasswordRecordKey } from '@/utils/pinCrypto';
import { SecretInput } from './SecretInput';

interface Props {
  lang: Language;
  shopId: string;
  isDemo?: boolean;
  onSuccess: (msg: string) => void;
}

const COPY: Record<Language, {
  title: string;
  curPh: string;
  newPh: string;
  confirmPh: string;
  btn: string;
  demoNote: string;
  req: string;
  weak: string;
  mismatch: string;
  done: string;
}> = {
  am: {
    title: 'የመለያ ይለፍ ቃል ቀይር',
    curPh: 'የአሁኑ ይለፍ ቃል *',
    newPh: 'አዲስ ይለፍ ቃል (8+ ቁምፊ፣ ካፒታል/ትንሽ ፊደል እና ቁጥር) *',
    confirmPh: 'አዲሱን ይለፍ ቃል ያረጋግጡ *',
    btn: 'ይለፍ ቃል ቀይር',
    demoNote: 'በሙከራ ሁነታ የይለፍ ቃል መለወጥ አይገኝም — የተመዘገቡ ሱቆች በCloud እና IndexedDB ያዘምናሉ።',
    req: 'እባክዎ ሁሉንም ሳጥኖች ይሙሉ',
    weak: 'አዲሱ ይለፍ ቃል 8+ ቁምፊ ሆኖ ካፒታል ፊደል፣ ትንሽ ፊደል እና ቁጥር ማካተት አለበት',
    mismatch: 'አዲሶቹ የይለፍ ቃሎች አይዛመዱም',
    done: 'የመለያ ይለፍ ቃል ተቀይሯል — ሌሎች መሣሪያዎች ተዘግተዋል!',
  },
  om: {
    title: 'Jecha Darbii Herregaa Jijjiiri',
    curPh: 'Jecha Darbii Ammaa *',
    newPh: 'Jecha Darbii Haaraa (8+ qubee, guddaa/xiqqaa fi lakkoofsa) *',
    confirmPh: 'Jecha Darbii Haaraa Mirkaneessi *',
    btn: 'Jecha Darbii Jijjiiri',
    demoNote: 'Haala Demo keessatti hin argamu — suuqiin galmaaʼe Cloud fi IndexedDB irratti ni haaromsa.',
    req: 'Maaloo bakka duwwaa hunda guuti',
    weak: 'Jechi darbii haaraan qubee 8+, qubee guddaa, qubee xiqqaa fi lakkoofsa qabaachuu qaba',
    mismatch: 'Jechoonni darbii haaraan wal hin siman',
    done: 'Jechi darbii jijjiirameera — meeshaaleen biroon cufamaniiru!',
  },
  ti: {
    title: 'መሕለፊ ቃል መለያ ቀይር',
    curPh: 'ናይ ሕጂ መሕለፊ ቃል *',
    newPh: 'ሓድሽ መሕለፊ ቃል (8+ ፊደላት፣ ዓቢ/ንእሽቶ ፊደልን ቁጽርን) *',
    confirmPh: 'ሓድሽ መሕለፊ ቃል ኣረጋግጽ *',
    btn: 'መሕለፊ ቃል ቀይር',
    demoNote: 'ኣብ ዴሞ ሁነታ ኣይከኣልን — ዝተመዝገበ ዱኳን ኣብ Cloud ከምኡውን IndexedDB የሐድስ።',
    req: 'በጃኹም ኩሉ ሳንዱቕ ምልኡ',
    weak: 'ሓድሽ መሕለፊ ቃል 8+ ፊደላት ኮይኑ ዓቢ ፊደል፣ ንእሽቶ ፊደልን ቁጽርን ክህልዎ ኣለዎ',
    mismatch: 'ሓደሽቲ መሕለፊ ቃላት ኣይተሰማምዑን',
    done: 'መሕለፊ ቃል ተቐይሩ — ካልኦት መሳርሒታት ተዓጽዮም!',
  },
  en: {
    title: 'Change Account Password',
    curPh: 'Current Password *',
    newPh: 'New Password (8+ chars, upper/lower & number) *',
    confirmPh: 'Confirm New Password *',
    btn: 'Update Password',
    demoNote: 'Password change applies to cloud-registered shops (Demo Mode is local-only).',
    req: 'Please complete all password fields',
    weak: 'Password must be 8+ characters with uppercase, lowercase, and a number',
    mismatch: 'New passwords do not match',
    done: 'Account password updated and other sessions invalidated!',
  },
};

export function PasswordChangeDrawer({ lang, shopId, isDemo = false, onSuccess }: Props) {
  const c = COPY[lang] ?? COPY.en;
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemo) return;
    setErr(null);
    setDoneMsg(null);
    if (!currentPassword || !newPassword || !confirmPassword) {
      setErr(c.req);
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[a-z]/.test(newPassword) ||
      !/[A-Z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setErr(c.weak);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErr(c.mismatch);
      return;
    }

    setBusy(true);
    try {
      await changeAccountPassword(currentPassword, newPassword);
      const localRecord = await createPasswordRecord(newPassword);
      await idbSetMeta(getPasswordRecordKey(shopId), localRecord);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setOpen(false);
      setDoneMsg(c.done);
      onSuccess(c.done);
    } catch (reason) {
      setErr(reason instanceof Error ? reason.message : c.req);
    } finally {
      setBusy(false);
    }
  };

  if (isDemo) {
    return (
      <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-600">
        {c.demoNote}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => { setOpen((v) => !v); setErr(null); setDoneMsg(null); }}
        className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-slate-800 hover:bg-slate-50"
      >
        <Key className="h-3.5 w-3.5 text-emerald-700" /> {c.title}
      </button>

      {doneMsg && !open && (
        <p role="status" className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> {doneMsg}
        </p>
      )}

      {open && (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <SecretInput autoComplete="current-password" placeholder={c.curPh} value={currentPassword} onChange={(e) => { setErr(null); setCurrentPassword(e.target.value); }} className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white py-2 text-xs" />
          <SecretInput autoComplete="new-password" placeholder={c.newPh} value={newPassword} onChange={(e) => { setErr(null); setNewPassword(e.target.value); }} className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white py-2 text-xs" />
          <SecretInput autoComplete="new-password" placeholder={c.confirmPh} value={confirmPassword} onChange={(e) => { setErr(null); setConfirmPassword(e.target.value); }} className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white py-2 text-xs" />
          {err && <p role="alert" className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-[11px] font-bold text-rose-700">{err}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => setOpen(false)} className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600">✕</button>
            <button type="submit" disabled={busy} className="flex flex-1 min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-extrabold text-white disabled:opacity-60">
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{c.btn}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
