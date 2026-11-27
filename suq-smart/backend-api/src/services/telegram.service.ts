import { PoolClient } from '@neondatabase/serverless';
import { withDbClient } from '../db/client';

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
): Promise<{ success: boolean; shopName?: string }> {
  return withDbClient(databaseUrl, async (client: PoolClient) => {
    const res = await client.query<{ shop_name: string }>(
      `UPDATE shops
       SET telegram_chat_id = $1
       WHERE UPPER(referral_code) = UPPER($2)
         AND (telegram_chat_id IS NULL OR telegram_chat_id = $1)
         AND NOT EXISTS (
           SELECT 1 FROM shops AS linked
           WHERE linked.telegram_chat_id = $1 AND linked.id <> shops.id
         )
       RETURNING shop_name`,
      [chatId, referralCode.trim()]
    );
    if ((res.rowCount ?? 0) > 0) {
      return { success: true, shopName: res.rows[0].shop_name };
    }
    return { success: false };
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
