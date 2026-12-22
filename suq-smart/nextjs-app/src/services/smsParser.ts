// import { PaymentProvider } from '@/types/pos';

// export interface ParsedPaymentSMS {
//   provider: PaymentProvider;
//   txnRef: string;
//   amount: number;
//   senderPhone?: string;
// }

// const OFFICIAL_SENDERS = new Set(['127', 'telebirr', 'cbe', 'cbebirr', 'mpesa']);

// function isSpoofedPhoneNumber(sender: string): boolean {
//   const cleaned = sender.replace(/[\s-]/g, '');
//   return /^(\+?251|09|07)\d{8}$/.test(cleaned);
// }

// export function parsePaymentSMS(
//   rawSender: string,
//   rawBody: string
// ): ParsedPaymentSMS | null {
//   const sender = rawSender.trim();
//   if (!sender || isSpoofedPhoneNumber(sender)) {
//     return null;
//   }

//   const normalizedSender = sender.toLowerCase();
//   if (!OFFICIAL_SENDERS.has(normalizedSender)) {
//     return null;
//   }

//   const body = rawBody.trim();

//   if (normalizedSender === '127' || normalizedSender === 'telebirr') {
//     return parseTelebirr(body);
//   }

//   if (normalizedSender === 'cbe' || normalizedSender === 'cbebirr') {
//     return parseCbe(body);
//   }

//   if (normalizedSender === 'mpesa') {
//     return parseMpesa(body);
//   }

//   return null;
// }

// function parseTelebirr(body: string): ParsedPaymentSMS | null {
//   const amountMatch = body.match(/received\s+ETB\s+([\d,]+(?:\.\d{1,2})?)/i);
//   const refMatch = body.match(/transaction\s+(?:number|ID)\s+is\s+([A-Z0-9]{8,16})/i);
//   if (!amountMatch || !refMatch) return null;

//   const phoneMatch = body.match(/from\s+(\+?251\d{9}|09\d{8})/i);
//   const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
//   if (!Number.isFinite(amount) || amount <= 0) return null;

//   return {
//     provider: 'telebirr',
//     txnRef: refMatch[1].toUpperCase(),
//     amount,
//     senderPhone: phoneMatch?.[1],
//   };
// }

// function parseCbe(body: string): ParsedPaymentSMS | null {
//   const amountMatch = body.match(/(?:Credited|received)\s+(?:with\s+)?ETB\s+([\d,]+(?:\.\d{1,2})?)/i);
//   const refMatch = body.match(/(?:Ref\s*No|Txn\s*ID|FT)[.:\s]*([A-Z0-9]{10,16})/i);
//   if (!amountMatch || !refMatch) return null;

//   const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
//   if (!Number.isFinite(amount) || amount <= 0) return null;

//   return {
//     provider: 'cbe',
//     txnRef: refMatch[1].toUpperCase(),
//     amount,
//   };
// }

// function parseMpesa(body: string): ParsedPaymentSMS | null {
//   const amountMatch = body.match(/received\s+ETB\s+([\d,]+(?:\.\d{1,2})?)/i);
//   const refMatch = body.match(/^([A-Z0-9]{10})\s+Confirmed/i);
//   if (!amountMatch || !refMatch) return null;

//   const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
//   if (!Number.isFinite(amount) || amount <= 0) return null;

//   return {
//     provider: 'mpesa',
//     txnRef: refMatch[1].toUpperCase(),
//     amount,
//   };
// }


import { PaymentProvider } from '@/types/pos';

export interface ParsedPaymentSMS {
  provider: PaymentProvider;
  txnRef: string;
  amount: number;
  senderPhone?: string;
}

const OFFICIAL_SENDERS = new Set(['127', 'telebirr', 'cbe', 'cbebirr', 'mpesa']);

function isSpoofedPhoneNumber(sender: string): boolean {
  const cleaned = sender.replace(/[\s-]/g, '');
  return /^(\+?251|09|07)\d{8}$/.test(cleaned);
}

export function parsePaymentSMS(
  rawSender: string,
  rawBody: string
): ParsedPaymentSMS | null {
  const sender = rawSender.trim();
  if (!sender || isSpoofedPhoneNumber(sender)) {
    return null;
  }

  const normalizedSender = sender.toLowerCase();
  if (!OFFICIAL_SENDERS.has(normalizedSender)) {
    return null;
  }

  const body = rawBody.trim().replace(/\s+/g, ' ');

  if (normalizedSender === '127' || normalizedSender === 'telebirr') {
    return parseTelebirr(body);
  }

  if (normalizedSender === 'cbe' || normalizedSender === 'cbebirr') {
    return parseCbe(body);
  }

  if (normalizedSender === 'mpesa') {
    return parseMpesa(body);
  }

  return null;
}

function parseTelebirr(body: string): ParsedPaymentSMS | null {
  const amountMatch = body.match(/(?:received|transferred)\s+ETB\s+([\d,]+(?:\.\d{1,2})?)/i);
  const refMatch = body.match(/transaction\s+(?:number|ID)\s+is\s+([A-Z0-9]{8,18})/i);
  if (!amountMatch || !refMatch) return null;

  const phoneMatch = body.match(/from\s+[^()]*\(?(\+?251[\d*]{7,10}|09[\d*]{6,8})\)?/i);
  const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) return null;

  return {
    provider: 'telebirr',
    txnRef: refMatch[1].toUpperCase(),
    amount,
    senderPhone: phoneMatch?.[1],
  };
}

function parseCbe(body: string): ParsedPaymentSMS | null {
  const amountMatch = body.match(/(?:Credited\s+with|Debited\s+with|received|transferred)\s+ETB\s+([\d,]+(?:\.\d{1,2})?)/i);
  const refMatch = body.match(/(?:Ref\s*No|Txn\s*ID|transaction\s+(?:number|ID)\s+is|id=)[.:\s]*([A-Z0-9]{8,18})/i);
  if (!amountMatch || !refMatch) return null;

  const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) return null;

  return {
    provider: 'cbe',
    txnRef: refMatch[1].toUpperCase(),
    amount,
  };
}

function parseMpesa(body: string): ParsedPaymentSMS | null {
  const amountMatch = body.match(/(?:received|sent)\s+ETB\s+([\d,]+(?:\.\d{1,2})?)/i);
  const refMatch = body.match(/^([A-Z0-9]{10})\s+Confirmed/i);
  if (!amountMatch || !refMatch) return null;

  const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) return null;

  return {
    provider: 'mpesa',
    txnRef: refMatch[1].toUpperCase(),
    amount,
  };
}
