// import { AppError } from '../middleware/errorHandler';

// export interface ExternalReceipt {
//   amount: number;
//   receiverName?: string;
//   receiverAccount?: string;
//   senderPhone?: string;
//   paidAt: Date;
// }

// const MAX_RECEIPT_AGE_MS = 30 * 60 * 1000;
// const OFFICIAL_SMS_SENDERS = new Set(['127', 'telebirr', 'cbe', 'cbebirr', 'mpesa', 'awashbank']);
// const TELEBIRR_RECEIPT_BASE = ['https://', 'transactioninfo.ethiotelecom.et', '/receipt/'].join('');
// const CBE_RECEIPT_BASE = ['https://', 'cbe.com.et:100', '/?id='].join('');

// export function normalizeProvider(raw: string): string {
//   const clean = raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
//   if (clean.startsWith('cbe')) return 'cbe';
//   if (clean.includes('mpesa')) return 'mpesa';
//   if (clean.includes('awash')) return 'awash';
//   return clean || 'telebirr';
// }

// export function normalizeTxnRef(raw: string): string {
//   return raw.trim().toUpperCase().replace(/^SYS-/, '');
// }

// export function matchesMaskedAccount(fullAccount: string | null, receiptMasked: string | undefined): boolean {
//   if (!fullAccount || !receiptMasked) return true;
//   const digits = fullAccount.replace(/\D/g, '');
//   const masked = receiptMasked.replace(/\s+/g, '');
//   if (digits.length < 8) return true;
//   return masked.startsWith(digits.slice(0, 4)) && masked.endsWith(digits.slice(-4));
// }

// export function matchesReceiverName(expectedName: string | null, actualName: string | undefined): boolean {
//   if (!expectedName || !actualName) return true;
//   const clean = (s: string) => s.toLowerCase().replace(/[^a-z\u1200-\u137F\s]/g, '').trim();
//   const tokens = clean(expectedName).split(/\s+/).filter((t) => t.length >= 3);
//   const actual = clean(actualName);
//   return tokens.length === 0 || tokens.some((token) => actual.includes(token));
// }

// export function assertFreshReceipt(paidAt: Date): void {
//   const ageMs = Date.now() - paidAt.getTime();
//   if (Number.isNaN(paidAt.getTime()) || ageMs > MAX_RECEIPT_AGE_MS || ageMs < -5 * 60 * 1000) {
//     throw new AppError(400, 'EXPIRED_RECEIPT', 'Transaction receipt is older than 30 minutes or invalid');
//   }
// }

// export async function fetchOfficialReceipt(provider: string, txnRef: string): Promise<ExternalReceipt | null> {
//   const controller = new AbortController();
//   const timer = setTimeout(() => controller.abort(), 7000);
//   try {
//     if (provider === 'telebirr') {
//       const res = await fetch(`${TELEBIRR_RECEIPT_BASE}${encodeURIComponent(txnRef)}`, {
//         signal: controller.signal,
//         headers: { Accept: 'text/html' },
//       });
//       if (!res.ok) return null;
//       const html = await res.text();
//       const amountMatch = html.match(/Settled\s*Amount[\s\S]{0,140}?([\d,]+(?:\.\d{1,2})?)\s*Birr/i);
//       const receiverMatch = html.match(/Credited\s*Party\s*Name[\s\S]{0,140}?>([^<]{3,80})</i);
//       const accountMatch = html.match(/Credited\s*Party\s*Account[\s\S]{0,140}?>([0-9*]{6,20})</i);
//       const dateMatch = html.match(/Payment\s*Date[\s\S]{0,140}?>(\d{2}-\d{2}-\d{4}\s+\d{2}:\d{2}:\d{2})</i);
//       if (!amountMatch) return null;

//       let paidAt = new Date();
//       if (dateMatch) {
//         const [dPart, tPart] = dateMatch[1].split(/\s+/);
//         const [dd, mm, yyyy] = dPart.split('-');
//         paidAt = new Date(`${yyyy}-${mm}-${dd}T${tPart}+03:00`);
//       }
//       return {
//         amount: parseFloat(amountMatch[1].replace(/,/g, '')),
//         receiverName: receiverMatch?.[1]?.trim(),
//         receiverAccount: accountMatch?.[1]?.trim(),
//         paidAt,
//       };
//     }

