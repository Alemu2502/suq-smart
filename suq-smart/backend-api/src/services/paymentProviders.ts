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

export interface ReceiptLookupOutcome {
  receipt: ExternalReceipt | null;
  providerUnavailable: boolean;
}

export interface ParsedPaymentSmsDetail {
  provider: string;
  txnRef: string;
  amount: number;
  direction: 'incoming' | 'outgoing';
  receiverName?: string;
  receiverAccount?: string;
  senderPhone?: string;
  paidAt?: Date;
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
  const trimmed = raw.trim();
  const urlRef = trimmed.match(/(?:\/receipt\/|[?&]id=)([A-Z0-9]{8,20})/i)?.[1];
  return (urlRef ?? trimmed).toUpperCase().replace(/^SYS-/, '');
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

function parseAddisReceiptDate(dateStr: string): Date {
  const [dPart, tPart] = dateStr.trim().split(/\s+/);
  const [dd, mm, yyyy] = dPart.replace(/\//g, '-').split('-');
  const [hhStr, minStr, secStr] = tPart.split(':');
  const hh = parseInt(hhStr, 10);
  const candidate24 = new Date(`${yyyy}-${mm}-${dd}T${hhStr}:${minStr}:${secStr}+03:00`);
  if (hh >= 1 && hh <= 11 && Date.now() - candidate24.getTime() > 10 * 60 * 60 * 1000) {
    const pmHour = String(hh + 12).padStart(2, '0');
    return new Date(`${yyyy}-${mm}-${dd}T${pmHour}:${minStr}:${secStr}+03:00`);
  }
  return candidate24;
}

async function fetchWithRetry(url: string): Promise<Response> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'text/html,application/pdf,*/*' },
      });
      if (res.status < 500 || attempt === 1) return res;
    } catch (err) {
      if (attempt === 1) throw err;
    } finally {
      clearTimeout(timer);
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('UNREACHABLE');
}

export async function fetchOfficialReceipt(provider: string, txnRef: string): Promise<ReceiptLookupOutcome> {
  try {
    if (provider === 'telebirr') {
      const res = await fetchWithRetry(`${TELEBIRR_RECEIPT_BASE}${encodeURIComponent(txnRef)}`);
      if (res.status >= 500) return { receipt: null, providerUnavailable: true };
      if (!res.ok) return { receipt: null, providerUnavailable: false };

      const text = stripHtmlToText(await res.text());
      const escapedRef = txnRef.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rowMatch = text.match(
        new RegExp(`${escapedRef}\\s+(\\d{2}-\\d{2}-\\d{4}\\s+\\d{2}:\\d{2}:\\d{2})\\s+([\\d,]+(?:\\.\\d{1,2})?)\\s*Birr`, 'i')
      );
      if (!rowMatch) return { receipt: null, providerUnavailable: false };

      const receiverMatch = text.match(/Credited\s*Party\s*name\s+([A-Za-z\u1200-\u137F\s]{3,80}?)(?=\s+የገንዘብ|\s+Credited|\s+Transaction|$)/i);
      const accountMatch = text.match(/Credited\s*Party\s*account\s*no\s+([0-9*]{6,20})/i);

      return {
        receipt: {
          amount: parseFloat(rowMatch[2].replace(/,/g, '')),
          receiverName: receiverMatch?.[1]?.trim(),
          receiverAccount: accountMatch?.[1]?.trim(),
          paidAt: parseAddisReceiptDate(rowMatch[1]),
        },
        providerUnavailable: false,
      };
    }

    if (provider === 'cbe') {
      const res = await fetchWithRetry(`${CBE_RECEIPT_BASE}${encodeURIComponent(txnRef)}`);
      if (res.status >= 500) return { receipt: null, providerUnavailable: true };
      if (!res.ok) return { receipt: null, providerUnavailable: false };

      const rawText = stripHtmlToText(await res.text());
      const amountMatch = rawText.match(/(?:Transferred\s*Amount|Amount)\s*:?\s*([\d,]+(?:\.\d{1,2})?)\s*ETB/i);
      const receiverMatch = rawText.match(/Receiver\s*:?\s*([A-Za-z\u1200-\u137F\s]{3,80}?)(?=\s+Receiver\s*Account|\s+Account|\s+Payment|$)/i);
      const accountMatch = rawText.match(/Receiver\s*Account\s*:?\s*([0-9*]{8,20})/i);
      if (!amountMatch) return { receipt: null, providerUnavailable: false };

      return {
        receipt: {
          amount: parseFloat(amountMatch[1].replace(/,/g, '')),
          receiverName: receiverMatch?.[1]?.trim(),
          receiverAccount: accountMatch?.[1]?.trim(),
          paidAt: new Date(),
        },
        providerUnavailable: false,
      };
    }

    return { receipt: null, providerUnavailable: false };
  } catch {
    return { receipt: null, providerUnavailable: true };
  }
}

export function parseInboundSms(sender: string, rawBody: string): ParsedPaymentSmsDetail | null {
  const normSender = sender.trim().toLowerCase();
  if (!OFFICIAL_SMS_SENDERS.has(normSender)) return null;

  const body = rawBody.trim().replace(/\s+/g, ' ');
  const amountMatch = body.match(/(?:received|transferred|Credited\s+with|Debited\s+with)\s+ETB\s+([\d,]+(?:\.\d{1,2})?)/i);
  const refMatch = body.match(/(?:transaction\s+(?:number|ID)\s+is|Ref\s*No[.:\s]*|Txn\s*ID[.:\s]*|id=)\s*([A-Z0-9]{8,18})/i);
  if (!amountMatch || !refMatch) return null;

  const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const isOutgoing = /(?:transferred|Debited\s+with)\s+ETB/i.test(body);
  const toMatch = body.match(/(?:to|Transfer\s+to)\s+([A-Za-z\u1200-\u137F\s]{2,80}?)\s*\(([0-9*]{6,20})\)/i);
  const fromPhoneMatch = body.match(/from\s+[^()]*\(?(\+?251[\d*]{7,10}|09[\d*]{6,8})\)?/i);
  const dateMatch = body.match(/on\s+(\d{2}[/-]\d{2}[/-]\d{4}\s+\d{2}:\d{2}:\d{2})/i);
  const provider = normSender.startsWith('cbe') ? 'cbe' : normSender === 'mpesa' ? 'mpesa' : normSender === 'awashbank' ? 'awash' : 'telebirr';

  return {
    provider,
    txnRef: refMatch[1].toUpperCase(),
    amount,
    direction: isOutgoing ? 'outgoing' : 'incoming',
    receiverName: toMatch?.[1]?.trim(),
    receiverAccount: toMatch?.[2]?.trim(),
    senderPhone: fromPhoneMatch?.[1],
    paidAt: dateMatch ? parseAddisReceiptDate(dateMatch[1]) : undefined,
  };
}
