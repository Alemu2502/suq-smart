import { withDbClient, withTransaction } from '../db/client';
import type { AppBindings } from '../types/env';
import { sendTelegramMessage, type TelegramInlineButton } from './telegram.service';
import { BOT_COPY } from './telegramBot.copy';
import { getDateRange, money, splitCreditBalance, subtractMoney, sumCreditCollected } from './telegramBot.math';

export type BotLanguage = 'am' | 'om' | 'ti' | 'en';
export type BotCommand = 'daily' | 'weekly' | 'monthly' | 'alltime' | 'custom' | 'credit' | 'stock' | 'expenses';

export interface TelegramShop {
  id: string;
  shopName: string;
  subCity: string;
}

export function menuKeyboard(_lang: BotLanguage): TelegramInlineButton[][] {
  return [];
}

export function languageKeyboard(lang: BotLanguage): TelegramInlineButton[][] {
  return [[
    { text: BOT_COPY[lang].languages.am, callback_data: 'lang:am' },
    { text: BOT_COPY[lang].languages.om, callback_data: 'lang:om' },
    { text: BOT_COPY[lang].languages.ti, callback_data: 'lang:ti' },
    { text: BOT_COPY[lang].languages.en, callback_data: 'lang:en' },
  ]];
}

export async function getTelegramLanguage(databaseUrl: string, chatId: number): Promise<BotLanguage> {
  return withDbClient(databaseUrl, async (client) => {
    const result = await client.query<{ language: BotLanguage | null }>(
      `SELECT COALESCE(settings.language, shop.language, 'am') AS language
       FROM (SELECT $1::bigint AS chat_id) AS requested
       LEFT JOIN telegram_chat_settings AS settings ON settings.chat_id = requested.chat_id
       LEFT JOIN shops AS shop ON shop.telegram_chat_id = requested.chat_id`,
      [String(chatId)]
    );
    return result.rows[0]?.language ?? 'am';
  });
}

export async function setTelegramLanguage(databaseUrl: string, chatId: number, lang: BotLanguage): Promise<void> {
  await withTransaction(databaseUrl, async (client) => {
    await client.query(
      `INSERT INTO telegram_chat_settings (chat_id, language) VALUES ($1::bigint, $2)
       ON CONFLICT (chat_id) DO UPDATE SET language = EXCLUDED.language, updated_at = NOW()`,
      [String(chatId), lang]
    );
    await client.query('UPDATE shops SET language = $2 WHERE telegram_chat_id = $1::bigint', [String(chatId), lang]);
  });
}

export async function getTelegramShop(databaseUrl: string, chatId: number): Promise<TelegramShop | null> {
  return withDbClient(databaseUrl, async (client) => {
    const result = await client.query<{ id: string; shop_name: string; sub_city: string }>(
      `SELECT id::text, shop_name, sub_city FROM shops WHERE telegram_chat_id = $1::bigint LIMIT 1`,
      [String(chatId)]
    );
    const shop = result.rows[0];
    return shop ? { id: shop.id, shopName: shop.shop_name, subCity: shop.sub_city } : null;
  });
}

async function reportReply(databaseUrl: string, shop: TelegramShop, command: BotCommand, args: string, lang: BotLanguage): Promise<string> {
  const range = getDateRange(command, args, lang);
  if (!range) return BOT_COPY[lang].customHint;
  return withDbClient(databaseUrl, async (client) => {
    const [summary, customerRows] = await Promise.all([
      client.query<{ sales: string; profit: string; cash: string; digital: string; credit: string; expenses: string }>(
        `SELECT
           COALESCE(SUM(total_amount) FILTER (WHERE status = 'completed' AND payment_method = 'cash'), 0)::text AS cash,
           COALESCE(SUM(total_amount) FILTER (WHERE status = 'completed' AND payment_method = 'telebirr'), 0)::text AS digital,
           COALESCE(SUM(total_amount) FILTER (WHERE status = 'completed' AND payment_method = 'credit'), 0)::text AS credit,
           COALESCE(SUM(total_amount) FILTER (WHERE status = 'completed'), 0)::text AS sales,
           COALESCE(SUM(total_profit) FILTER (WHERE status = 'completed'), 0)::text AS profit,
           (SELECT COALESCE(SUM(amount), 0)::text FROM expenses
            WHERE shop_id = $1::uuid
              AND ($2::timestamptz IS NULL OR created_at >= $2::timestamptz)
              AND ($3::timestamptz IS NULL OR created_at < $3::timestamptz)) AS expenses
         FROM sales
         WHERE shop_id = $1::uuid
           AND ($2::timestamptz IS NULL OR created_at >= $2::timestamptz)
           AND ($3::timestamptz IS NULL OR created_at < $3::timestamptz)`,
        [shop.id, range.start, range.end]
      ),
      client.query<{ entries_json: unknown }>('SELECT entries_json FROM customers WHERE shop_id = $1::uuid', [shop.id]),
    ]);
    const row = summary.rows[0];
    const copy = BOT_COPY[lang];
    const net = subtractMoney(row.profit, row.expenses);
    const collected = sumCreditCollected(customerRows.rows, range.start, range.end);
    return `${copy.report} — ${shop.shopName}\n${shop.subCity} · ${range.label}\n\n${copy.sales}: ${money(row.sales)}\n${copy.expenses}: ${money(row.expenses)}\n${copy.collected}: ${money(collected)}\n${copy.net}: ${money(net)}\n\n${copy.cash}: ${money(row.cash)}\n${copy.digital}: ${money(row.digital)}\n${copy.debt}: ${money(row.credit)}`;
  });
}

