'use client';

import React, { useState } from 'react';
import { Check, Trash2, AlertTriangle, X, Sparkles, Wand2 } from 'lucide-react';
import { Language, ScannedLedgerRow } from '@/types/pos';
import { t } from '@/i18n/translations';
import { parseNotebookLines } from '@/utils/ledgerParser';

interface AiScanReviewModalProps {
  lang: Language;
  initialRows: ScannedLedgerRow[];
  onConfirmImport: (verifiedRows: ScannedLedgerRow[]) => void;
  onClose: () => void;
}

const PASTE_HINT: Record<Language, { ph: string; btn: string }> = {
  am: { ph: 'በእጅ ይለጥፉ (ለምሳሌ: 2 ምስር (Lentils) - 200 ETB)', btn: 'አንብብ' },
  om: { ph: 'Harkaan galchi (fkn: 2 ምስር (Lentils) - 200 ETB)', btn: 'Xiinxali' },
  ti: { ph: 'ብኢድ ለጥፍ (ንኣብነት: 2 ምስር (Lentils) - 200 ETB)', btn: 'ኣንብብ' },
  en: { ph: 'Quick parse notebook line (e.g. 2 ምስር (Lentils) - 200 ETB)', btn: 'Parse' },
};

export function AiScanReviewModal({ lang, initialRows, onConfirmImport, onClose }: AiScanReviewModalProps) {
  const [rows, setRows] = useState<ScannedLedgerRow[]>(initialRows);
  const [quickLine, setQuickLine] = useState('');
  const [error, setError] = useState<string | null>(null);
  const pasteCopy = PASTE_HINT[lang] ?? PASTE_HINT.en;

  const updateField = <K extends keyof ScannedLedgerRow>(tempId: string, field: K, value: ScannedLedgerRow[K]) => {
    setError(null);
    setRows((prev) => prev.map((row) => (row.tempId === tempId ? { ...row, [field]: value, lowConfidence: false } : row)));
  };

  const removeRow = (tempId: string) => setRows((prev) => prev.filter((row) => row.tempId !== tempId));

  const handleQuickParse = () => {
    const parsed = parseNotebookLines(quickLine);
    if (parsed.length === 0) return;
    setError(null);
    setRows((prev) => {
      const onlyBlank = prev.length === 1 && !prev[0].name.trim() && prev[0].sellingPrice === 0;
      return onlyBlank ? parsed : [...prev, ...parsed];
    });
    setQuickLine('');
  };

  const handleSaveAll = () => {
    const valid = rows.length > 0 && rows.every((row) =>
      row.name.trim().length > 0 &&
      Number.isFinite(row.qty) && row.qty > 0 &&
      (row.buyingCost === null || (Number.isFinite(row.buyingCost) && row.buyingCost >= 0)) &&
      Number.isFinite(row.sellingPrice) && row.sellingPrice > 0
    );
    if (!valid) { setError(t(lang, 'scanInvalidRows')); return; }
    onConfirmImport(rows);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/70 p-3">
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between bg-emerald-700 px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-300" />
            <h2 className="text-base font-bold">{t(lang, 'scanNotebook')}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 hover:bg-emerald-600"><X className="h-5 w-5" /></button>
        </div>

        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <div className="flex gap-1.5">
            <input type="text" placeholder={pasteCopy.ph} value={quickLine} onChange={(e) => setQuickLine(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleQuickParse(); } }} className="min-w-0 flex-1 min-h-9 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs" />
            <button type="button" onClick={handleQuickParse} className="flex shrink-0 min-h-9 items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-extrabold text-white">
              <Wand2 className="h-3.5 w-3.5 text-amber-400" /> {pasteCopy.btn}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {rows.map((row) => (
            <div key={row.tempId} className={`rounded-xl border p-3 space-y-2 ${row.lowConfidence ? 'border-amber-400 bg-amber-50/70' : 'border-slate-200 bg-slate-50'}`}>
              <div className="flex items-center justify-between gap-2">
                <input type="text" aria-label={t(lang, 'scanName')} placeholder={t(lang, 'scanName')} value={row.name} onChange={(e) => updateField(row.tempId, 'name', e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900" />
                <button type="button" onClick={() => removeRow(row.tempId)} aria-label="Remove item" className="rounded-lg p-2 text-rose-600 hover:bg-rose-100"><Trash2 className="h-4 w-4" /></button>
              </div>
              {row.lowConfidence && (
                <p className="flex items-center gap-1 text-xs font-medium text-amber-800"><AlertTriangle className="h-3.5 w-3.5" />{t(lang, 'scanCheck')}</p>
              )}
              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="flex flex-col gap-1 text-slate-600">
                  {t(lang, 'scanQty')}
                  <input type="number" min={0.01} step="0.01" value={row.qty} onChange={(e) => updateField(row.tempId, 'qty', Number.isFinite(Number(e.target.value)) ? Math.max(0, Number(e.target.value)) : 0)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-bold text-slate-900" />
                </label>
                <label className="flex flex-col gap-1 text-slate-600">
                  {t(lang, 'scanBuyCost')}
                  <input type="number" min={0} placeholder="—" value={row.buyingCost ?? ''} onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (raw === '') { updateField(row.tempId, 'buyingCost', null); return; }
                    const parsed = Number(raw);
                    updateField(row.tempId, 'buyingCost', Number.isFinite(parsed) ? Math.max(0, parsed) : null);
                  }} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-bold text-slate-900" />
                </label>
                <label className="flex flex-col gap-1 text-slate-600">
                  {t(lang, 'scanSellPrice')}
                  <input type="number" min={1} value={row.sellingPrice} onChange={(e) => updateField(row.tempId, 'sellingPrice', Number.isFinite(Number(e.target.value)) ? Math.max(0, Number(e.target.value)) : 0)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-bold text-emerald-700" />
                </label>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-200 bg-white p-3">
          {error && <p role="alert" className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}
          <button type="button" disabled={rows.length === 0} onClick={handleSaveAll} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-sm disabled:opacity-40 active:scale-95 transition">
            <Check className="h-5 w-5" />{t(lang, 'scanImport')} ({rows.length})
          </button>
        </div>
      </div>
    </div>
  );
}
