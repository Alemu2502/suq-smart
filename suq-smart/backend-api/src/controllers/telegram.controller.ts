import type { AppContext } from '../types/env';
import {
  bindTelegramChatId,
  formatTelegramReportMessage,
  getShopTelegramDetails,
  ReportCadence,
  ReportMetrics,
  sendTelegramMessage,
} from '../services/telegram.service';

export async function telegramWebhookHandler(c: AppContext) {
  const body = (await c.req.json().catch(() => null)) as {
    message?: {
      chat?: { id: number };
      text?: string;
    };
  } | null;

  if (!body?.message?.chat?.id || !body.message.text) {
    return c.json({ ok: true, ignored: true });
  }

  const chatId = body.message.chat.id;
  const text = body.message.text.trim();
  const token = c.env.TELEGRAM_BOT_TOKEN;

  // Extract /start <referralCode> or /link <referralCode>
  const match = text.match(/^\/(?:start|link)\s+([A-Za-z0-9_-]+)/i);
  if (!match) {
    if (token) {
      await sendTelegramMessage(
        token,
        chatId,
        '🇪🇹 *ሰላም! ወደ ሱቅ ስማርት ቦት እንኳን ደህና መጡ (@SuqSmartBot)*\n\nየሱቅዎን መለያ ለማገናኘት በሱቅዎ Profile ገጽ ያለውን የTelegram ቁልፍ ይጫኑ ወይም `/link የግብዣ_ኮድ` ብለው ይላኩ።'
      );
    }
    return c.json({ ok: true, promptSent: true });
  }

  const refCode = match[1];
  let boundShopName = 'SuqSmart Shop';

  if (c.env.DATABASE_URL) {
    try {
      const result = await bindTelegramChatId(c.env.DATABASE_URL, chatId, refCode);
      if (result.success && result.shopName) {
        boundShopName = result.shopName;
      }
    } catch {
      // Fallback if DB is unavailable
    }
  }

  if (token) {
    await sendTelegramMessage(
      token,
      chatId,
      `✅ *እንኳን ደስ አለዎት!*\n\nየሱቅዎ (*${boundShopName}*) ቴሌግራም ቦት በተሳካ ሁኔታ ተገናኝቷል!\nዕለታዊ የሽያጭ፣ የትርፍ እና የዱቤ ሪፖርቶች እዚህ ይደርስዎታል።`
    );
  }

  return c.json({ ok: true, bound: true, shopName: boundShopName });
}

export async function sendTelegramReportHandler(c: AppContext) {
  const body = (await c.req.json().catch(() => null)) as {
    shopId?: string;
    shopName?: string;
    subCity?: string;
    referralCode?: string;
    cadence?: ReportCadence;
    lang?: 'am' | 'om' | 'ti' | 'en';
    metrics?: ReportMetrics;
  } | null;

  const cadence = body?.cadence ?? 'daily';
  const lang = body?.lang ?? 'am';
  const metrics: ReportMetrics = body?.metrics ?? {
    grossSales: 0,
    netProfit: 0,
    cashTotal: 0,
    digitalTotal: 0,
    expensesTotal: 0,
    totalDebt: 0,
  };

  let shopName = body?.shopName ?? 'ቦሌ ሚኒ ማርኬት';
  let subCity = body?.subCity ?? 'Addis Ababa';
  let targetChatId: number | null = null;

  if (body?.shopId && c.env.DATABASE_URL) {
    const details = await getShopTelegramDetails(c.env.DATABASE_URL, body.shopId, body.referralCode);
    if (details) {
      shopName = details.shopName;
      subCity = details.subCity;
      targetChatId = details.chatId;
    }
  }

  const formatted = formatTelegramReportMessage(shopName, subCity, cadence, metrics, lang);
  const token = c.env.TELEGRAM_BOT_TOKEN;

  // Graceful fallback when TELEGRAM_BOT_TOKEN is unset or chat not bound
  if (!token || !targetChatId) {
    return c.json({
      ok: true,
      preview: true,
      cadence,
      formattedMessage: formatted,
      info: !token
        ? 'TELEGRAM_BOT_TOKEN unset — preview mode fallback'
        : 'Telegram chat_id not bound for this shop — preview mode fallback',
    });
  }

  const sent = await sendTelegramMessage(token, targetChatId, formatted);
  return c.json({
    ok: sent,
    preview: !sent,
    sent,
    cadence,
    formattedMessage: formatted,
  });
}
