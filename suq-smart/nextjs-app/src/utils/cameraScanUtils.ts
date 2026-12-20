import { Language, ScannedLedgerRow } from '@/types/pos';

export const SCANNER_COPY: Record<Language, {
  title: string; shutter: string; upload: string; manualBtn: string;
  manualPh: string; parseBtn: string; close: string; cameraError: string;
}> = {
  am: {
    title: 'ደብተር / ደረሰኝ ስካን',
    shutter: 'ፎቶ አንሳ እና አንብብ',
    upload: 'ፎቶ ስቀል',
    manualBtn: 'የደብተር ጽሑፍ በእጅ / Offline አስገባ',
    manualPh: 'ለምሳሌ:\n2 ምስር 200\n2 ምስር (Lentils) - 200 ETB',
    parseBtn: 'ዝርዝሩን አንብብ',
    close: 'ዝጋ',
    cameraError: 'ካሜራውን መክፈት አልተቻለም። ፎቶ ይስቀሉ ወይም ዝርዝሩን ይጻፉ።',
  },
  om: {
    title: 'Galmee / Nagahee Iskaan',
    shutter: 'Suuraa Kaasi & Dubbisi',
    upload: 'Suuraa Olkaaʼi',
    manualBtn: 'Barreeffama Galmee Harkaan Galchi',
    manualPh: 'Fakkeenya:\n2 ምስር 200\n2 Sugar - 110 ETB',
    parseBtn: 'Tarree Xiinxali',
    close: 'Cufi',
    cameraError: 'Kaameraan hin banamne. Suuraa olkaaʼi ykn barreeffama galchi.',
  },
  ti: {
    title: 'ደብተር / ደረሰኝ ስካን',
    shutter: 'ስእሊ ውሰድ & ኣንብብ',
    upload: 'ስእሊ ስቐል',
    manualBtn: 'ጽሑፍ ደብተር ብኢድ ኣእቱ',
    manualPh: 'ንኣብነት:\n2 ምስር 200\n2 ምስር (Lentils) - 200 ETB',
    parseBtn: 'ዝርዝር ኣንብብ',
    close: 'ዕጸው',
    cameraError: 'ካሜራ ክኽፈት ኣይከኣለን። ስእሊ ስቐሉ ወይ ጽሑፍ ኣእትዉ።',
  },
  en: {
    title: 'Scan Notebook / Invoice',
    shutter: 'Capture & Extract Items',
    upload: 'Upload Photo',
    manualBtn: 'Type / Paste Notebook Lines (Offline)',
    manualPh: 'Example:\n2 ምስር 200\n2 ምስር (Lentils) - 200 ETB',
    parseBtn: 'Parse Lines to Review',
    close: 'Close',
    cameraError: 'Camera unavailable. Upload a photo or paste notebook lines below.',
  },
};

export function makeFallbackScanRow(): ScannedLedgerRow {
  return { tempId: crypto.randomUUID(), name: '', qty: 1, buyingCost: null, sellingPrice: 0, lowConfidence: true };
}

export function parseScannedRowsResponse(value: unknown): ScannedLedgerRow[] {
  if (!value || typeof value !== 'object' || !('rows' in value) || !Array.isArray(value.rows)) return [];
  return value.rows.flatMap((row, index) => {
    if (!row || typeof row !== 'object') return [];
    const candidate = row as Partial<ScannedLedgerRow>;
    if (
      typeof candidate.name !== 'string' ||
      typeof candidate.qty !== 'number' || !Number.isFinite(candidate.qty) ||
      typeof candidate.sellingPrice !== 'number' || !Number.isFinite(candidate.sellingPrice)
    ) return [];
    const buyingCost = typeof candidate.buyingCost === 'number' && Number.isFinite(candidate.buyingCost)
      ? Math.max(0, candidate.buyingCost)
      : null;
    return [{
      tempId: typeof candidate.tempId === 'string' ? candidate.tempId : `scan-${index}`,
      name: candidate.name.slice(0, 150),
      qty: Math.max(0, candidate.qty),
      buyingCost,
      sellingPrice: Math.max(0, candidate.sellingPrice),
      lowConfidence: candidate.lowConfidence === true,
    }];
  });
}
