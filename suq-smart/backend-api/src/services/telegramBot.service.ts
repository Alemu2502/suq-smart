import { withDbClient } from '../db/client';
import type { TelegramInlineButton } from './telegram.service';
import { BOT_COPY } from './telegramBot.copy';

export type BotLanguage = 'am' | 'om' | 'ti' | 'en';
export type BotCommand = 'daily' | 'weekly' | 'monthly' | 'alltime' | 'custom' | 'credit' | 'stock' | 'expenses';

export interface TelegramShop {
  id: string;
  shopName: string;
  subCity: string;
}

interface DateRange {
  start: string | null;
  end: string | null;
  label: string;
}

export function menuKeyboard(lang: BotLanguage): TelegramInlineButton[][] {
  const labels = BOT_COPY[lang].buttons;
  return [
    [{ text: labels.today, callback_data: '/daily' }, { text: labels.week, callback_data: '/weekly' }],
    [{ text: labels.month, callback_data: '/monthly' }, { text: labels.all, callback_data: '/alltime' }],
    [{ text: labels.custom, callback_data: '/custom' }, { text: labels.credit, callback_data: '/credit' }],
    [{ text: labels.stock, callback_data: '/stock' }, { text: labels.expenses, callback_data: '/expenses' }],
    [
      { text: labels.help, callback_data: '/help' },
      { text: labels.menu, callback_data: '/menu' },
      { text: labels.language, callback_data: '/lang' },
    ],
  ];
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
    const result = await client.query<{ language: BotLanguage }>(
      'SELECT language FROM telegram_chat_settings WHERE chat_id = $1::bigint',
      [String(chatId)]
    );
    return result.rows[0]?.language ?? 'am';
  });
}

export async function setTelegramLanguage(databaseUrl: string, chatId: number, lang: BotLanguage): Promise<void> {
  await withDbClient(databaseUrl, async (client) => {
    await client.query(
      `INSERT INTO telegram_chat_settings (chat_id, language) VALUES ($1::bigint, $2)
       ON CONFLICT (chat_id) DO UPDATE SET language = EXCLUDED.language, updated_at = NOW()`,
      [String(chatId), lang]
    );
  });
}

export async function getTelegramShop(databaseUrl: string, chatId: number): Promise<TelegramShop | null> {
  return withDbClient(databaseUrl, async (client) => {
    const result = await client.query<{ id: string; shop_name: string; sub_city: string }>(
      `SELECT id::text, shop_name, sub_city
       FROM shops WHERE telegram_chat_id = $1::bigint LIMIT 1`,
      [String(chatId)]
    );
    const shop = result.rows[0];
    return shop ? { id: shop.id, shopName: shop.shop_name, subCity: shop.sub_city } : null;
  });
}

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`;
}

function todayInAddis(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Addis_Ababa', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getDateRange(command: BotCommand, args: string): DateRange | null {
  const today = todayInAddis();
  if (command === 'alltime') return { start: null, end: null, label: 'All time' };
  if (command === 'custom') {
    const [from, to, ...extra] = args.trim().split(/\s+/);
    if (!from || !to || extra.length || !isValidDate(from) || !isValidDate(to) || from > to) return null;
    return { start: `${from}T00:00:00+03:00`, end: `${addDays(to, 1)}T00:00:00+03:00`, label: `${from} – ${to}` };
  }
  if (command === 'daily') return { start: `${today}T00:00:00+03:00`, end: `${addDays(today, 1)}T00:00:00+03:00`, label: today };
  if (command === 'weekly') {
    const utcDay = new Date(`${today}T00:00:00Z`).getUTCDay();
    const monday = addDays(today, -((utcDay + 6) % 7));
    return { start: `${monday}T00:00:00+03:00`, end: `${addDays(today, 1)}T00:00:00+03:00`, label: `${monday} – ${today}` };
  }
  const monthStart = `${today.slice(0, 7)}-01`;
  return { start: `${monthStart}T00:00:00+03:00`, end: `${addDays(today, 1)}T00:00:00+03:00`, label: today.slice(0, 7) };
}

function money(value: string | number): string {
  return `${Number(value).toLocaleString('en-US')} ETB`;
}

async function reportReply(databaseUrl: string, shop: TelegramShop, command: BotCommand, args: string, lang: BotLanguage): Promise<string> {
  const range = getDateRange(command, args);
  if (!range) return BOT_COPY[lang].customHint;
  return withDbClient(databaseUrl, async (client) => {
    const [summary, debt] = await Promise.all([
      client.query<{
        sales: string; profit: string; cash: string; digital: string; expenses: string;
      }>(
        `SELECT
           COALESCE(SUM(total_amount) FILTER (WHERE payment_method = 'cash'), 0)::text AS cash,
           COALESCE(SUM(total_amount) FILTER (WHERE payment_method = 'telebirr'), 0)::text AS digital,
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
      client.query<{ debt: string }>(
        'SELECT COALESCE(SUM(total_debt), 0)::text AS debt FROM customers WHERE shop_id = $1::uuid',
        [shop.id]
      ),
    ]);
    const row = summary.rows[0];
    const copy = BOT_COPY[lang];
    return `${copy.report} — ${shop.shopName}\n${shop.subCity} · ${range.label}\n\n${copy.sales}: ${money(row.sales)}\n${copy.profit}: ${money(row.profit)}\n${copy.cash}: ${money(row.cash)}\n${copy.digital}: ${money(row.digital)}\n${copy.expenses}: ${money(row.expenses)}\n${copy.debt}: ${money(debt.rows[0]?.debt ?? 0)}`;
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
      const rows = await client.query<{ name: string; total_debt: string }>(
        `SELECT name, total_debt::text FROM customers
         WHERE shop_id = $1::uuid AND total_debt > 0
         ORDER BY total_debt DESC LIMIT 15`,
        [shop.id]
      );
      if (!rows.rowCount) return copy.noData;
      return `${copy.credit} — ${shop.shopName}\n${rows.rows.map((row) => `${row.name}: ${money(row.total_debt)}`).join('\n')}`;
    }

    if (command === 'stock') {
      const result = await client.query<{ name_am: string; stock_qty: string; min_stock_alert: number }>(
        `SELECT name_am, stock_qty::text, min_stock_alert FROM products
         WHERE shop_id = $1::uuid ORDER BY stock_qty ASC LIMIT 15`,
        [shop.id]
      );
      if (!result.rowCount) return copy.noData;
      const low = result.rows.filter((row) => Number(row.stock_qty) <= row.min_stock_alert);
      const items = (low.length ? low : result.rows).map((row) => `${row.name_am}: ${row.stock_qty}`).join('\n');
      return `${copy.stock} — ${shop.shopName}\n${items}`;
    }

    const monthStart = `${todayInAddis().slice(0, 7)}-01T00:00:00+03:00`;
    const [total, rows] = await Promise.all([
      client.query<{ total: string }>(
        `SELECT COALESCE(SUM(amount), 0)::text AS total FROM expenses
         WHERE shop_id = $1::uuid AND created_at >= $2::timestamptz`,
        [shop.id, monthStart]
      ),
      client.query<{ label: string; amount: string; created_at: string }>(
        `SELECT label, amount::text, created_at::text FROM expenses
         WHERE shop_id = $1::uuid ORDER BY created_at DESC LIMIT 10`,
        [shop.id]
      ),
    ]);
    const lines = rows.rows.map((row) => `${row.label}: ${money(row.amount)}`);
    return `${copy.expenseList} — ${shop.shopName}\n${copy.expenses} this month: ${money(total.rows[0]?.total ?? 0)}\n${lines.join('\n') || copy.noData}`;
  });
}
