import type { AppContext } from '../types/env';
import { withTransaction } from '../db/client';
import { issueAndSendOtpToChat } from '../services/otp.service';
import {
  answerTelegramCallback,
  bindTelegramByLinkToken,
  bindTelegramByPhone,
  sendTelegramMessage,
} from '../services/telegram.service';
import { BOT_COPY } from '../services/telegramBot.copy';
import {
  getBotCommandReply,
  getTelegramLanguage,
  getTelegramShop,
  languageKeyboard,
  setTelegramLanguage,
  type BotCommand,
  type BotLanguage,
} from '../services/telegramBot.service';

interface TelegramUpdate {
  message?: { chat?: { id?: number }; text?: string; contact?: { phone_number?: string } };
  callback_query?: { id: string; data?: string; message?: { chat?: { id?: number } } };
}

const BOT_COMMANDS = new Set<BotCommand>(['daily', 'weekly', 'monthly', 'alltime', 'custom', 'credit', 'stock', 'expenses']);

function parseCommand(value: string): { command: string; args: string } | null {
  const match = value.trim().match(/^\/([a-z]+)(?:@\w+)?(?:\s+([\s\S]*))?$/i);
  return match ? { command: match[1].toLowerCase(), args: match[2]?.trim() ?? '' } : null;
}

async function handleShopLinkResult(
  databaseUrl: string,
  botToken: string,
  chatId: number,
  language: BotLanguage,
  result: { status: 'linked'; shopId: string; shopName: string; isVerified: boolean } | { status: 'not_found' | 'invalid' } | { status: 'conflict' }
) {
  const copy = BOT_COPY[language];
  if (result.status === 'conflict') {
    return sendTelegramMessage(botToken, chatId, copy.linkConflict, { parseMode: null, removeKeyboard: true });
  }
  if (result.status !== 'linked') {
    return sendTelegramMessage(botToken, chatId, copy.linkNotFound, { parseMode: null });
  }
  await sendTelegramMessage(botToken, chatId, `${copy.linked}\n${result.shopName}`, { parseMode: null, removeKeyboard: true });
  if (!result.isVerified) {
    await withTransaction(databaseUrl, async (client) => {
      await issueAndSendOtpToChat(client, botToken, result.shopId, result.shopName, chatId, 'register');
    });
  }
  return true;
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
  if (!Number.isSafeInteger(chatId) || !chatId || chatId <= 0) return c.json({ ok: true, ignored: true });

  if (callback) await answerTelegramCallback(token, callback.id);
  const databaseUrl = c.env.DATABASE_URL;
  const language = databaseUrl ? await getTelegramLanguage(databaseUrl, chatId) : 'am';
  const copy = BOT_COPY[language];
  const reply = (text: string, opts?: Parameters<typeof sendTelegramMessage>[3]) =>
    sendTelegramMessage(token, chatId, text, { parseMode: null, ...opts });

  const callbackData = callback?.data ?? '';
  if (/^lang:(am|om|ti|en)$/.test(callbackData)) {
    if (!databaseUrl) return c.json({ error: 'Database is not configured' }, 503);
    const nextLanguage = callbackData.slice(5) as BotLanguage;
    await setTelegramLanguage(databaseUrl, chatId, nextLanguage);
    return (await reply(BOT_COPY[nextLanguage].languageChanged)) ? c.json({ ok: true }) : c.json({ error: 'Send failed' }, 502);
  }

  const sharedPhone = body.message?.contact?.phone_number;
  if (sharedPhone) {
    if (!databaseUrl) return c.json({ error: 'Database is not configured' }, 503);
    const linked = await bindTelegramByPhone(databaseUrl, chatId, sharedPhone);
    return (await handleShopLinkResult(databaseUrl, token, chatId, language, linked)) ? c.json({ ok: true }) : c.json({ error: 'Send failed' }, 502);
  }

  const messageText = body.message?.text?.trim() ?? '';
  const parsed = callback ? parseCommand(callbackData) : parseCommand(messageText);

  if (!parsed && messageText && databaseUrl) {
    const looksLikeToken = /^[A-Za-z0-9]{6,16}$/.test(messageText);
    const linkResult = looksLikeToken
      ? await bindTelegramByLinkToken(databaseUrl, chatId, messageText)
      : await bindTelegramByPhone(databaseUrl, chatId, messageText);
    if (linkResult.status === 'linked' || linkResult.status === 'conflict') {
      return (await handleShopLinkResult(databaseUrl, token, chatId, language, linkResult)) ? c.json({ ok: true }) : c.json({ error: 'Send failed' }, 502);
    }
  }

  const command = parsed?.command ?? '';
  const args = parsed?.args ?? '';

  if (command === 'start') {
    if (args && databaseUrl) {
      const linked = await bindTelegramByLinkToken(databaseUrl, chatId, args.split(/\s+/)[0]);
      return (await handleShopLinkResult(databaseUrl, token, chatId, language, linked)) ? c.json({ ok: true }) : c.json({ error: 'Send failed' }, 502);
    }
    const existingShop = databaseUrl ? await getTelegramShop(databaseUrl, chatId) : null;
    if (existingShop) {
      return (await reply(`${copy.linked}\n${existingShop.shopName}`)) ? c.json({ ok: true }) : c.json({ error: 'Send failed' }, 502);
    }
    const sent = await reply(`${copy.welcome}\n\n${copy.linkHint}`, {
      replyKeyboard: [[{ text: copy.sharePhoneBtn, request_contact: true }]],
    });
    return sent ? c.json({ ok: true }) : c.json({ error: 'Send failed' }, 502);
  }

  if (command === 'lang') {
    return (await reply(copy.languagePrompt, { inlineKeyboard: languageKeyboard(language) })) ? c.json({ ok: true }) : c.json({ error: 'Send failed' }, 502);
  }

  if (command === 'menu') {
    return (await reply(copy.menu)) ? c.json({ ok: true }) : c.json({ error: 'Send failed' }, 502);
  }

  if (BOT_COMMANDS.has(command as BotCommand)) {
    if (!databaseUrl) return c.json({ error: 'Database is not configured' }, 503);
    const shop = await getTelegramShop(databaseUrl, chatId);
    const text = !shop ? copy.noShop : command === 'custom' && !args ? copy.customHint : await getBotCommandReply(databaseUrl, shop, command as BotCommand, args, language);
    return (await reply(text)) ? c.json({ ok: true }) : c.json({ error: 'Send failed' }, 502);
  }

  return (await reply(copy.help)) ? c.json({ ok: true }) : c.json({ error: 'Send failed' }, 502);
}
