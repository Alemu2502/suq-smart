import { BOT_COPY_EN } from './telegramBot.copy.en';
import { BOT_COPY_ET } from './telegramBot.copy.et';

type Language = 'am' | 'om' | 'ti' | 'en';

export interface BotCopyBundle {
  welcome: string;
  linkHint: string;
  sharePhoneBtn: string;
  linked: string;
  linkConflict: string;
  linkNotFound: string;
  menu: string;
  help: string;
  noShop: string;
  languagePrompt: string;
  languageChanged: string;
  customHint: string;
  report: string;
  sales: string;
  net: string;
  cash: string;
  digital: string;
  expenses: string;
  debt: string;
  collected: string;
  credit: string;
  dubie: string;
  loan: string;
  stock: string;
  stockOverview: string;
  lowStockHeader: string;
  expenseList: string;
  noData: string;
  noLowStock: string;
  allTimeLabel: string;
  buttons: {
    start: string; help: string; menu: string; today: string; week: string;
    month: string; allTime: string; custom: string; credit: string;
    stock: string; expenses: string; language: string;
  };
  languages: Record<Language, string>;
}

export const BOT_COPY: Record<Language, BotCopyBundle> = {
  ...BOT_COPY_ET,
  en: BOT_COPY_EN,
};