//     if (provider === 'cbe') {
//       const res = await fetch(`${CBE_RECEIPT_BASE}${encodeURIComponent(txnRef)}`, { signal: controller.signal });
//       if (!res.ok) return null;
//       const html = await res.text();
//       const amountMatch = html.match(/Transferred\s*Amount[\s\S]{0,140}?([\d,]+(?:\.\d{1,2})?)\s*ETB/i);
//       const receiverMatch = html.match(/Receiver[\s\S]{0,140}?>([^<]{3,80})</i);
//       const accountMatch = html.match(/Receiver\s*Account[\s\S]{0,140}?>([0-9*]{8,20})</i);
//       if (!amountMatch) return null;

//       return {
//         amount: parseFloat(amountMatch[1].replace(/,/g, '')),
//         receiverName: receiverMatch?.[1]?.trim(),
//         receiverAccount: accountMatch?.[1]?.trim(),
//         paidAt: new Date(),
//       };
//     }
//     return null;
//   } catch {
//     return null;
//   } finally {
//     clearTimeout(timer);
//   }
// }

// export function parseInboundSms(sender: string, body: string) {
//   const normSender = sender.trim().toLowerCase();
//   if (!OFFICIAL_SMS_SENDERS.has(normSender)) return null;

//   const amountMatch = body.match(/(?:received|Credited)\s+(?:with\s+)?ETB\s+([\d,]+(?:\.\d{1,2})?)/i);
//   const refMatch = body.match(/(?:transaction\s+(?:number|ID)\s+is|Ref\s*No[.:\s]*|Txn\s*ID[.:\s]*|^)([A-Z0-9]{8,18})(?:\s+Confirmed)?/i);
//   if (!amountMatch || !refMatch) return null;

//   const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
//   if (!Number.isFinite(amount) || amount <= 0) return null;

//   const phoneMatch = body.match(/from\s+(\+?251\d{9}|09\d{8})/i);
//   const provider = normSender.startsWith('cbe') ? 'cbe' : normSender === 'mpesa' ? 'mpesa' : normSender === 'awashbank' ? 'awash' : 'telebirr';
//   return { provider, txnRef: refMatch[1].toUpperCase(), amount, senderPhone: phoneMatch?.[1] };
// }


import { AppError } from '../middleware/errorHandler';

export interface ExternalReceipt {
  amount: number;
  receiverName?: string;
  receiverAccount?: string;
  senderPhone?: string;
  paidAt: Date;
}

const MAX_RECEIPT_AGE_MS = 30 * 60 * 1000;
const OFFICIAL_SMS_SENDERS = new Set(['127', 'telebirr', 'cbe', 'cbebirr', 'mpesa', 'awashbank']);
const TELEBIRR_RECEIPT_BASE = ['https://', 'transactioninfo.ethiotelecom.et', '/receipt/'].join('');
const CBE_RECEIPT_BASE = ['https://', 'cbe.com.et:100', '/?id='].join('');

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeProvider(raw: string): string {
  const clean = raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  if (clean.startsWith('cbe')) return 'cbe';
  if (clean.includes('mpesa')) return 'mpesa';
  if (clean.includes('awash')) return 'awash';
  return clean || 'telebirr';
}

export function normalizeTxnRef(raw: string): string {
  return raw.trim().toUpperCase().replace(/^SYS-/, '');
}

export function matchesMaskedAccount(fullAccount: string | null, receiptMasked: string | undefined): boolean {
  if (!fullAccount || !receiptMasked) return true;
  const digits = fullAccount.replace(/\D/g, '');
  const masked = receiptMasked.replace(/\s+/g, '');
  if (digits.length < 8) return true;
  const localDigits = digits.startsWith('251') ? `0${digits.slice(3)}` : digits;
  const prefixMatch = masked.startsWith(digits.slice(0, 4)) || masked.startsWith(localDigits.slice(0, 4));
  return prefixMatch && masked.endsWith(digits.slice(-4));
}

export function matchesReceiverName(expectedName: string | null, actualName: string | undefined): boolean {
  if (!expectedName || !actualName) return true;
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z\u1200-\u137F\s]/g, '').trim();
  const tokens = clean(expectedName).split(/\s+/).filter((t) => t.length >= 3);
  const actual = clean(actualName);
  return tokens.length === 0 || tokens.some((token) => actual.includes(token));
}

