'use client';

import React, { useRef, useState } from 'react';
import { ScanBarcode, X } from 'lucide-react';

interface BarcodeScanButtonProps {
  onDetected: (code: string) => void;
}

export function BarcodeScanButton({ onDetected }: BarcodeScanButtonProps) {
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  };

  const startScan = async () => {
    setError(null);
    if (typeof window === 'undefined' || !('BarcodeDetector' in window)) {
      setError('Type barcode or use USB scanner.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setScanning(true);
      requestAnimationFrame(async () => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        // @ts-expect-error Native BarcodeDetector API on Android Chrome
        const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'code_128'] });
        const tick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          const codes = await detector.detect(videoRef.current);
          if (codes.length > 0 && codes[0].rawValue) {
            stopCamera();
            onDetected(codes[0].rawValue);
            return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    } catch {
      stopCamera();
      setError('Camera permission denied.');
    }
  };

  return (
    <>
      <button type="button" onClick={startScan} aria-label="Scan Barcode" className="shrink-0 flex items-center justify-center rounded-xl bg-slate-900 px-3 text-white active:scale-95">
        <ScanBarcode className="h-4 w-4 text-emerald-400" />
      </button>
      {error && <span className="text-[11px] font-bold text-rose-600">{error}</span>}
      {scanning && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4">
          <video ref={videoRef} playsInline muted className="w-full max-w-sm rounded-2xl border-2 border-emerald-400" />
          <button type="button" onClick={stopCamera} className="mt-4 flex items-center gap-1 rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white">
            <X className="h-4 w-4" /> Close Camera
          </button>
        </div>
      )}
    </>
  );
}
