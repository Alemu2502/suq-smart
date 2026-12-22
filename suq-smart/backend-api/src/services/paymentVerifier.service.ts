import type { PoolClient } from '@neondatabase/serverless';
import { withTransaction } from '../db/client';
import { AppError } from '../middleware/errorHandler';
import type { ReceiverSettingsInput, SmsWebhookInput, VerifyTxnInput } from '../schemas/payment.schema';
import { equalHash, randomHex, sha256Hex } from '../utils/crypto';
import {
  assertFreshReceipt,
  fetchOfficialReceipt,
  matchesMaskedAccount,
  matchesReceiverName,
  normalizeProvider,
  normalizeTxnRef,
  parseInboundSms,
} from './paymentProviders';

export interface VerifiedPaymentResult {
  verificationId: string;
  provider: string;
  txnRef: string;
  paidAmount: number;
  expectedAmount: number;
  remainingDebt: number;
  changeDue: number;
  status: 'verified' | 'partial';
  verifyMode: 'auto_sms' | 'receipt_lookup';
  senderPhone?: string | null;
}

interface ShopReceiverRow {
  id: string;
  owner_name: string;
  owner_phone: string | null;
  cbe_account: string | null;
  cbe_account_name: string | null;
  webhook_secret: string | null;
}

export async function verifyAndClaimTransaction(
  databaseUrl: string,
  shopId: string,
  input: VerifyTxnInput
): Promise<VerifiedPaymentResult> {
  const provider = normalizeProvider(input.provider);
  const txnRef = normalizeTxnRef(input.txnRef);

  return withTransaction(databaseUrl, async (client) => {
    const shopRes = await client.query<ShopReceiverRow>(
      `SELECT id, owner_name, owner_phone, cbe_account, cbe_account_name, webhook_secret
       FROM shops WHERE id = $1::uuid LIMIT 1`,
      [shopId]
    );
    const shop = shopRes.rows[0];
    if (!shop) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found');

    const existing = await client.query<{
      id: string;
      status: 'verified' | 'unmatched' | 'partial';
      amount: string;
      sender_phone: string | null;
    }>(
      `SELECT id, status, amount::text, sender_phone
       FROM payment_verifications WHERE shop_id = $1::uuid AND txn_ref = $2 FOR UPDATE`,
      [shopId, txnRef]
    );

    const row = existing.rows[0];
    if (row && row.status !== 'unmatched') {
      throw new AppError(409, 'DUPLICATE_TXN_REF', 'This Transaction ID has already been used for another sale');
    }

    let paidAmount: number;
    let verifyMode: 'auto_sms' | 'receipt_lookup';
    let senderPhone: string | null = row?.sender_phone ?? null;

    if (row && row.status === 'unmatched') {
      paidAmount = parseFloat(row.amount);
      verifyMode = 'auto_sms';
    } else {
      const lookup = await fetchOfficialReceipt(provider, txnRef);
      const parsedSms = input.smsText ? parseInboundSms(provider === 'cbe' ? 'cbe' : '127', input.smsText) : null;
      const expectedName = provider === 'cbe' ? (shop.cbe_account_name || shop.owner_name) : shop.owner_name;
      const expectedAccount = provider === 'cbe' ? shop.cbe_account : shop.owner_phone;

      if (lookup.receipt && Number.isFinite(lookup.receipt.amount) && lookup.receipt.amount > 0) {
        assertFreshReceipt(lookup.receipt.paidAt);
        if (!matchesReceiverName(expectedName, lookup.receipt.receiverName) || !matchesMaskedAccount(expectedAccount, lookup.receipt.receiverAccount)) {
          throw new AppError(403, 'RECEIVER_MISMATCH', 'Payment receiver does not match this shop owner account');
        }
        paidAmount = lookup.receipt.amount;
        verifyMode = 'receipt_lookup';
        senderPhone = lookup.receipt.senderPhone ?? null;
      } else if (parsedSms && parsedSms.txnRef === txnRef) {
        if (parsedSms.paidAt) assertFreshReceipt(parsedSms.paidAt);
        if (parsedSms.direction === 'outgoing') {
          if (!matchesReceiverName(expectedName, parsedSms.receiverName) || !matchesMaskedAccount(expectedAccount, parsedSms.receiverAccount)) {
            throw new AppError(403, 'RECEIVER_MISMATCH', 'Customer SMS recipient does not match this shop owner');
          }
        }
        paidAmount = parsedSms.amount;
        verifyMode = 'auto_sms';
        senderPhone = parsedSms.senderPhone ?? null;
      } else if (lookup.providerUnavailable) {
        throw new AppError(
          503,
          'PROVIDER_TIMEOUT',
          `${provider.toUpperCase()} receipt server is timing out (504). Paste the SMS received on your phone or use Manual Override.`
        );
      } else {
        throw new AppError(400, 'RECEIPT_NOT_VERIFIED', 'Could not verify Transaction ID from official provider receipt');
      }
    }

    const diff = Number((input.expectedAmount - paidAmount).toFixed(2));
    if (diff > 0 && !input.allowPartial) {
      throw new AppError(400, 'INSUFFICIENT_AMOUNT', `Paid ${paidAmount} ETB is less than ${input.expectedAmount} ETB`);
    }

    const status: 'verified' | 'partial' = diff > 0 ? 'partial' : 'verified';
    const verificationId = row?.id ?? crypto.randomUUID();

    if (row) {
      await client.query(
        `UPDATE payment_verifications SET status = $2, verify_mode = $3, receiver_matched = TRUE WHERE id = $1::uuid`,
        [verificationId, status, verifyMode]
      );
    } else {
      await client.query(
        `INSERT INTO payment_verifications (
           id, shop_id, sale_id, provider, txn_ref, sender_phone, amount, verify_mode, status, receiver_matched, received_at
         ) VALUES ($1::uuid, $2::uuid, NULL, $3, $4, $5, $6, $7, $8, TRUE, NOW())`,
        [verificationId, shopId, provider, txnRef, senderPhone, paidAmount.toFixed(2), verifyMode, status]
      );
    }

    return {
      verificationId,
      provider,
      txnRef,
      paidAmount,
      expectedAmount: input.expectedAmount,
      remainingDebt: diff > 0 ? diff : 0,
      changeDue: diff < 0 ? Math.abs(diff) : 0,
      status,
      verifyMode,
      senderPhone,
    };
  });
}

