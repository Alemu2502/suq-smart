'use client';

import React, { useState } from 'react';
import { Check, Trash2, AlertTriangle, X, Sparkles } from 'lucide-react';
import { Language, ScannedLedgerRow } from '@/types/pos';
import { t } from '@/i18n/translations';

interface AiScanReviewModalProps {
  lang: Language;
  initialRows: ScannedLedgerRow[];
  onConfirmImport: (verifiedRows: ScannedLedgerRow[]) => void;
  onClose: () => void;
}

export function AiScanReviewModal({
  lang,
  initialRows,
  onConfirmImport,
  onClose,
}: AiScanReviewModalProps) {
  const [rows, setRows] = useState<ScannedLedgerRow[]>(initialRows);
  const [error, setError] = useState<string | null>(null);

  const updateField = <K extends keyof ScannedLedgerRow>(
    tempId: string,
    field: K,
    value: ScannedLedgerRow[K]
  ) => {
    setError(null);
    setRows((prev) =>
      prev.map((row) =>
        row.tempId === tempId ? { ...row, [field]: value, lowConfidence: false } : row
      )
    );
  };

  const removeRow = (tempId: string) => {
    setRows((prev) => prev.filter((row) => row.tempId !== tempId));
  };

  const handleSaveAll = () => {
    const valid = rows.length > 0 && rows.every((row) =>
      row.name.trim().length > 0 &&
      Number.isFinite(row.qty) && row.qty > 0 &&
      Number.isFinite(row.buyingCost) && row.buyingCost >= 0 &&
      Number.isFinite(row.sellingPrice) && row.sellingPrice > 0
    );
    if (!valid) { setError(t(lang, 'scanInvalidRows')); return; }
    onConfirmImport(rows);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/70 p-3">
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between bg-emerald-700 px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-300" />
            <h2 className="text-base font-bold">{t(lang, 'scanNotebook')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1 hover:bg-emerald-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Editable Extracted Rows */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {rows.map((row) => (
            <div
              key={row.tempId}
              className={`rounded-xl border p-3 space-y-2 ${
                row.lowConfidence
                  ? 'border-amber-400 bg-amber-50/70'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  aria-label={t(lang, 'scanName')}
                  placeholder={t(lang, 'scanName')}
                  value={row.name}
                  onChange={(e) => updateField(row.tempId, 'name', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => removeRow(row.tempId)}
                  aria-label="Remove item"
                  className="rounded-lg p-2 text-rose-600 hover:bg-rose-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {row.lowConfidence && (
                <p className="flex items-center gap-1 text-xs font-medium text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {t(lang, 'scanCheck')}
                </p>
              )}

              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="flex flex-col gap-1 text-slate-600">
                  {t(lang, 'scanQty')}
                  <input
                    type="number"
                    min={0.01}
                    step="0.01"
                    value={row.qty}
                    onChange={(e) =>
                      updateField(row.tempId, 'qty', Number.isFinite(Number(e.target.value)) ? Math.max(0, Number(e.target.value)) : 0)
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-bold text-slate-900"
                  />
                </label>

                <label className="flex flex-col gap-1 text-slate-600">
                  {t(lang, 'scanBuyCost')}
                  <input
                    type="number"
                    min={0}
                    value={row.buyingCost}
                    onChange={(e) =>
                      updateField(row.tempId, 'buyingCost', Number.isFinite(Number(e.target.value)) ? Math.max(0, Number(e.target.value)) : 0)
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-bold text-slate-900"
                  />
                </label>

                <label className="flex flex-col gap-1 text-slate-600">
                  {t(lang, 'scanSellPrice')}
                  <input
                    type="number"
                    min={1}
                    value={row.sellingPrice}
                    onChange={(e) =>
                      updateField(row.tempId, 'sellingPrice', Number.isFinite(Number(e.target.value)) ? Math.max(0, Number(e.target.value)) : 0)
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-bold text-emerald-700"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>

        {/* Footer Confirm */}
        <div className="border-t border-slate-200 bg-white p-3">
          {error && <p role="alert" className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>}
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={handleSaveAll}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-sm disabled:opacity-40 active:scale-95 transition"
          >
            <Check className="h-5 w-5" />
            {t(lang, 'scanImport')} ({rows.length})
          </button>
        </div>
      </div>
    </div>
  );
}
