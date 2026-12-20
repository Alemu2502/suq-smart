'use client';

import React, { useEffect, useState } from 'react';
import { KeyRound, CheckCircle2 } from 'lucide-react';
import { Language, PinRecord } from '@/types/pos';
import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';
import { resetCashierPin, resetOwnerPin } from '@/services/authClient';
import {
  clearPinLockState,
  createPinRecord,
  getPinLockKey,
  getPinLockState,
  getPinRecordKey,
  MAX_PIN_ATTEMPTS,
  recordFailedPinAttempt,
  verifyPin,
} from '@/utils/pinCrypto';
import { SecretInput } from './SecretInput';

interface Props {
  lang: Language;
  shopId: string;
  isDemo?: boolean;
  onSuccess: (msg: string) => void;
}

const COPY: Record<Language, { oBtn: string; hBtn: string; curPh: string; newPh: string; save: string; emptyErr: string; badCur: string; leftMsg: string; locked: string; badNew: string; doneO: string; doneH: string }> = {
  am: { oBtn: 'የባለቤት PIN ቀይር', hBtn: 'የካሳሽ PIN ዳግም አዘጋጅ', curPh: 'የአሁኑ የባለቤት PIN *', newPh: 'አዲስ ባለ 4 አሃዝ PIN *', save: 'PIN አስቀምጥ', emptyErr: 'እባክዎ ሁለቱንም ባለ 4 አሃዝ PIN ያስገቡ', badCur: 'የአሁኑ የባለቤት PIN ትክክል አይደለም', leftMsg: 'ሙከራ ቀርቷል', locked: '3 ጊዜ ተሳስተዋል — ለ15 ደቂቃ ተቆልፏል', badNew: 'አዲሱ PIN ከሌላኛው PIN የተለየ መሆን አለበት', doneO: 'የባለቤት PIN ተቀይሯል!', doneH: 'የካሳሽ PIN ተቀይሯል!' },
  om: { oBtn: 'PIN Abbaa Jijjiiri', hBtn: 'PIN Kaashierii Haaromsi', curPh: 'PIN Abbaa Ammaa *', newPh: 'PIN Haaraa Dijiitii 4 *', save: 'PIN Olkaaʼi', emptyErr: 'Maaloo PIN dijiitii 4 lamaanuu galchi', badCur: 'PIN abbaa ammaa sirrii miti', leftMsg: 'yaaliin hafe', locked: 'Yeroo 3 dogoggortan — daqiiqaa 15 cufameera', badNew: 'PIN haaraan adda taʼuu qaba', doneO: 'PIN abbaa jijjiirameera!', doneH: 'PIN kaashierii haaromfameera!' },
  ti: { oBtn: 'PIN ዋና ቀይር', hBtn: 'PIN ካሳሺር ዳግም ኣዳሉ', curPh: 'ናይ ሕጂ PIN ዋና *', newPh: 'ሓድሽ 4 ኣሃዝ PIN *', save: 'PIN ዓቅብ', emptyErr: 'በጃኹም ክልቲኡ 4 ኣሃዝ PIN ኣእትዉ', badCur: 'ናይ ሕጂ PIN ዋና ጌጋ ኣሎ', leftMsg: 'ፈተነ ተሪፉ', locked: '3 ግዜ ተጋጊኹም — ን15 ደቒቕ ተዓጽዩ', badNew: 'ሓድሽ PIN ዝተፈላለየ ክኸውን ኣለዎ', doneO: 'PIN ዋና ተቐይሩ!', doneH: 'PIN ካሳሺር ተቐይሩ!' },
  en: { oBtn: 'Change Owner PIN', hBtn: 'Reset Helper PIN', curPh: 'Current Owner PIN *', newPh: 'New 4-Digit PIN *', save: 'Update PIN', emptyErr: 'Enter valid 4-digit PINs in both fields', badCur: 'Current Owner PIN is wrong', leftMsg: 'attempts left', locked: '3 failed attempts — locked for 15 minutes', badNew: 'New PIN must differ from the other role PIN', doneO: 'Owner PIN updated!', doneH: 'Helper PIN reset successfully!' },
};

