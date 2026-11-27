'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ScanBarcode, X } from 'lucide-react';
import { Language } from '@/types/pos';

interface BarcodeScanButtonProps {
  lang: Language;
  onDetected: (code: string) => void;
}

interface BarcodeResult {
  rawValue: string;
}

interface NativeBarcodeDetector {
  detect(source: HTMLVideoElement): Promise<BarcodeResult[]>;
}

interface BarcodeWindow extends Window {
  BarcodeDetector?: new (options: { formats: string[] }) => NativeBarcodeDetector;
}

const COPY: Record<Language, { title: string; unsupported: string; placeholder: string; capture: string; close: string }> = {
  am: { title: 'ባርኮድ ስካን', unsupported: 'ኮዱን እዚህ ያስገቡ።', placeholder: 'የባርኮድ ቁጥር', capture: 'ኮዱን አስገባ', close: 'ካሜራውን ዝጋ' },
  om: { title: 'Baarkoodii Iskaan', unsupported: 'Koodii asitti galchi.', placeholder: 'Lakkoofsa baarkoodii', capture: 'Koodii Fayyadami', close: 'Kaameraa Cufi' },
  ti: { title: 'ባርኮድ ስካን', unsupported: 'ኮድ ኣብዚ ኣእቱ።', placeholder: 'ቁጽሪ ባርኮድ', capture: 'ኮድ ተጠቐም', close: 'ካሜራ ዕጸው' },
  en: { title: 'Scan barcode', unsupported: 'Enter the code manually below.', placeholder: 'Barcode number', capture: 'Capture & Read', close: 'Close Camera' },
};

export function BarcodeScanButton({ lang, onDetected }: BarcodeScanButtonProps) {
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const copy = COPY[lang];

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  };

  useEffect(() => {
    if (!scanning) return;
    let active = true;
    let frameId = 0;
    const start = async () => {
      const detectorFactory = (window as BarcodeWindow).BarcodeDetector;
      if (!detectorFactory) setError(copy.unsupported);
      if (!navigator.mediaDevices?.getUserMedia) {
        setError(copy.unsupported);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (!detectorFactory || !videoRef.current) return;
        const video = videoRef.current;
        video.srcObject = stream;
        await video.play();
        const detector = new detectorFactory({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'qr_code'] });
        const scanFrame = async () => {
          if (!active || !streamRef.current) return;
          try {
            const result = await detector.detect(video);
            const code = result.find((candidate) => candidate.rawValue.trim())?.rawValue.trim();
            if (code) {
              active = false;
              stopCamera();
              onDetected(code);
              return;
            }
          } catch {
            setError(copy.unsupported);
          }
          if (active) frameId = window.requestAnimationFrame(() => void scanFrame());
        };
        frameId = window.requestAnimationFrame(() => void scanFrame());
      } catch {
        setError(copy.unsupported);
      }
    };
    void start();
    return () => {
      active = false;
      window.cancelAnimationFrame(frameId);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [scanning, copy.unsupported, onDetected]);

  const submitManualCode = () => {
    const code = manualCode.trim();
    if (!code) return;
    stopCamera();
    onDetected(code);
  };

  return (
    <>
      <button type="button" onClick={() => { setError(null); setManualCode(''); setScanning(true); }} aria-label={copy.title} className="shrink-0 flex items-center justify-center rounded-xl bg-slate-900 px-3 text-white active:scale-95">
        <ScanBarcode className="h-4 w-4 text-emerald-400" />
      </button>
      {scanning && (
        <div role="dialog" aria-modal="true" aria-label={copy.title} className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/90 p-4">
          <video ref={videoRef} playsInline muted className="w-full max-w-sm rounded-2xl border-2 border-emerald-400" />
          {error && <p className="max-w-sm text-center text-sm font-bold text-amber-200">{error}</p>}
          <form onSubmit={(event) => { event.preventDefault(); submitManualCode(); }} className="w-full max-w-sm space-y-2 rounded-2xl bg-white p-3">
            <label className="sr-only" htmlFor="manual-barcode">{copy.placeholder}</label>
            <input id="manual-barcode" autoFocus value={manualCode} onChange={(event) => setManualCode(event.target.value)} placeholder={copy.placeholder} className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm text-slate-900" />
            <button type="submit" disabled={!manualCode.trim()} className="w-full min-h-[44px] rounded-xl bg-emerald-600 px-4 py-2 text-sm font-extrabold text-white disabled:opacity-50">{copy.capture}</button>
          </form>
          <button type="button" onClick={stopCamera} className="flex min-h-[42px] items-center gap-1 rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white">
            <X className="h-4 w-4" /> {copy.close}
          </button>
        </div>
      )}
    </>
  );
}