export async function ingestAutoSmsWebhook(
  databaseUrl: string,
  signatureHeader: string | undefined,
  rawBody: string,
  input: SmsWebhookInput
) {
  const parsed = parseInboundSms(input.sender, input.body);
  if (!parsed || parsed.direction !== 'incoming') {
    throw new AppError(400, 'UNRECOGNIZED_SMS', 'Unrecognized incoming official payment SMS');
  }

  return withTransaction(databaseUrl, async (client: PoolClient) => {
    const shopRes = await client.query<{ webhook_secret: string | null }>(
      'SELECT webhook_secret FROM shops WHERE id = $1::uuid LIMIT 1',
      [input.shopId]
    );
    const secret = shopRes.rows[0]?.webhook_secret;
    if (!secret) throw new AppError(403, 'WEBHOOK_DISABLED', 'Auto-SMS webhook is not enabled for this shop');

    const expectedSig = await sha256Hex(`${secret}.${rawBody}`);
    if (!signatureHeader || !equalHash(signatureHeader.trim().toLowerCase(), expectedSig)) {
      throw new AppError(401, 'INVALID_WEBHOOK_SIGNATURE', 'Invalid SMS forwarder signature');
    }

    await client.query(
      `INSERT INTO payment_verifications (
         id, shop_id, sale_id, provider, txn_ref, sender_phone, amount, verify_mode, status, receiver_matched, received_at
       ) VALUES ($1::uuid, $2::uuid, NULL, $3, $4, $5, $6, 'auto_sms', 'unmatched', TRUE, $7)
       ON CONFLICT (shop_id, txn_ref) DO NOTHING`,
      [crypto.randomUUID(), input.shopId, parsed.provider, parsed.txnRef, parsed.senderPhone ?? null, parsed.amount.toFixed(2), input.receivedAt ?? new Date().toISOString()]
    );
    return { buffered: true, txnRef: parsed.txnRef, amount: parsed.amount, provider: parsed.provider };
  });
}

export async function listUnmatchedIncomingPayments(databaseUrl: string, shopId: string) {
  return withTransaction(databaseUrl, async (client) => {
    const res = await client.query<{ id: string; provider: string; txn_ref: string; amount: string; sender_phone: string | null; received_at: string }>(
      `SELECT id, provider, txn_ref, amount::text, sender_phone, received_at
       FROM payment_verifications
       WHERE shop_id = $1::uuid AND status = 'unmatched' AND received_at > NOW() - INTERVAL '30 minutes'
       ORDER BY received_at DESC LIMIT 10`,
      [shopId]
    );
    return res.rows.map((r) => ({ id: r.id, provider: r.provider, txnRef: r.txn_ref, amount: parseFloat(r.amount), senderPhone: r.sender_phone, receivedAt: r.received_at }));
  });
}

export async function getOrUpdateReceiverSettings(databaseUrl: string, shopId: string, patch?: ReceiverSettingsInput) {
  return withTransaction(databaseUrl, async (client) => {
    if (patch) {
      const nextSecret = patch.rotateWebhookSecret ? randomHex(24) : undefined;
      await client.query(
        `UPDATE shops SET cbe_account = COALESCE($2, cbe_account), cbe_account_name = COALESCE($3, cbe_account_name), webhook_secret = COALESCE($4, webhook_secret) WHERE id = $1::uuid`,
        [shopId, patch.cbeAccount ?? null, patch.cbeAccountName ?? null, nextSecret ?? null]
      );
    }
    const res = await client.query<ShopReceiverRow>(
      `SELECT id, owner_name, owner_phone, cbe_account, cbe_account_name, webhook_secret FROM shops WHERE id = $1::uuid LIMIT 1`,
      [shopId]
    );
    const row = res.rows[0];
    if (!row) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found');
    return { ownerName: row.owner_name, ownerPhone: row.owner_phone, cbeAccount: row.cbe_account, cbeAccountName: row.cbe_account_name, webhookSecret: row.webhook_secret };
  });
}
