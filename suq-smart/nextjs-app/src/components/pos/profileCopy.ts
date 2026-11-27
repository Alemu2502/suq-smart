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
      starter: ['ጀማሪ (Starter)', 'ያልተገደበ የሽያጭ መዝገብ · የዱቤና የብድር ደብተር · ከመስመር ውጭ (Offline) መስራት'],
      pro: ['ፕሮ (Pro)', 'የStarter ሁሉንም + የባለቤትና የረዳት መለያ · የቴሌግራም የቀጥታ ሪፖርት · AI ደብተር ስካነር'],
    },
  },
  om: {
    tg: 'Bootii Telegram',
    tgDesc: 'Gabaasa gurgurtaa, baasii, liqii fi buʼaa Telegram irratti argadhu.',
    connectBot: 'Bootii Telegram Walqunnamsiisi',
    ref: 'Koodii Afeerraa',
    refDesc: 'Suuqiin afeertan yoo kaffale guyyaa +10 bilisaa argadhu.',
    plans: 'Karoora Kaffaltii (Guyyaa 30 Bilisa)',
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
      starter: ['Starter (ጀማሪ)', 'Gurgurtaa daangaa malee · Galmee Liqii · Offline sinkii'],
      pro: ['Pro (ፕሮ)', 'Kan Starter hunda + Toʼannoo Gargaaraa · Gabaasa Telegram · AI Iskaanara'],
    },
  },
  ti: {
    tg: 'ቴሌግራም ቦት',
    tgDesc: 'ጸብጻብ መሸጣ፣ ወጻኢ፣ ልቃሕን መኽሰብን ብTelegram ርኣዩ።',
    connectBot: 'ቴሌግራም ቦት ኣራኽብ',
    ref: 'ኮድ ዕድመ',
    refDesc: 'ዝዓደምኩሞ ምስ ከፈለ +10 ነጻ መዓልቲ ረኸቡ።',
    plans: 'ወርሓዊ ክፍሊት (30 መዓልቲ ነጻ)',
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
      starter: ['ጀማሪ (Starter)', 'ዘይተገደበ መሸጣ · መዝገብ ልቃሕ · ኦፍላይን ሲንክ'],
      pro: ['ፕሮ (Pro)', 'ናይ Starter ኩሉ + ቁጽጽር ሓጋዚ · ጸብጻብ ቴሌግራም · AI ስካነር'],
    },
  },
  en: {
    tg: 'Telegram Bot',
    tgDesc: 'Get instant sales, expenses, credit, and stock reports right in Telegram.',
    connectBot: 'Connect Telegram Bot',
    ref: 'Referral Reward Code',
    refDesc: 'Get +10 free days (or 30% commission) for every referred shop that subscribes.',
    plans: 'Subscription Plans (30-Day Free Trial)',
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
      starter: ['Starter (ጀማሪ)', 'Unlimited POS sales · Dubie/Bidr credit ledger · Offline sync'],
      pro: ['Pro (ፕሮ)', 'Everything in Starter + Owner/Helper RBAC · Telegram Bot reports · AI scanner'],
    },
  },
};

export const TIER_PRICES: { id: SubscriptionTier; mo: number; yr: number }[] = [
  { id: 'starter', mo: 49, yr: 490 },
  { id: 'pro', mo: 99, yr: 990 },
];
