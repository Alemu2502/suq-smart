import { PoolClient } from '@neondatabase/serverless';
import { withDbClient } from '../db/client';

export type ReportCadence = 'instant' | 'daily' | 'weekly';

export interface ReportMetrics {
  grossSales: number;
  netProfit: number;
  cashTotal: number;
  digitalTotal: number;
  expensesTotal: number;
  totalDebt: number;
}

export interface SendReportRequest {
  shopId: string;
  referralCode?: string;
  cadence?: ReportCadence;
  lang?: 'am' | 'om' | 'ti' | 'en';
  metrics?: ReportMetrics;
  reportDate?: string;
}

/**
 * High-Signal Architecture: Converts Gregorian date to Ethiopian Calendar (ዓ.ም / ዓመተ ምሕረት)
 * using integer Julian Day Number arithmetic, avoiding floating-point date drift.
 */
function getEthiopianDateString(date: Date, lang: 'am' | 'om' | 'ti' | 'en'): string {
  const eat = new Date(date.getTime() + 3 * 3600 * 1000);
  const gy = eat.getUTCFullYear();
  const gm = eat.getUTCMonth() + 1;
  const gd = eat.getUTCDate();

  const a = Math.floor((14 - gm) / 12);
  const y = gy + 4800 - a;
  const m = gm + 12 * a - 3;
  const jdn = gd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;

  const r = (jdn - 1723856) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const etYear = 4 * Math.floor((jdn - 1723856) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460);
  const etMonth = Math.floor(n / 30) + 1;
  const etDay = (n % 30) + 1;

  const months: Record<string, string[]> = {
    am: ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜ'],
    om: ['Fulbaana', 'Onkoloolessa', 'Sadaasa', 'Muddee', 'Amajjii', 'Guraandhala', 'Bitooteessa', 'Elba', 'Caamsaa', 'Waxabajjii', 'Adoolessa', 'Hagayya', 'Qaammee'],
    ti: ['መስከረም', 'ጥቅምቲ', 'ሕዳር', 'ታሕሳስ', 'ጥሪ', 'ለካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰነ', 'ሓምለ', 'ነሓሰ', 'ጳጉሜን'],
    en: ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'],
  };

  const mName = months[lang]?.[etMonth - 1] ?? months.am[etMonth - 1];
  const suffix = lang === 'am' || lang === 'ti' ? ' ዓ.ም' : lang === 'om' ? ' B.A' : ' E.C';
  return `${etDay} ${mName} ${etYear}${suffix}`;
}

export function formatTelegramReportMessage(
  shopName: string,
  subCity: string,
  cadence: ReportCadence,
  metrics: ReportMetrics,
  lang: 'am' | 'om' | 'ti' | 'en' = 'am'
): string {
  const etDate = getEthiopianDateString(new Date(), lang);
  const cadenceTitle = {
    instant: { am: 'የፈጣን ሒሳብ ማጠቃለያ', om: 'Gabaasa Yeroo', ti: 'ናይ ህጹጽ ጸብጻብ', en: 'Instant Summary' },
    daily: { am: 'ዕለታዊ የሽያጭ እና የትርፍ ሪፖርት', om: 'Gabaasa Gurgurtaa Guyyaa', ti: 'ዕለታዊ ናይ መሸጣን መኽሰብን ጸብጻብ', en: 'Daily Sales & Profit Report' },
    weekly: { am: 'ሳምንታዊ የንግድ ሪፖርት', om: 'Gabaasa Torbee', ti: 'ሰሙናዊ ናይ ንግዲ ጸብጻብ', en: 'Weekly Business Report' },
  }[cadence][lang] ?? 'Daily Report';

  return `🇪🇹 *ሱቅ ስማርት (SuqSmart) — ${cadenceTitle}*
🏪 *ሱቅ:* ${shopName} (${subCity})
📅 *ቀን:* ${etDate}
━━━━━━━━━━━━━━━━━━
💰 *ጠቅላላ ሽያጭ:* ${metrics.grossSales.toLocaleString()} ETB
📈 *የተጣራ ትርፍ:* ${metrics.netProfit.toLocaleString()} ETB
💵 *ጥሬ ገንዘብ:* ${metrics.cashTotal.toLocaleString()} ETB
📱 *ቴሌብር / ባንክ:* ${metrics.digitalTotal.toLocaleString()} ETB
━━━━━━━━━━━━━━━━━━
📉 *ወጪዎች:* ${metrics.expensesTotal.toLocaleString()} ETB
📋 *የሚፈለግ ዱቤና ብድር:* ${metrics.totalDebt.toLocaleString()} ETB
━━━━━━━━━━━━━━━━━━
✨ _በSuqSmart ከመስመር ውጭ (Offline) የተዘጋጀ_`;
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
       RETURNING shop_name`,
      [chatId, referralCode.trim()]
    );
    if ((res.rowCount ?? 0) > 0) {
      return { success: true, shopName: res.rows[0].shop_name };
    }
    return { success: false };
  });
}

export async function getShopTelegramDetails(
  databaseUrl: string,
  shopId: string,
  referralCode?: string
): Promise<{ shopName: string; subCity: string; chatId: number | null } | null> {
  return withDbClient(databaseUrl, async (client: PoolClient) => {
    const res = await client.query<{ shop_name: string; sub_city: string; telegram_chat_id: string | null }>(
      `SELECT shop_name, sub_city, telegram_chat_id
       FROM shops
       WHERE id = $1::uuid OR ($2::text IS NOT NULL AND UPPER(referral_code) = UPPER($2::text))
       LIMIT 1`,
      [shopId, referralCode?.trim() ?? null]
    );
    if ((res.rowCount ?? 0) === 0) return null;
    const row = res.rows[0];
    return {
      shopName: row.shop_name,
      subCity: row.sub_city,
      chatId: row.telegram_chat_id ? Number(row.telegram_chat_id) : null,
    };
  }).catch(() => null);
}

export async function sendTelegramMessage(
  token: string,
  chatId: number,
  text: string
): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'Markdown',
      }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
