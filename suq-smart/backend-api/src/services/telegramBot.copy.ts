type Language = 'am' | 'om' | 'ti' | 'en';

export const BOT_COPY: Record<Language, {
  welcome: string;
  linkHint: string;
  linked: string;
  linkPending: string;
  invalidReferral: string;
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
  credit: string;
  dubie: string;
  bidr: string;
  stock: string;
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
}> = {
  am: {
    welcome: 'እንኳን ወደ ሱቅ ስማርት ቦት በደህና መጡ።',
    linkHint: 'ሱቅዎን ለማገናኘት ከፕሮፋይልዎ «Connect Telegram Bot» ይጫኑ።',
    linked: 'ሱቅዎ ተገናኝቷል። ሪፖርቶችን ከታች ይምረጡ።',
    linkPending: 'የሱቅዎ መረጃ ሲመሳሰል ቴሌግራም ይገናኛል። እባክዎ መተግበሪያውን ከኢንተርኔት ጋር ያመሳስሉ።',
    invalidReferral: 'የግብዣ ኮዱ አልተገኘም ወይም ሌላ ቴሌግራም አስቀድሞ ተገናኝቷል።',
    menu: 'ሪፖርት ወይም መረጃ ለማግኘት ቁልፍ ይምረጡ።',
    help: 'ትዕዛዞች: /start <referralCode>, /help, /menu, /daily, /weekly, /monthly, /alltime, /custom YYYY-MM-DD YYYY-MM-DD, /credit, /stock, /expenses, /lang.',
    noShop: 'የተገናኘ ሱቅ አልተገኘም። ከፕሮፋይልዎ ያገናኙ።',
    languagePrompt: 'የቦት ቋንቋ ይምረጡ።',
    languageChanged: 'የቦት ቋንቋ ተቀይሯል።',
    customHint: 'ቀኖችን እንዲህ ይላኩ: /custom YYYY-MM-DD YYYY-MM-DD',
    report: 'የሽያጭ ሪፖርት',
    sales: 'ጠቅላላ ሽያጭ',
    net: 'የተጣራ ትርፍ/ኪሳራ',
    cash: 'ጥሬ ገንዘብ',
    digital: 'ቴሌብር / ባንክ',
    expenses: 'ወጪዎች',
    debt: 'ዱቤ/ብድር',
    credit: 'ያልተከፈለ ዱቤ/ብድር',
    dubie: 'ዱቤ',
    bidr: 'ብድር',
    stock: 'የክምችት ማጠቃለያ',
    expenseList: 'የቅርብ ወጪዎች',
    noData: 'ምንም መረጃ አልተገኘም።',
    noLowStock: 'ዝቅተኛ ክምችት ያለው ምርት የለም።',
    allTimeLabel: 'የሁሉም ጊዜ',
    buttons: { start: '🏠 መነሻ', help: '❔ እርዳታ', menu: '☰ ምናሌ', today: '📊 የዛሬ', week: '📅 የዚህ ሳምንት', month: '🗓️ የዚህ ወር', allTime: '📈 የሁሉም ጊዜ', custom: '🗓️ ቀን ምረጥ', credit: '💳 ዱቤ/ብድር', stock: '📦 ክምችት', expenses: '🧾 ወጪዎች', language: '🌐 ቋንቋ' },
    languages: { am: 'አማርኛ', om: 'ኦሮምኛ', ti: 'ትግርኛ', en: 'English' },
  },
  om: {
    welcome: 'Baga gara SuqSmart Bot dhuftan.',
    linkHint: 'Suuqii keessan walqabsiisuuf Profile keessaa “Connect Telegram Bot” tuqi.',
    linked: 'Suuqiin keessan walqabateera. Gabaasa armaan gadii filadhaa.',
    linkPending: 'Suuqiin keessan yeroo odeeffannoon appii waliin walsimsiifamu Telegram waliin ni walqabata. Appii interneetii waliin walsimsiisaa.',
    invalidReferral: 'Koodiin affeerraa hin argamne yookaan Telegram biraa duraan walqabateera.',
    menu: 'Gabaasa ykn odeeffannoo argachuuf filannoo tuqi.',
    help: 'Ajajawwan: /start <referralCode>, /help, /menu, /daily, /weekly, /monthly, /alltime, /custom YYYY-MM-DD YYYY-MM-DD, /credit, /stock, /expenses, /lang.',
    noShop: 'Suuqiin walqabate hin argamne. Profile keessan irraa walqabsiisaa.',
    languagePrompt: 'Afaan botii filadhaa.',
    languageChanged: 'Afaan botii jijjiirameera.',
    customHint: 'Guyyaa akkana ergaa: /custom YYYY-MM-DD YYYY-MM-DD',
    report: 'Gabaasa Gurgurtaa',
    sales: 'Gurgurtaa Waliigalaa',
    net: 'Buʼaa/Kasaaraa Qulqulluu',
    cash: 'Maallaqa Callaa',
    digital: 'Telebirr / Baankii',
    expenses: 'Baasii',
    debt: 'Liqii Meeshaa/Maallaqaa',
    credit: 'Liqii Kaffalamuu Hafe',
    dubie: 'Liqii Meeshaa',
    bidr: 'Liqii Maallaqaa',
    stock: 'Cuunfaa Kuusaa',
    expenseList: 'Baasii Dhiheenya',
    noData: 'Odeeffannoon hin argamne.',
    noLowStock: 'Meeshaan kuusaa xiqqaa qabu hin jiru.',
    allTimeLabel: 'Yeroo Hundaa',
    buttons: { start: '🏠 Jalqabi', help: '❔ Gargaarsa', menu: '☰ Filannoo', today: '📊 Harʼaa', week: '📅 Torban Kanaa', month: '🗓️ Jiʼa Kanaa', allTime: '📈 Yeroo Hundaa', custom: '🗓️ Guyyaa Filadhu', credit: '💳 Liqii', stock: '📦 Kuusaa', expenses: '🧾 Baasii', language: '🌐 Afaan' },
    languages: { am: 'Afaan Amaaraa', om: 'Afaan Oromoo', ti: 'Afaan Tigree', en: 'English' },
  },
  ti: {
    welcome: 'ናብ SuqSmart Bot ብደሓን መጻእኩም።',
    linkHint: 'ዱኳንኩም ንምርካብ ኣብ Profile “Connect Telegram Bot” ጠውቑ።',
    linked: 'ዱኳንኩም ተራኺቡ። ካብ ታሕቲ ጸብጻብ ምረጹ።',
    linkPending: 'ዱኳንኩም ሓበሬታ ኣፕ ምስ ተመሳሰለ ምስ Telegram ክራኸብ እዩ። በጃኹም ኣፕ ኣብ ኢንተርነት ኣመሳስሉ።',
    invalidReferral: 'ኮድ ዕድመ ኣይተረኽበን ወይ ካልእ Telegram ድሮ ተራኺቡ ኣሎ።',
    menu: 'ጸብጻብ ወይ ሓበሬታ ንምርካብ ምርጫ ጠውቑ።',
    help: 'ትእዛዛት: /start <referralCode>, /help, /menu, /daily, /weekly, /monthly, /alltime, /custom YYYY-MM-DD YYYY-MM-DD, /credit, /stock, /expenses, /lang.',
    noShop: 'ዝተራኸበ ዱኳን ኣይተረኽበን። ካብ Profile ኣራኽቡ።',
    languagePrompt: 'ቋንቋ ቦት ምረጹ።',
    languageChanged: 'ቋንቋ ቦት ተቐይሩ።',
    customHint: 'ዕለታት ከምዚ ስደዱ: /custom YYYY-MM-DD YYYY-MM-DD',
    report: 'ጸብጻብ መሸጣ',
    sales: 'ጠቕላላ መሸጣ',
    net: 'ጽሩይ መኽሰብ/ክሳራ',
    cash: 'ጥረ ገንዘብ',
    digital: 'Telebirr / ባንኪ',
    expenses: 'ወጻኢታት',
    debt: 'ልቃሕ ኣቕሓ/ገንዘብ',
    credit: 'ዘይተኸፍለ ልቃሕ',
    dubie: 'ልቃሕ ኣቕሓ',
    bidr: 'ልቃሕ ገንዘብ',
    stock: 'ጠቕላላ ክምችት',
    expenseList: 'ናይ ቀረባ ወጻኢታት',
    noData: 'ሓበሬታ ኣይተረኽበን።',
    noLowStock: 'ትሑት ክምችት ዘለዎ ኣቕሓ የለን።',
    allTimeLabel: 'ናይ ኩሉ ግዜ',
    buttons: { start: '🏠 መበገሲ', help: '❔ ሓገዝ', menu: '☰ ምርጫ', today: '📊 ናይ ሎሚ', week: '📅 ናይዚ ሰሙን', month: '🗓️ ናይዚ ወርሒ', allTime: '📈 ናይ ኩሉ ግዜ', custom: '🗓️ ዕለት ምረጽ', credit: '💳 ልቃሕ', stock: '📦 ክምችት', expenses: '🧾 ወጻኢታት', language: '🌐 ቋንቋ' },
    languages: { am: 'ኣማርኛ', om: 'ኦሮምኛ', ti: 'ትግርኛ', en: 'English' },
  },
  en: {
    welcome: 'Welcome to SuqSmart Bot.',
    linkHint: 'Connect your shop by tapping “Connect Telegram Bot” in your profile.',
    linked: 'Your shop is connected. Choose a report below.',
    linkPending: 'Your shop will link to Telegram when its app data syncs. Open the app with an internet connection to sync.',
    invalidReferral: 'Referral code not found or another Telegram account is already linked.',
    menu: 'Choose a report or information below.',
    help: 'Commands: /start <referralCode>, /help, /menu, /daily, /weekly, /monthly, /alltime, /custom YYYY-MM-DD YYYY-MM-DD, /credit, /stock, /expenses, /lang.',
    noShop: 'No linked shop found. Connect from your profile first.',
    languagePrompt: 'Choose the bot language.',
    languageChanged: 'Bot language updated.',
    customHint: 'Send dates like this: /custom YYYY-MM-DD YYYY-MM-DD',
    report: 'Sales report',
    sales: 'Gross sales',
    net: 'Net Profit/Loss',
    cash: 'Cash',
    digital: 'Telebirr / Bank',
    expenses: 'Expenses',
    debt: 'Dubie/Bidr Credit',
    credit: 'Outstanding Dubie/Bidr',
    dubie: 'Dubie',
    bidr: 'Bidr',
    stock: 'Stock summary',
    expenseList: 'Recent expenses',
    noData: 'No records found.',
    noLowStock: 'No low-stock items.',
    allTimeLabel: 'All Time',
    buttons: { start: '🏠 Start', help: '❔ Help', menu: '☰ Menu', today: '📊 Today', week: '📅 This Week', month: '🗓️ This Month', allTime: '📈 All Time', custom: '🗓️ Choose Dates', credit: '💳 Credit', stock: '📦 Stock', expenses: '🧾 Expenses', language: '🌐 Language' },
    languages: { am: 'Amharic', om: 'Afaan Oromoo', ti: 'Tigrinya', en: 'English' },
  },
};