export function PinChangeDrawer({ lang, shopId, isDemo = false, onSuccess }: Props) {
  const [target, setTarget] = useState<'owner' | 'helper' | null>(null);
  const [curPin, setCurPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const c = COPY[lang] ?? COPY.am;
  const lockKey = getPinLockKey(shopId, 'change');

  useEffect(() => {
    if (!doneMsg) return;
    const timer = window.setTimeout(() => setDoneMsg(null), 5000);
    return () => window.clearTimeout(timer);
  }, [doneMsg]);

  const openMode = async (mode: 'owner' | 'helper') => {
    setTarget(mode);
    setCurPin('');
    setNewPin('');
    setDoneMsg(null);
    const lock = await getPinLockState(lockKey);
    setErr(lock.lockUntil > Date.now() ? c.locked : null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    const lock = await getPinLockState(lockKey);
    if (lock.lockUntil > Date.now()) { setErr(c.locked); return; }
    if (!/^\d{4}$/.test(curPin) || !/^\d{4}$/.test(newPin)) {
      setErr(c.emptyErr);
      return;
    }

    setSaving(true);
    try {
      const ownerRecord = await idbGetMeta<PinRecord>(getPinRecordKey(shopId, 'owner'));
      if (ownerRecord && !(await verifyPin(curPin, ownerRecord.salt, ownerRecord.hash))) {
        const nextLock = await recordFailedPinAttempt(lockKey);
        setCurPin('');
        if (nextLock.lockUntil > Date.now()) {
          setErr(c.locked);
        } else {
          setErr(`${c.badCur} (${Math.max(0, MAX_PIN_ATTEMPTS - nextLock.attempts)} ${c.leftMsg})`);
        }
        return;
      }

      const otherRole = target === 'owner' ? 'helper' : 'owner';
      const otherRecord = await idbGetMeta<PinRecord>(getPinRecordKey(shopId, otherRole));
      if (otherRecord && await verifyPin(newPin, otherRecord.salt, otherRecord.hash)) {
        setErr(c.badNew);
        return;
      }

      if (!isDemo) {
        if (target === 'owner') {
          await resetOwnerPin(shopId, newPin, { currentOwnerPin: curPin });
        } else {
          await resetCashierPin(curPin, newPin);
        }
      }

      const nextRecord = await createPinRecord(newPin);
      const msg = target === 'owner' ? c.doneO : c.doneH;
      const metaKey = getPinRecordKey(shopId, target);
      await Promise.all([
        idbSetMeta(metaKey, nextRecord),
        clearPinLockState(lockKey),
        ...(target === 'helper' ? [idbSetMeta(`${shopId}:helper_session_version`, Date.now())] : []),
      ]);

      setTarget(null);
      setCurPin('');
      setNewPin('');
      setErr(null);
      setDoneMsg(msg);
      onSuccess(msg);
    } catch (reason) {
      setErr(reason instanceof Error ? reason.message : c.emptyErr);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => void openMode('owner')} className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 px-2 text-xs font-extrabold text-white active:scale-95">
          <KeyRound className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> <span className="truncate">{c.oBtn}</span>
        </button>
        <button type="button" onClick={() => void openMode('helper')} className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-slate-100 py-2 px-2 text-xs font-extrabold text-slate-900 border border-slate-300 active:scale-95">
          <KeyRound className="h-3.5 w-3.5 text-sky-700 shrink-0" /> <span className="truncate">{c.hBtn}</span>
        </button>
      </div>
      {doneMsg && !target && (
        <p role="status" className="flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-extrabold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> {doneMsg}
        </p>
      )}
      {target && (
        <form onSubmit={(e) => void submit(e)} className="space-y-2 rounded-xl bg-slate-50 p-3 border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-900">{target === 'owner' ? c.oBtn : c.hBtn}</span>
            <button type="button" onClick={() => setTarget(null)} className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-500">✕</button>
          </div>
          <div className="space-y-2">
            <SecretInput inputMode="numeric" maxLength={4} placeholder={c.curPh} value={curPin} onChange={(e) => { setErr(null); setCurPin(e.target.value.replace(/\D/g, '')); }} className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white py-2 text-center text-xs font-extrabold tracking-widest" />
            <SecretInput inputMode="numeric" autoComplete="new-password" maxLength={4} placeholder={c.newPh} value={newPin} onChange={(e) => { setErr(null); setNewPin(e.target.value.replace(/\D/g, '')); }} className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white py-2 text-center text-xs font-extrabold tracking-widest" />
          </div>
          {err && <p role="alert" className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-[11px] font-bold text-rose-700">{err}</p>}
          <button type="submit" disabled={saving} className="w-full min-h-[40px] rounded-xl bg-emerald-600 py-2 text-xs font-extrabold text-white disabled:opacity-60">{saving ? '…' : c.save}</button>
        </form>
      )}
    </div>
  );
}