export function assertFreshReceipt(paidAt: Date): void {
  const ageMs = Date.now() - paidAt.getTime();
  if (Number.isNaN(paidAt.getTime()) || ageMs > MAX_RECEIPT_AGE_MS || ageMs < -5 * 60 * 1000) {
    throw new AppError(400, 'EXPIRED_RECEIPT', 'Transaction receipt is older than 30 minutes or invalid');
  }
}

export async function fetchOfficialReceipt(provider: string, txnRef: string): Promise<ExternalReceipt | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    if (provider === 'telebirr') {
      const res = await fetch(`${TELEBIRR_RECEIPT_BASE}${encodeURIComponent(txnRef)}`, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'text/html' },
      });
      if (!res.ok) return null;
      const text = stripHtmlToText(await res.text());

      // Matches Telebirr table row: "<TXN_REF> 22-12-2026 11:41:37 5 Birr"
      const escapedRef = txnRef.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rowMatch = text.match(
        new RegExp(`${escapedRef}\\s+(\\d{2}-\\d{2}-\\d{4}\\s+\\d{2}:\\d{2}:\\d{2})\\s+([\\d,]+(?:\\.\\d{1,2})?)\\s*Birr`, 'i')
      );
      if (!rowMatch) return null;

      const receiverMatch = text.match(/Credited\s*Party\s*name\s+([A-Za-z\u1200-\u137F\s]{3,80}?)(?=\s+የገንዘብ|\s+Credited|\s+Transaction|$)/i);
      const accountMatch = text.match(/Credited\s*Party\s*account\s*no\s+([0-9*]{6,20})/i);

      const [dPart, tPart] = rowMatch[1].split(/\s+/);
      const [dd, mm, yyyy] = dPart.split('-');
      const paidAt = new Date(`${yyyy}-${mm}-${dd}T${tPart}+03:00`);

      return {
        amount: parseFloat(rowMatch[2].replace(/,/g, '')),
        receiverName: receiverMatch?.[1]?.trim(),
        receiverAccount: accountMatch?.[1]?.trim(),
        paidAt,
      };
    }

    if (provider === 'cbe') {
      const res = await fetch(`${CBE_RECEIPT_BASE}${encodeURIComponent(txnRef)}`, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      });
      if (!res.ok) return null;
      const text = stripHtmlToText(await res.text());
      const amountMatch = text.match(/Transferred\s*Amount\s+([\d,]+(?:\.\d{1,2})?)\s*ETB/i);
      const receiverMatch = text.match(/Receiver\s+([A-Za-z\u1200-\u137F\s]{3,80}?)(?=\s+Receiver\s*Account|\s+Payment|$)/i);
      const accountMatch = text.match(/Receiver\s*Account\s+([0-9*]{8,20})/i);
      if (!amountMatch) return null;

      return {
        amount: parseFloat(amountMatch[1].replace(/,/g, '')),
        receiverName: receiverMatch?.[1]?.trim(),
        receiverAccount: accountMatch?.[1]?.trim(),
        paidAt: new Date(),
      };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function parseInboundSms(sender: string, body: string) {
  const normSender = sender.trim().toLowerCase();
  if (!OFFICIAL_SMS_SENDERS.has(normSender)) return null;

  const amountMatch = body.match(/(?:received|Credited)\s+(?:with\s+)?ETB\s+([\d,]+(?:\.\d{1,2})?)/i);
  const refMatch = body.match(/(?:transaction\s+(?:number|ID)\s+is|Ref\s*No[.:\s]*|Txn\s*ID[.:\s]*|^)([A-Z0-9]{8,18})(?:\s+Confirmed)?/i);
  if (!amountMatch || !refMatch) return null;

  const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const phoneMatch = body.match(/from\s+(\+?251\d{9}|09\d{8})/i);
  const provider = normSender.startsWith('cbe') ? 'cbe' : normSender === 'mpesa' ? 'mpesa' : normSender === 'awashbank' ? 'awash' : 'telebirr';
  return { provider, txnRef: refMatch[1].toUpperCase(), amount, senderPhone: phoneMatch?.[1] };
}
