import { PoolClient } from '@neondatabase/serverless';
import { withTransaction } from '../db/client';
import { AppError } from '../middleware/errorHandler';

export interface TelegramInlineButton {
  text: string;
  callback_data: string;
}

interface TelegramMessageOptions {
  inlineKeyboard?: TelegramInlineButton[][];
  parseMode?: 'Markdown' | 'HTML' | null;
}

export async function bindTelegramChatId(
  databaseUrl: string,
  chatId: number,
  referralCode: string
): Promise<
  | { status: 'linked'; shopName: string }
  | { status: 'pending' }
  | { status: 'failed' }
> {
  const code = referralCode.trim().toUpperCase();
  if (!/^[A-Z0-9-]{1,20}$/.test(code)) return { status: 'failed' };

  return withTransaction(databaseUrl, async (client: PoolClient) => {
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`telegram-referral:${code}`]);

    const res = await client.query<{ shop_name: string }>(
      `UPDATE shops
       SET telegram_chat_id = $1::bigint,
           language = COALESCE(
             (SELECT language FROM telegram_chat_settings WHERE chat_id = $1::bigint),
             shops.language
           )
       WHERE UPPER(referral_code) = $2
         AND (telegram_chat_id IS NULL OR telegram_chat_id = $1::bigint)
         AND NOT EXISTS (
           SELECT 1 FROM shops AS linked
           WHERE linked.telegram_chat_id = $1::bigint AND linked.id <> shops.id
         )
       RETURNING shop_name`,
      [String(chatId), code]
    );
    if ((res.rowCount ?? 0) > 0) {
      return { status: 'linked', shopName: res.rows[0].shop_name };
    }

    const shopExists = await client.query(
      'SELECT 1 FROM shops WHERE UPPER(referral_code) = $1 LIMIT 1',
      [code]
    );
    if ((shopExists.rowCount ?? 0) > 0) return { status: 'failed' };

    const chatAlreadyLinked = await client.query(
      'SELECT 1 FROM shops WHERE telegram_chat_id = $1::bigint LIMIT 1',
      [String(chatId)]
    );
    if ((chatAlreadyLinked.rowCount ?? 0) > 0) return { status: 'failed' };

    const pendingTable = await client.query<{ exists: boolean }>(
      "SELECT to_regclass('public.telegram_pending_links') IS NOT NULL AS exists"
    );
    if (!pendingTable.rows[0]?.exists) {
      throw new AppError(503, 'TELEGRAM_LINK_MIGRATION_REQUIRED', 'Apply migration 0003 before linking an unsynced shop');
    }

    const pending = await client.query(
      `INSERT INTO telegram_pending_links (referral_code, chat_id)
       VALUES ($1, $2::bigint)
       ON CONFLICT DO NOTHING
       RETURNING referral_code`,
      [code, String(chatId)]
    );
    if ((pending.rowCount ?? 0) > 0) return { status: 'pending' };

    const existingPending = await client.query(
      'SELECT 1 FROM telegram_pending_links WHERE referral_code = $1 AND chat_id = $2::bigint',
      [code, String(chatId)]
    );
    return (existingPending.rowCount ?? 0) > 0 ? { status: 'pending' } : { status: 'failed' };
  });
}

export async function sendTelegramMessage(
  token: string,
  chatId: number,
  text: string,
  options: TelegramMessageOptions = {}
): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        ...(options.parseMode === null ? {} : { parse_mode: options.parseMode ?? 'Markdown' }),
        ...(options.inlineKeyboard ? { reply_markup: { inline_keyboard: options.inlineKeyboard } } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return false;
    const result = await res.json() as { ok?: boolean };
    return result.ok === true;
  } catch {
    return false;
  }
}

export async function answerTelegramCallback(token: string, callbackQueryId: string): Promise<void> {
  await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ callback_query_id: callbackQueryId }),
    signal: AbortSignal.timeout(8000),
  });
}
