import { Language } from '@/types/pos';

const ET_MONTHS: Record<Language, string[]> = {
  am: ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜ'],
  om: ['Fulbaana', 'Onkoloolessa', 'Sadaasa', 'Muddee', 'Amajjii', 'Guraandhala', 'Bitooteessa', 'Elba', 'Caamsaa', 'Waxabajjii', 'Adoolessa', 'Hagayya', 'Qaammee'],
  ti: ['መስከረም', 'ጥቅምቲ', 'ሕዳር', 'ታሕሳስ', 'ጥሪ', 'ለካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰነ', 'ሓምለ', 'ነሓሰ', 'ጳጉሜን'],
  en: ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'],
};

const PERIODS: Record<Language, [string, string, string, string]> = {
  am: ['ከሌሊቱ', 'ከጠዋቱ', 'ከቀኑ', 'ከምሽቱ'],
  om: ['Halkan', 'Ganama', 'Guyyaa', 'Galgala'],
  ti: ['ለይቲ', 'ንግሆ', 'ቀትሪ', 'ምሸት'],
  en: ['Night', 'Morning', 'Day', 'Evening'],
};

export function addisDateKey(input: string | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  if (!Number.isFinite(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Addis_Ababa', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function formatEtClock(eatDate: Date, lang: Language): string {
  const h24 = eatDate.getUTCHours();
  const min = String(eatDate.getUTCMinutes()).padStart(2, '0');
  const etHour = (h24 + 6) % 12 || 12;
  const idx = h24 < 6 ? 0 : h24 < 12 ? 1 : h24 < 18 ? 2 : 3;
  return `${PERIODS[lang][idx]} ${etHour}:${min}`;
}

/**
 * High-Signal Architecture: Exact Julian Day Number algorithmic Ethiopian Calendar conversion.
 * Avoids approximate month-offset drift by computing exact astronomical intercalary days.
 */
export function formatEtDate(input: string | Date, lang: Language, withTime = true): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return String(input);

  const eat = new Date(d.getTime() + 3 * 3600 * 1000);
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

  const monthName = ET_MONTHS[lang][etMonth - 1] ?? '';
  const suffix = lang === 'am' || lang === 'ti' ? ' ዓ.ም' : lang === 'om' ? ' B.A' : ' E.C';
  const datePart = `${etDay} ${monthName} ${etYear}${suffix}`;
  return withTime ? `${datePart} · ${formatEtClock(eat, lang)}` : datePart;
}
