'use client';

import React, { useEffect, useState } from 'react';
import { KeyRound, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { Language, PinRecord } from '@/types/pos';
import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';
import {
  clearPinLockState,
  createPinRecord,
  getPinLockState,
  MAX_PIN_ATTEMPTS,
  recordFailedPinAttempt,
  verifyPin,
} from '@/utils/pinCrypto';

interface Props {
  lang: Language;
  onSuccess: (msg: string) => void;
}

const COPY: Record<Language, { oBtn: string; hBtn: string; curPh: string; newPh: string; save: string; emptyErr: string; badCur: string; leftMsg: string; locked: string; badNew: string; doneO: string; doneH: string }> = {
  am: { oBtn: 'የባለቤት PIN ቀይር', hBtn: 'የረዳት PIN ቀይር', curPh: 'የአሁኑ የባለቤት PIN *', newPh: 'አዲስ ባለ 4 አሃዝ PIN *', save: 'PIN ቀይር', emptyErr: 'እባክዎ የአሁኑን የባለቤት PIN እና አዲሱን ባለ 4 አሃዝ PIN ያስገቡ', badCur: 'የአሁኑ PIN ትክክል አይደለም', leftMsg: 'ሙከራ ቀርቷል', locked: '3 ጊዜ ተሳስተዋል — ለ15 ደቂቃ ተቆልፏል', badNew: 'አዲሱ PIN ከሌላኛው PIN የተለየ መሆን አለበት', doneO: 'የባለቤት PIN ተቀይሯል!', doneH: 'የረዳት PIN ተቀይሯል — የረዳት ስልክ ተዘግቷል!' },
  om: { oBtn: 'PIN Abbaa Jijjiiri', hBtn: 'PIN Gargaaraa Jijjiiri', curPh: 'PIN Abbaa Ammaa *', newPh: 'PIN Haaraa Dijiitii 4 *', save: 'PIN Jijjiiri', emptyErr: 'Maaloo PIN abbaa ammaa fi PIN haaraa dijiitii 4 galchi', badCur: 'PIN abbaa ammaa sirrii miti', leftMsg: 'yaaliin hafe', locked: 'Yeroo 3 dogoggortan — daqiiqaa 15 cufameera', badNew: 'PIN haaraan adda taʼuu qaba', doneO: 'PIN abbaa jijjiirameera!', doneH: 'PIN gargaaraa jijjiirameera!' },
  ti: { oBtn: 'PIN ዋና ቀይር', hBtn: 'PIN ሓጋዚ ቀይር', curPh: 'ናይ ሕጂ PIN ዋና *', newPh: 'ሓድሽ 4 ኣሃዝ PIN *', save: 'PIN ቀይር', emptyErr: 'በጃኹም ናይ ሕጂ PIN ዋናን ሓድሽ 4 ኣሃዝ PINን ኣእትዉ', badCur: 'ናይ ሕጂ PIN ዋና ጌጋ ኣሎ', leftMsg: 'ፈተነ ተሪፉ', locked: '3 ግዜ ተጋጊኹም — ን15 ደቒቕ ተዓጽዩ', badNew: 'ሓድሽ PIN ዝተፈላለየ ክኸውን ኣለዎ', doneO: 'PIN ዋና ተቐይሩ!', doneH: 'PIN ሓጋዚ ተቐይሩ — ስልኪ ሓጋዚ ተዓጽዩ!' },
  en: { oBtn: 'Change Owner PIN', hBtn: 'Change Helper PIN', curPh: 'Current Owner PIN *', newPh: 'New 4-Digit PIN *', save: 'Update PIN', emptyErr: 'Please enter current Owner PIN and new 4-digit PIN', badCur: 'Current Owner PIN is wrong', leftMsg: 'attempts left', locked: '3 failed attempts — locked for 15 minutes', badNew: 'New PIN must differ from the other role PIN', doneO: 'Owner PIN updated!', doneH: 'Helper PIN updated — helper sessions logged out!' },
};

const LOCK_KEY = 'pin_change_lock';

export function PinChangeDrawer({ lang, onSuccess }: Props) {
  const [target, setTarget] = useState<'owner' | 'helper' | null>(null);
  const [curPin, setCurPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [reveal, setReveal] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const c = COPY[lang] ?? COPY.am;

  useEffect(() => {
    if (!doneMsg) return;
    const timer = window.setTimeout(() => setDoneMsg(null), 5000);
    return () => window.clearTimeout(timer);
  }, [doneMsg]);

  const openMode = async (mode: 'owner' | 'helper') => {
    setTarget(mode);
    setCurPin('');
    setNewPin('');
    setReveal(false);
    setDoneMsg(null);
    const lock = await getPinLockState(LOCK_KEY);
    setErr(lock.lockUntil > Date.now() ? c.locked : null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const lock = await getPinLockState(LOCK_KEY);
    if (lock.lockUntil > Date.now()) { setErr(c.locked); return; }
    if (!/^\d{4}$/.test(curPin) || !/^\d{4}$/.test(newPin)) { setErr(c.emptyErr); return; }

    const [storedOwner, storedHelper] = await Promise.all([
      idbGetMeta<PinRecord>('owner_pin_record'),
      idbGetMeta<PinRecord>('helper_pin_record'),
    ]);
    const ownerRecord = storedOwner ?? (await createPinRecord('1234'));
    const helperRecord = storedHelper ?? (await createPinRecord('0000'));

    if (!(await verifyPin(curPin, ownerRecord.salt, ownerRecord.hash))) {
      const nextLock = await recordFailedPinAttempt(LOCK_KEY);
      setCurPin('');
      if (nextLock.lockUntil > Date.now()) {
        setErr(c.locked);
      } else {
        setErr(`${c.badCur} (${Math.max(0, MAX_PIN_ATTEMPTS - nextLock.attempts)} ${c.leftMsg})`);
      }
      return;
    }

    const otherRecord = target === 'owner' ? helperRecord : ownerRecord;
    if (await verifyPin(newPin, otherRecord.salt, otherRecord.hash)) {
      setErr(c.badNew);
      return;
    }

    const nextRecord = await createPinRecord(newPin);
    const msg = target === 'owner' ? c.doneO : c.doneH;

    if (target === 'owner') {
      await Promise.all([idbSetMeta('owner_pin_record', nextRecord), clearPinLockState(LOCK_KEY)]);
    } else {
      await Promise.all([
        idbSetMeta('helper_pin_record', nextRecord),
        idbSetMeta('helper_session_version', Date.now()),
        clearPinLockState(LOCK_KEY),
      ]);
    }

    setTarget(null);
    setCurPin('');
    setNewPin('');
    setErr(null);
    setDoneMsg(msg);
    onSuccess(msg);
  };

  return (
    <div className="rounded-2xl bg-white p-3.5 border border-slate-200 space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => void openMode('owner')} className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-extrabold text-white active:scale-95">
          <KeyRound className="h-3.5 w-3.5 text-emerald-400" /> {c.oBtn}
        </button>
        <button type="button" onClick={() => void openMode('helper')} className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-slate-100 py-2 text-xs font-extrabold text-slate-900 border border-slate-300 active:scale-95">
          <KeyRound className="h-3.5 w-3.5 text-sky-700" /> {c.hBtn}
        </button>
      </div>
      {doneMsg && !target && (
        <p className="flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-extrabold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> {doneMsg}
        </p>
      )}
      {target && (
        <form onSubmit={(e) => void submit(e)} className="space-y-2 rounded-xl bg-slate-50 p-3 border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-900">{target === 'owner' ? c.oBtn : c.hBtn}</span>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => setReveal((v) => !v)} aria-label="Show or hide PIN" className="rounded-lg bg-white border border-slate-200 p-1.5 text-slate-600">
                {reveal ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              </button>
              <button type="button" onClick={() => setTarget(null)} className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-500">✕</button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input type={reveal ? 'text' : 'password'} inputMode="numeric" maxLength={4} placeholder={c.curPh} value={curPin} onChange={(e) => { setErr(null); setCurPin(e.target.value.replace(/\D/g, '')); }} className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-center text-xs font-extrabold tracking-widest" />
            <input type={reveal ? 'text' : 'password'} inputMode="numeric" maxLength={4} placeholder={c.newPh} value={newPin} onChange={(e) => { setErr(null); setNewPin(e.target.value.replace(/\D/g, '')); }} className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-center text-xs font-extrabold tracking-widest" />
          </div>
          {err && <p className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-[11px] font-bold text-rose-700">{err}</p>}
          <button type="submit" className="w-full min-h-[40px] rounded-xl bg-emerald-600 py-2 text-xs font-extrabold text-white">{c.save}</button>
        </form>
      )}
    </div>
  );
}
