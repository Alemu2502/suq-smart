import type { AppContext } from '../types/env';
import {
  answerTelegramCallback,
  bindTelegramChatId,
  sendTelegramMessage,
} from '../services/telegram.service';
import { BOT_COPY } from '../services/telegramBot.copy';
import {
  getBotCommandReply,
  getTelegramLanguage,
  getTelegramShop,
  languageKeyboard,
  menuKeyboard,
  setTelegramLanguage,
  type BotCommand,
  type BotLanguage,
} from '../services/telegramBot.service';

interface TelegramUpdate {
  message?: { chat?: { id?: number }; text?: string };
  callback_query?: {
    id: string;
    data?: string;
    message?: { chat?: { id?: number } };
  };
}

const BOT_COMMANDS = new Set<BotCommand>([
  'daily', 'weekly', 'monthly', 'alltime', 'custom', 'credit', 'stock', 'expenses',
]);

function parseCommand(value: string): { command: string; args: string } | null {
  const match = value.trim().match(/^\/([a-z]+)(?:@\w+)?(?:\s+([\s\S]*))?$/i);
  return match ? { command: match[1].toLowerCase(), args: match[2]?.trim() ?? '' } : null;
}

export async function telegramWebhookHandler(c: AppContext) {
  const token = c.env.TELEGRAM_BOT_TOKEN;
  if (!token) return c.json({ error: 'Telegram bot token is not configured' }, 503);
  if (c.env.TELEGRAM_WEBHOOK_SECRET && c.req.header('X-Telegram-Bot-Api-Secret-Token') !== c.env.TELEGRAM_WEBHOOK_SECRET) {
    return c.json({ error: 'Invalid webhook secret' }, 401);
  }

  const body = await c.req.json().catch(() => null) as TelegramUpdate | null;
  if (!body) return c.json({ error: 'Invalid Telegram update' }, 400);
  const callback = body.callback_query;
  const chatId = callback?.message?.chat?.id ?? body.message?.chat?.id;
  if (!Number.isSafeInteger(chatId) || !chatId || chatId <= 0) {
    return c.json({ ok: true, ignored: true });
  }

  if (callback) await answerTelegramCallback(token, callback.id);
  const databaseUrl = c.env.DATABASE_URL;
  const language = databaseUrl ? await getTelegramLanguage(databaseUrl, chatId) : 'am';
  const send = async (text: string, inlineKeyboard?: Array<Array<{ text: string; callback_data: string }>>) =>
    sendTelegramMessage(token, chatId, text, { parseMode: null, inlineKeyboard });

  const callbackData = callback?.data ?? '';
  if (/^lang:(am|om|ti|en)$/.test(callbackData)) {
    if (!databaseUrl) return c.json({ error: 'Database is not configured' }, 503);
    const nextLanguage = callbackData.slice(5) as BotLanguage;
    await setTelegramLanguage(databaseUrl, chatId, nextLanguage);
    const linkedShop = await getTelegramShop(databaseUrl, chatId);
    const sent = await send(BOT_COPY[nextLanguage].languageChanged, menuKeyboard(nextLanguage, linkedShop?.referralCode));
    return sent ? c.json({ ok: true }) : c.json({ error: 'Telegram message could not be sent' }, 502);
  }

  const parsed = callback ? parseCommand(callbackData) : parseCommand(body.message?.text ?? '');
  const command = parsed?.command ?? '';
  const args = parsed?.args ?? '';
  const copy = BOT_COPY[language];
  let reply: string;
  let keyboard: ReturnType<typeof menuKeyboard> | ReturnType<typeof languageKeyboard> = menuKeyboard(language);

  if (command === 'start' || command === 'link') {
    if (!args) {
      reply = `${copy.welcome}\n\n${copy.linkHint}`;
    } else if (!databaseUrl) {
      return c.json({ error: 'Database is not configured' }, 503);
    } else {
      const referralCode = args.split(/\s+/)[0];
      const result = await bindTelegramChatId(databaseUrl, chatId, referralCode);
      if (result.status === 'failed') {
        reply = copy.invalidReferral;
      } else if (result.status === 'pending') {
        reply = copy.linkPending;
      } else {
        reply = `${copy.linked}\n${result.shopName}`;
      }
      if (result.status === 'linked') {
        const linkedShop = await getTelegramShop(databaseUrl, chatId);
        keyboard = menuKeyboard(language, linkedShop?.referralCode);
      }
    }
  } else if (command === 'lang') {
    reply = copy.languagePrompt;
    keyboard = languageKeyboard(language);
  } else if (command === 'menu') {
    reply = copy.menu;
    const linkedShop = databaseUrl ? await getTelegramShop(databaseUrl, chatId) : null;
    keyboard = menuKeyboard(language, linkedShop?.referralCode);
  } else if (command === 'help') {
    reply = copy.help;
    const linkedShop = databaseUrl ? await getTelegramShop(databaseUrl, chatId) : null;
    keyboard = menuKeyboard(language, linkedShop?.referralCode);
  } else if (BOT_COMMANDS.has(command as BotCommand)) {
    if (!databaseUrl) return c.json({ error: 'Database is not configured' }, 503);
    const shop = await getTelegramShop(databaseUrl, chatId);
    keyboard = menuKeyboard(language, shop?.referralCode);
    if (!shop) {
      reply = copy.noShop;
    } else if (command === 'custom' && !args) {
      reply = copy.customHint;
    } else {
      reply = await getBotCommandReply(databaseUrl, shop, command as BotCommand, args, language);
    }
  } else {
    reply = copy.help;
  }

  const sent = await send(reply, keyboard);
  return sent ? c.json({ ok: true }) : c.json({ error: 'Telegram message could not be sent' }, 502);
}
