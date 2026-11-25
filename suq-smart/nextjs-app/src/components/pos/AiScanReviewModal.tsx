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

  const updateField = <K extends keyof ScannedLedgerRow>(
    tempId: string,
    field: K,
    value: ScannedLedgerRow[K]
  ) => {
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
    const valid = rows.filter((r) => r.name.trim().length > 0 && r.sellingPrice > 0);
    if (valid.length === 0) return;
    onConfirmImport(valid);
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
                  Check handwriting accuracy before saving
                </p>
              )}

              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="flex flex-col gap-1 text-slate-600">
                  Qty
                  <input
                    type="number"
                    min={1}
                    value={row.qty}
                    onChange={(e) =>
                      updateField(row.tempId, 'qty', Math.max(1, Number(e.target.value)))
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-bold text-slate-900"
                  />
                </label>

                <label className="flex flex-col gap-1 text-slate-600">
                  Cost (ETB)
                  <input
                    type="number"
                    min={0}
                    value={row.buyingCost}
                    onChange={(e) =>
                      updateField(row.tempId, 'buyingCost', Math.max(0, Number(e.target.value)))
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-bold text-slate-900"
                  />
                </label>

                <label className="flex flex-col gap-1 text-slate-600">
                  Sell (ETB)
                  <input
                    type="number"
                    min={1}
                    value={row.sellingPrice}
                    onChange={(e) =>
                      updateField(row.tempId, 'sellingPrice', Math.max(0, Number(e.target.value)))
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
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={handleSaveAll}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-sm disabled:opacity-40 active:scale-95 transition"
          >
            <Check className="h-5 w-5" />
            Save All ({rows.length})
          </button>
        </div>
      </div>
    </div>
  );
}
