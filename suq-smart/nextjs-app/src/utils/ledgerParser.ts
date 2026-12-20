import { ScannedLedgerRow } from '@/types/pos';
import { roundMoney } from './money';

/**
 * Smart offline notebook line parser.
 * Extracts qty, item name, and selling price from formats like:
 * - "2 ምስር 200"
 * - "2 ምስር (Lentils) - 200 ETB"
 * - "3x Sugar 1kg = 110 Birr"
 * Leaves buyingCost blank (null) so the merchant can review and enter cost before saving.
 */
export function parseNotebookLine(rawLine: string, index = 0): ScannedLedgerRow | null {
  const cleaned = rawLine
    .trim()
    .replace(/^[-*•]\s+/, '')
    .replace(/\s+/g, ' ');
  if (!cleaned) return null;

  let working = cleaned;
  let qty = 1;

  const qtyMatch = working.match(/^(\d+(?:\.\d+)?)\s*(?:[x×]|pcs|kg|l|liter|liters|ፍሬ|ኪሎ|ሊትር|ጣሳ)?\s+(.+)$/i);
  if (qtyMatch) {
    const parsedQty = Number(qtyMatch[1]);
    if (Number.isFinite(parsedQty) && parsedQty > 0) {
      qty = Math.round(parsedQty * 100) / 100;
      working = qtyMatch[2].trim();
    }
  }

  let sellingPrice = 0;
  const priceMatch = working.match(/(?:[-–:=@]\s*)?(\d+(?:\.\d{1,2})?)\s*(?:ETB|Birr|ብር)?\s*$/i);
  if (priceMatch && priceMatch.index !== undefined) {
    const candidatePrice = roundMoney(Number(priceMatch[1]));
    const beforePrice = working.slice(0, priceMatch.index).trim();
    if (beforePrice.length > 0 && Number.isFinite(candidatePrice) && candidatePrice > 0) {
      sellingPrice = candidatePrice;
      working = beforePrice;
    }
  }

  // Clean trailing punctuation/separators and optional Latin translation gloss after Ethiopic name
  let name = working
    .replace(/[-–:=@]+$/g, '')
    .trim();

  const ethiopicGlossMatch = name.match(/^([\u1200-\u137F\s\d./-]+?)\s*\([A-Za-z\s,'/-]+\)$/);
  if (ethiopicGlossMatch) {
    name = ethiopicGlossMatch[1].trim();
  }

  if (!name) return null;

  return {
    tempId: `line-${index}-${Date.now()}`,
    name: name.slice(0, 150),
    qty,
    buyingCost: null,
    sellingPrice,
    lowConfidence: true,
  };
}

export function parseNotebookLines(rawText: string): ScannedLedgerRow[] {
  return rawText
    .split(/\r?\n/)
    .map((line, index) => parseNotebookLine(line, index))
    .filter((row): row is ScannedLedgerRow => row !== null);
}
