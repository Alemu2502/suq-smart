'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, FileText, ImageUp, Loader2, X } from 'lucide-react';
import { Language, ScannedLedgerRow } from '@/types/pos';
import { parseNotebookLines } from '@/utils/ledgerParser';
import { makeFallbackScanRow, parseScannedRowsResponse, SCANNER_COPY } from '@/utils/cameraScanUtils';

interface Props {
  lang: Language;
  onRowsExtracted: (rows: ScannedLedgerRow[], usedFallback: boolean) => void;
  onClose: () => void;
}

export function CameraScannerModal({ lang, onRowsExtracted, onClose }: Props) {
  const copy = SCANNER_COPY[lang];
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [manualText, setManualText] = useState('');
  const [showManual, setShowManual] = useState(false);

  useEffect(() => {
    let active = true;
    const openCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!active) { stream.getTracks().forEach((track) => track.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        if (active) setCameraError(true);
      }
    };
    void openCamera();
    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const extract = async (imageDataUrl: string) => {
    setBusy(true);
    stopCamera();
    try {
      const response = await fetch('/api/ai/scan-ledger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl }),
      });
      if (!response.ok) throw new Error(`Scan request failed (${response.status})`);
      const rows = parseScannedRowsResponse(await response.json());
      if (rows.length === 0) throw new Error('No ledger rows were extracted');
      onRowsExtracted(rows, false);
    } catch {
      onRowsExtracted([makeFallbackScanRow()], true);
    } finally {
      setBusy(false);
    }
  };

  const capture = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      onRowsExtracted([makeFallbackScanRow()], true);
      return;
    }
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext('2d');
    if (!context) { onRowsExtracted([makeFallbackScanRow()], true); return; }
    context.drawImage(video, 0, 0);
    void extract(canvas.toDataURL('image/jpeg', 0.85));
  };

  const upload = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setCameraError(true); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === 'string') void extract(reader.result); };
    reader.onerror = () => onRowsExtracted([makeFallbackScanRow()], true);
    reader.readAsDataURL(file);
  };

  const handleParseLines = () => {
    const parsed = parseNotebookLines(manualText);
    stopCamera();
    onRowsExtracted(parsed.length > 0 ? parsed : [makeFallbackScanRow()], true);
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={copy.title} className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-slate-950/95 p-4">
      <div className="flex w-full max-w-lg items-center justify-between text-white">
        <h2 className="text-sm font-extrabold">{copy.title}</h2>
        <button type="button" onClick={() => { stopCamera(); onClose(); }} aria-label={copy.close} className="rounded-lg p-2 hover:bg-white/10"><X className="h-5 w-5" /></button>
      </div>
      {!showManual ? (
        <>
          <video ref={videoRef} playsInline muted className="max-h-[45vh] w-full max-w-lg rounded-2xl border-2 border-emerald-400 bg-black object-contain" />
          {cameraError && <p className="max-w-lg text-center text-xs font-bold text-amber-200">{copy.cameraError}</p>}
          <button type="button" disabled={busy} onClick={capture} className="flex min-h-[48px] w-full max-w-lg items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-extrabold text-white disabled:opacity-60">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />} {copy.shutter}
          </button>
          <label className="flex min-h-[44px] w-full max-w-lg cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-900">
            <ImageUp className="h-4 w-4" /> {copy.upload}
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(event) => upload(event.target.files?.[0])} />
          </label>
          <button type="button" onClick={() => setShowManual(true)} className="flex min-h-[44px] w-full max-w-lg items-center justify-center gap-2 rounded-xl border border-amber-400/70 bg-amber-500/20 px-4 py-2 text-xs font-extrabold text-amber-200">
            <FileText className="h-4 w-4" /> {copy.manualBtn}
          </button>
        </>
      ) : (
        <div className="w-full max-w-lg space-y-2.5 rounded-2xl bg-white p-4 text-slate-900">
          <p className="text-xs font-extrabold text-slate-800">{copy.manualBtn}</p>
          <textarea rows={5} placeholder={copy.manualPh} value={manualText} onChange={(e) => setManualText(e.target.value)} className="w-full rounded-xl border border-slate-300 p-3 text-xs font-semibold" />
          <div className="flex gap-2">
            <button type="button" onClick={() => setShowManual(false)} className="min-h-[42px] rounded-xl bg-slate-100 px-3 text-xs font-bold text-slate-700">{copy.close}</button>
            <button type="button" onClick={handleParseLines} className="flex-1 min-h-[42px] rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white">{copy.parseBtn}</button>
          </div>
        </div>
      )}
      <button type="button" onClick={() => { stopCamera(); onClose(); }} className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-bold text-slate-300">{copy.close}</button>
    </div>
  );
}