export async function getBotCommandReply(
  databaseUrl: string,
  shop: TelegramShop,
  command: BotCommand,
  args: string,
  lang: BotLanguage
): Promise<string> {
  const copy = BOT_COPY[lang];
  if (['daily', 'weekly', 'monthly', 'alltime', 'custom'].includes(command)) {
    return reportReply(databaseUrl, shop, command, args, lang);
  }

  return withDbClient(databaseUrl, async (client) => {
    if (command === 'credit') {
      const rows = await client.query<{ name: string; total_debt: string; entries_json: unknown }>(
        `SELECT name, total_debt::text, entries_json FROM customers WHERE shop_id = $1::uuid AND total_debt > 0 ORDER BY updated_at DESC LIMIT 15`,
        [shop.id]
      );
      if (!rows.rowCount) return copy.noData;
      const lines = rows.rows.map((row) => {
        const split = splitCreditBalance(row.entries_json, Number(row.total_debt));
        return `• ${row.name}: ${copy.dubie} ${money(split.dubie)} · ${copy.loan} ${money(split.bidr)}`;
      });
      return `${copy.credit} — ${shop.shopName}\n\n${lines.join('\n')}`;
    }

    if (command === 'stock') {
      const [countsRes, recentRes, lowRes] = await Promise.all([
        client.query<{ total_items: string; total_units: string }>(`SELECT COUNT(*)::text AS total_items, COALESCE(SUM(stock_qty), 0)::text AS total_units FROM products WHERE shop_id = $1::uuid`, [shop.id]),
        client.query<{ name_am: string; stock_qty: string; selling_price: string }>(`SELECT name_am, stock_qty::text, selling_price::text FROM products WHERE shop_id = $1::uuid ORDER BY updated_at DESC LIMIT 10`, [shop.id]),
        client.query<{ name_am: string; stock_qty: string; min_stock_alert: number }>(`SELECT name_am, stock_qty::text, min_stock_alert FROM products WHERE shop_id = $1::uuid AND stock_qty <= min_stock_alert ORDER BY stock_qty ASC LIMIT 10`, [shop.id]),
      ]);
      const counts = countsRes.rows[0];
      const header = `${copy.stock} — ${shop.shopName}\n${copy.stockOverview}: ${counts?.total_items ?? '0'} (${Number(counts?.total_units ?? 0).toLocaleString()} units)`;
      if (!recentRes.rowCount) return `${header}\n\n${copy.noData}`;
      const recentLines = recentRes.rows.map((row) => `• ${row.name_am}: ${row.stock_qty} (${money(row.selling_price)})`);
      const lowSection = lowRes.rowCount
        ? `\n\n${copy.lowStockHeader}:\n${lowRes.rows.map((row) => `⚠️ ${row.name_am}: ${row.stock_qty} (min ${row.min_stock_alert})`).join('\n')}`
        : `\n\n${copy.noLowStock}`;
      return `${header}\n\n${recentLines.join('\n')}${lowSection}`;
    }

    const monthRange = getDateRange('monthly', '', lang);
    if (!monthRange) return copy.noData;
    const [total, rows] = await Promise.all([
      client.query<{ total: string }>(`SELECT COALESCE(SUM(amount), 0)::text AS total FROM expenses WHERE shop_id = $1::uuid AND created_at >= $2::timestamptz AND created_at < $3::timestamptz`, [shop.id, monthRange.start, monthRange.end]),
      client.query<{ label: string; amount: string }>(`SELECT label, amount::text FROM expenses WHERE shop_id = $1::uuid AND created_at >= $2::timestamptz AND created_at < $3::timestamptz ORDER BY created_at DESC LIMIT 10`, [shop.id, monthRange.start, monthRange.end]),
    ]);
    const lines = rows.rows.map((row) => `• ${row.label}: ${money(row.amount)}`);
    return `${copy.expenseList} — ${shop.shopName}\n${copy.expenses} (${monthRange.label}): ${money(total.rows[0]?.total ?? 0)}\n\n${lines.join('\n') || copy.noData}`;
  });
}

export async function sendNightlySummaries(env: AppBindings): Promise<void> {
  if (!env.DATABASE_URL || !env.TELEGRAM_BOT_TOKEN) return;
  const shops = await withDbClient(env.DATABASE_URL, async (client) => {
    const res = await client.query<{
      id: string;
      shop_name: string;
      sub_city: string;
      telegram_chat_id: string;
      language: BotLanguage | null;
    }>(
      `SELECT id::text, shop_name, sub_city, telegram_chat_id::text, language
       FROM shops
       WHERE is_verified = TRUE AND telegram_chat_id IS NOT NULL`
    );
    return res.rows;
  });

  for (const row of shops) {
    const lang: BotLanguage = row.language ?? 'am';
    const text = await reportReply(
      env.DATABASE_URL,
      { id: row.id, shopName: row.shop_name, subCity: row.sub_city },
      'daily',
      '',
      lang
    );
    await sendTelegramMessage(env.TELEGRAM_BOT_TOKEN, Number(row.telegram_chat_id), text).catch(() => undefined);
  }
}
