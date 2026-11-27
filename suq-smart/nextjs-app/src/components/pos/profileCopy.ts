import { Language, SubscriptionTier } from '@/types/pos';

export const PROFILE_COPY: Record<
  Language,
  {
    tg: string;
    tgDesc: string;
    connectBot: string;
    ref: string;
    refDesc: string;
    plans: string;
    pin: string;
    oPin: string;
    hPin: string;
    save: string;
    err: string;
    payTitle: string;
    refPh: string;
    verifyBtn: string;
    badRef: string;
    recTitle: string;
    tiers: Record<SubscriptionTier, [string, string]>;
  }
> = {
  am: {
    tg: 'የቴሌግራም ቦት',
    tgDesc: 'የሽያጭ፣ የወጪ፣ የዱቤና የትርፍ ሪፖርቶችን በTelegram ይመልከቱ።',
    connectBot: 'የቴሌግራም ቦት ያገናኙ',
    ref: 'የግብዣ ሽልማት ኮድ',
    refDesc: 'የጋበዙት ሱቅ ሲከፍል +10 ነጻ ቀናት (ወይም 30% ኮሚሽን) ያግኙ።',
    plans: 'የወርሃዊ ክፍያ እቅዶች (14 ቀን ነጻ ሙከራ)',
    pin: 'የPIN ቁጥር መቀየሪያ',
    oPin: 'የባለቤት PIN',
    hPin: 'የረዳት PIN',
    save: 'PIN አስቀምጥ',
    err: 'PIN ባለ 4 አሃዝ እና የተለያዩ መሆን አለባቸው',
    payTitle: 'በቴሌብር / CBE ክፍያ አረጋግጥ',
    refPh: 'Transaction ID / Ref No...',
    verifyBtn: 'አረጋግጥ እና አግብር',
    badRef: 'ትክክለኛ Transaction ID ያስገቡ',
    recTitle: 'የመመለሻ ኮድ (Backup)',
    tiers: {
      tiny: ['አነስተኛ ሱቅ', '1 ስልክ · እስከ 200 ምርት · የረዳት PIN ቁጥጥር · ሙሉ ዱቤና PDF · የማታ 2:00 ቴሌግራም ሪፖርት'],
      growing: ['መካከለኛ ሱቅ / ሚኒማርኬት', '2 መሳሪያዎች (ስልክ + PC) · ያልተገደበ ምርት · የረዳት ማንቂያ · AI ደብተር ስካነር'],
      large: ['ትልቅ ሱፐርማርኬት / ጅምላ', 'እስከ 4 መሳሪያዎች · ያልተገደበ ምርትና AI ስካነር · ሙሉ PDF ሪፖርት · ቅድሚያ ድጋፍ'],
    },
  },
  om: {
    tg: 'Bootii Telegram',
    tgDesc: 'Gabaasa gurgurtaa, baasii, liqii fi buʼaa Telegram irratti argadhu.',
    connectBot: 'Bootii Telegram Walqunnamsiisi',
    ref: 'Koodii Afeerraa',
    refDesc: 'Suuqiin afeertan yoo kaffale guyyaa +10 bilisaa argadhu.',
    plans: 'Karoora Kaffaltii (Guyyaa 14 Bilisa)',
    pin: 'PIN Jijjiiri',
    oPin: 'PIN Abbaa',
    hPin: 'PIN Gargaaraa',
    save: 'PIN Olkaaʼi',
    err: 'PIN dijiitii 4 adda adda taʼuu qaba',
    payTitle: 'Kaffaltii Telebirr / CBE',
    refPh: 'Transaction ID...',
    verifyBtn: 'Mirkaneessi & Bani',
    badRef: 'Transaction ID sirrii galchi',
    recTitle: 'Koodii Deebisaa (Backup)',
    tiers: {
      tiny: ['Suuqii Xiqqaa', 'Bilbila 1 · Meeshaa 200 · PIN Gargaaraa · Liqii fi PDF · Gabaasa Telegram 2:00'],
      growing: ['Suuqii Giddu-galeessaa', 'Meeshaa 2 (Bilbila + PC) · Daangaa malee · AI Iskaanara'],
      large: ['Suupparmaarkeetii / Jumlaa', 'Meeshaa 4 · Daangaa malee · Gabaasa PDF Guutuu'],
    },
  },
  ti: {
    tg: 'ቴሌግራም ቦት',
    tgDesc: 'ጸብጻብ መሸጣ፣ ወጻኢ፣ ልቃሕን መኽሰብን ብTelegram ርኣዩ።',
    connectBot: 'ቴሌግራም ቦት ኣራኽብ',
    ref: 'ኮድ ዕድመ',
    refDesc: 'ዝዓደምኩሞ ምስ ከፈለ +10 ነጻ መዓልቲ ረኸቡ።',
    plans: 'ወርሓዊ ክፍሊት (14 መዓልቲ ነጻ)',
    pin: 'PIN ምቕያር',
    oPin: 'PIN ዋና',
    hPin: 'PIN ሓጋዚ',
    save: 'PIN ዓቅብ',
    err: 'PIN 4 ኣሃዝ ዝተፈላለየ ክኸውን ኣለዎ',
    payTitle: 'ክፍሊት ቴሌብር / CBE',
    refPh: 'Transaction ID...',
    verifyBtn: 'ኣረጋግጽ እሞ ክፈት',
    badRef: 'ቅኑዕ Transaction ID ኣእቱ',
    recTitle: 'መመለሲ ኮድ (Backup)',
    tiers: {
      tiny: ['ንእሽቶ ዱኳን', '1 ስልኪ · 200 ኣቕሓ · PIN ሓጋዚ · ልቃሕን PDFን · ጸብጻብ ቴሌግራም 2:00'],
      growing: ['ማእከላይ ዱኳን', '2 መሳርሒ (ስልኪ + PC) · ዘይተገደበ · AI ስካነር'],
      large: ['ዓቢ ሱፐርማርኬት / ጅምላ', 'ክሳብ 4 መሳርሒ · ዘይተገደበ AI ስካነር · ሙሉእ PDF ጸብጻብ'],
    },
  },
  en: {
    tg: 'Telegram Bot',
    tgDesc: 'Get instant sales, expenses, credit, and stock reports right in Telegram.',
    connectBot: 'Connect Telegram Bot',
    ref: 'Referral Reward Code',
    refDesc: 'Get +10 free days (or 30% commission) for every referred shop that subscribes.',
    plans: 'Subscription Plans (14-Day Free Trial)',
    pin: 'Security PIN Settings',
    oPin: 'Owner PIN',
    hPin: 'Helper PIN',
    save: 'Save PINs',
    err: 'PINs must be 4 different digits',
    payTitle: 'Verify Telebirr / CBE Payment',
    refPh: 'Transaction ID / Ref No...',
    verifyBtn: 'Verify & Activate',
    badRef: 'Enter a valid Transaction ID',
    recTitle: 'Account Backup Code',
    tiers: {
      tiny: ['Tiny Suq / Single Stall', '1 device · Up to 200 items · Owner & Helper PIN · Full Credit & PDF · 8:00 PM Telegram Report'],
      growing: ['Growing Shop / Mini-Market', '2 devices (Phone + PC) · Unlimited items · Helper Override Alerts · AI Notebook Scanner'],
      large: ['Supermarket / Wholesale', 'Up to 4 devices · Unlimited items & AI scans · Full PDF Reports · Priority Support'],
    },
  },
};

export const TIER_PRICES: { id: SubscriptionTier; mo: number; yr: number }[] = [
  { id: 'tiny', mo: 149, yr: 1490 },
  { id: 'growing', mo: 349, yr: 3490 },
  { id: 'large', mo: 599, yr: 5990 },
];
