import { withTransaction } from '../db/client';
import { phoneVariants, sha256Hex, tryNormalizeEtPhone } from '../utils/crypto';

export interface TelegramInlineButton {
  text: string;
  callback_data: string;
}

export interface TelegramReplyButton {
  text: string;
  request_contact?: boolean;
}

interface TelegramMessageOptions {
  inlineKeyboard?: TelegramInlineButton[][];
  replyKeyboard?: TelegramReplyButton[][];
  removeKeyboard?: boolean;
  parseMode?: 'Markdown' | 'HTML' | null;
}

export async function bindTelegramByPhone(
  databaseUrl: string,
  chatId: number,
  rawPhone: string
): Promise<{ status: 'linked'; shopId: string; shopName: string; isVerified: boolean } | { status: 'not_found' } | { status: 'conflict' }> {
  const normalized = tryNormalizeEtPhone(rawPhone);
  if (!normalized) return { status: 'not_found' };

  return withTransaction(databaseUrl, async (client) => {
    const existingForChat = await client.query<{ id: string }>(
      'SELECT id FROM shops WHERE telegram_chat_id = $1::bigint LIMIT 1',
      [String(chatId)]
    );
    const variants = phoneVariants(normalized);
    const target = await client.query<{ id: string; shop_name: string; telegram_chat_id: string | null; is_verified: boolean }>(
      `SELECT id::text, shop_name, telegram_chat_id::text, is_verified
       FROM shops
       WHERE owner_phone = ANY($1::text[])
       LIMIT 1
       FOR UPDATE`,
      [variants]
    );
    const shop = target.rows[0];
    if (!shop) return { status: 'not_found' };

    if (
      (existingForChat.rows[0] && existingForChat.rows[0].id !== shop.id) ||
      (shop.telegram_chat_id && shop.telegram_chat_id !== String(chatId))
    ) {
      return { status: 'conflict' };
    }

    await client.query(
      `UPDATE shops
       SET telegram_chat_id = $1::bigint,
           language = COALESCE(
             (SELECT language FROM telegram_chat_settings WHERE chat_id = $1::bigint),
             shops.language
           )
       WHERE id = $2::uuid`,
      [String(chatId), shop.id]
    );
    return { status: 'linked', shopId: shop.id, shopName: shop.shop_name, isVerified: shop.is_verified };
  });
}

export async function bindTelegramByLinkToken(
  databaseUrl: string,
  chatId: number,
  rawToken: string
): Promise<{ status: 'linked'; shopId: string; shopName: string; isVerified: boolean } | { status: 'invalid' } | { status: 'conflict' }> {
  const token = rawToken.trim().toUpperCase();
  if (!/^[A-Z0-9]{6,16}$/.test(token)) return { status: 'invalid' };
  const tokenHash = await sha256Hex(`telegram_link:${token}`);

  return withTransaction(databaseUrl, async (client) => {
    const codeRes = await client.query<{ id: string; shop_id: string }>(
      `SELECT id::text, shop_id::text
       FROM auth_otp_codes
       WHERE purpose = 'telegram_link'
         AND code_hash = $1
         AND consumed_at IS NULL
         AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [tokenHash]
    );
    const tokenRow = codeRes.rows[0];
    if (!tokenRow) return { status: 'invalid' };

    const chatConflict = await client.query<{ id: string }>(
      'SELECT id FROM shops WHERE telegram_chat_id = $1::bigint AND id <> $2::uuid LIMIT 1',
      [String(chatId), tokenRow.shop_id]
    );
    if ((chatConflict.rowCount ?? 0) > 0) return { status: 'conflict' };

    const shopRes = await client.query<{ id: string; shop_name: string; is_verified: boolean }>(
      `UPDATE shops
       SET telegram_chat_id = $1::bigint,
           language = COALESCE(
             (SELECT language FROM telegram_chat_settings WHERE chat_id = $1::bigint),
             shops.language
           )
       WHERE id = $2::uuid
       RETURNING id::text, shop_name, is_verified`,
      [String(chatId), tokenRow.shop_id]
    );
    if (!shopRes.rows[0]) return { status: 'invalid' };

    await client.query('UPDATE auth_otp_codes SET consumed_at = NOW() WHERE id = $1::uuid', [tokenRow.id]);
    return {
      status: 'linked',
      shopId: shopRes.rows[0].id,
      shopName: shopRes.rows[0].shop_name,
      isVerified: shopRes.rows[0].is_verified,
    };
  });
}

export async function sendTelegramMessage(
  token: string,
  chatId: number,
  text: string,
  options: TelegramMessageOptions = {}
): Promise<boolean> {
  try {
    const replyMarkup = options.inlineKeyboard
      ? { inline_keyboard: options.inlineKeyboard }
      : options.replyKeyboard
        ? { keyboard: options.replyKeyboard, resize_keyboard: true, one_time_keyboard: true }
        : options.removeKeyboard
          ? { remove_keyboard: true }
          : undefined;

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        ...(options.parseMode === null ? {} : { parse_mode: options.parseMode ?? 'Markdown' }),
        ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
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
  }).catch(() => undefined);
}
