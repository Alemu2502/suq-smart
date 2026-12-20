import { Language } from '@/types/pos';
import { AM_TRANSLATIONS } from './am';
import { OM_TRANSLATIONS } from './om';
import { TI_TRANSLATIONS } from './ti';
import { EN_TRANSLATIONS } from './en';

const TRANSLATIONS: Record<Language, Record<string, string>> = {
  am: AM_TRANSLATIONS,
  om: OM_TRANSLATIONS,
  ti: TI_TRANSLATIONS,
  en: EN_TRANSLATIONS,
};

export function t(lang: Language, key: string): string {
  return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key] ?? key;
}
