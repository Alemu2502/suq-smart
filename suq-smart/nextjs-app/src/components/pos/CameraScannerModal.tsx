'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImageUp, Loader2, X } from 'lucide-react';
import { Language, ScannedLedgerRow } from '@/types/pos';

interface Props {
  lang: Language;
  onRowsExtracted: (rows: ScannedLedgerRow[], usedFallback: boolean) => void;
  onClose: () => void;
}

const COPY: Record<Language, { title: string; shutter: string; upload: string; close: string; cameraError: string; offline: string; empty: string }> = {
  am: { title: 'ደብተር / ደረሰኝ ስካን', shutter: 'Capture & Extract Items / ፎቶ አንሳ እና አንብብ', upload: 'ፎቶ ስቀል', close: 'ዝጋ', cameraError: 'ካሜራውን መክፈት አልተቻለም። ፎቶ ይስቀሉ።', offline: 'ስካን አልተገናኘም። ዝርዝሩን በእጅ ያስገቡ።', empty: 'ንጥሎቹን በእጅ ያስገቡ።' },
  om: { title: 'Galmee / Nagahee Iskaan', shutter: 'Capture & Extract Items / Suuraa Kaasi', upload: 'Suuraa Olkaaʼi', close: 'Cufi', cameraError: 'Kaameraan hin banamne. Suuraa olkaaʼi.', offline: 'Iskaan hin argamne. Odeeffannoo harkaan guuti.', empty: 'Odeeffannoo harkaan guuti.' },
  ti: { title: 'ደብተር / ደረሰኝ ስካን', shutter: 'Capture & Extract Items / ስእሊ ውሰድ', upload: 'ስእሊ ስቐል', close: 'ዕጸው', cameraError: 'ካሜራ ክኽፈት ኣይከኣለን። ስእሊ ስቐሉ።', offline: 'ስካን ኣይተኻእለን። ዝርዝር ብኢድኩም ኣእትዉ።', empty: 'ዝርዝር ብኢድኩም ኣእትዉ።' },
  en: { title: 'Scan notebook / receipt', shutter: 'Capture & Extract Items', upload: 'Upload Photo', close: 'Close', cameraError: 'Camera unavailable. Upload a photo instead.', offline: 'Extraction unavailable. Enter the items manually.', empty: 'Enter the item details manually.' },
};

function makeFallbackRow(): ScannedLedgerRow {
  return { tempId: crypto.randomUUID(), name: '', qty: 1, buyingCost: 0, sellingPrice: 0, lowConfidence: true };
}

function parseRows(value: unknown): ScannedLedgerRow[] {
  if (!value || typeof value !== 'object' || !('rows' in value) || !Array.isArray(value.rows)) return [];
  return value.rows.flatMap((row, index) => {
    if (!row || typeof row !== 'object') return [];
    const candidate = row as Partial<ScannedLedgerRow>;
    if (
      typeof candidate.name !== 'string' ||
      typeof candidate.qty !== 'number' || !Number.isFinite(candidate.qty) ||
      typeof candidate.buyingCost !== 'number' || !Number.isFinite(candidate.buyingCost) ||
      typeof candidate.sellingPrice !== 'number' || !Number.isFinite(candidate.sellingPrice)
    ) return [];
    return [{
      tempId: typeof candidate.tempId === 'string' ? candidate.tempId : `scan-${index}`,
      name: candidate.name.slice(0, 150),
      qty: Math.max(0, candidate.qty),
      buyingCost: Math.max(0, candidate.buyingCost),
      sellingPrice: Math.max(0, candidate.sellingPrice),
      lowConfidence: candidate.lowConfidence === true,
    }];
  });
}

export function CameraScannerModal({ lang, onRowsExtracted, onClose }: Props) {
  const copy = COPY[lang];
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const openCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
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
      const rows = parseRows(await response.json());
      if (rows.length === 0) throw new Error('No ledger rows were extracted');
      onRowsExtracted(rows, false);
    } catch {
      onRowsExtracted([makeFallbackRow()], true);
    } finally {
      setBusy(false);
    }
  };

  const capture = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      onRowsExtracted([makeFallbackRow()], true);
      return;
    }
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext('2d');
    if (!context) {
      onRowsExtracted([makeFallbackRow()], true);
      return;
    }
    context.drawImage(video, 0, 0);
    void extract(canvas.toDataURL('image/jpeg', 0.85));
  };

  const upload = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCameraError(true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') void extract(reader.result);
    };
    reader.onerror = () => onRowsExtracted([makeFallbackRow()], true);
    reader.readAsDataURL(file);
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={copy.title} className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-slate-950/95 p-4">
      <div className="flex w-full max-w-lg items-center justify-between text-white">
        <h2 className="text-sm font-extrabold">{copy.title}</h2>
        <button type="button" onClick={() => { stopCamera(); onClose(); }} aria-label={copy.close} className="rounded-lg p-2 hover:bg-white/10"><X className="h-5 w-5" /></button>
      </div>
      <video ref={videoRef} playsInline muted className="max-h-[55vh] w-full max-w-lg rounded-2xl border-2 border-emerald-400 bg-black object-contain" />
      {cameraError && <p className="max-w-lg text-center text-xs font-bold text-amber-200">{copy.cameraError}</p>}
      <button type="button" disabled={busy} onClick={capture} className="flex min-h-[50px] w-full max-w-lg items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-extrabold text-white disabled:opacity-60">
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />} {copy.shutter}
      </button>
      <label className="flex min-h-[44px] w-full max-w-lg cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-900">
        <ImageUp className="h-4 w-4" /> {copy.upload}
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(event) => upload(event.target.files?.[0])} />
      </label>
      <button type="button" onClick={() => { stopCamera(); onClose(); }} className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-bold text-slate-300">{copy.close}</button>
    </div>
  );
}
