type Language = 'am' | 'om' | 'ti' | 'en';

export const BOT_COPY: Record<Language, {
  welcome: string;
  linkHint: string;
  linked: string;
  invalidReferral: string;
  menu: string;
  help: string;
  noShop: string;
  languagePrompt: string;
  languageChanged: string;
  customHint: string;
  report: string;
  sales: string;
  profit: string;
  cash: string;
  digital: string;
  expenses: string;
  debt: string;
  credit: string;
  stock: string;
  expenseList: string;
  noData: string;
  buttons: { today: string; week: string; month: string; all: string; custom: string; credit: string; stock: string; expenses: string; help: string; menu: string; language: string };
  languages: Record<Language, string>;
}> = {
  am: {
    welcome: 'እንኳን ወደ ሱቅ ስማርት ቦት በደህና መጡ።',
    linkHint: 'ሱቅዎን ለማገናኘት ከፕሮፋይልዎ «Connect Telegram Bot» ይጫኑ።',
    linked: 'ሱቅዎ ተገናኝቷል። ሪፖርቶችን ከታች ይምረጡ።',
    invalidReferral: 'የግብዣ ኮዱ አልተገኘም ወይም ሌላ ቴሌግራም አስቀድሞ ተገናኝቷል።',
    menu: 'ሪፖርት ወይም መረጃ ለማግኘት ቁልፍ ይምረጡ።',
    help: 'ትዕዛዞች: /menu, /daily, /weekly, /monthly, /alltime, /custom YYYY-MM-DD YYYY-MM-DD, /credit, /stock, /expenses, /lang.',
    noShop: 'የተገናኘ ሱቅ አልተገኘም። ከፕሮፋይልዎ ያገናኙ።',
    languagePrompt: 'የቦት ቋንቋ ይምረጡ።',
    languageChanged: 'የቦት ቋንቋ ተቀይሯል።',
    customHint: 'ቀኖችን እንዲህ ይላኩ: /custom YYYY-MM-DD YYYY-MM-DD',
    report: 'የሽያጭ ሪፖርት',
    sales: 'ጠቅላላ ሽያጭ',
    profit: 'ትርፍ',
    cash: 'ጥሬ ገንዘብ',
    digital: 'ዲጂታል ክፍያ',
    expenses: 'ወጪዎች',
    debt: 'ያልተከፈለ ዱቤ',
    credit: 'የደንበኛ ዱቤ',
    stock: 'የክምችት ማጠቃለያ',
    expenseList: 'የቅርብ ወጪዎች',
    noData: 'ምንም መረጃ አልተገኘም።',
    buttons: { today: 'የዛሬ', week: 'የዚህ ሳምንት', month: 'የዚህ ወር', all: 'የሁሉም ጊዜ', custom: 'ቀን ምረጥ', credit: 'ዱቤ', stock: 'ክምችት', expenses: 'ወጪዎች', help: 'እገዛ', menu: 'ምናሌ', language: 'ቋንቋ' },
    languages: { am: 'አማርኛ', om: 'ኦሮምኛ', ti: 'ትግርኛ', en: 'English' },
  },
  om: {
    welcome: 'Baga gara SuqSmart Bot dhuftan.',
    linkHint: 'Suuqii keessan walqabsiisuuf Profile keessaa “Connect Telegram Bot” tuqi.',
    linked: 'Suuqiin keessan walqabateera. Gabaasa armaan gadii filadhaa.',
    invalidReferral: 'Koodiin affeerraa hin argamne yookaan Telegram biraa duraan walqabateera.',
    menu: 'Gabaasa ykn odeeffannoo argachuuf filannoo tuqi.',
    help: 'Ajajawwan: /menu, /daily, /weekly, /monthly, /alltime, /custom YYYY-MM-DD YYYY-MM-DD, /credit, /stock, /expenses, /lang.',
    noShop: 'Suuqiin walqabate hin argamne. Profile keessan irraa walqabsiisaa.',
    languagePrompt: 'Afaan botii filadhaa.',
    languageChanged: 'Afaan botii jijjiirameera.',
    customHint: 'Guyyaa akkana ergaa: /custom YYYY-MM-DD YYYY-MM-DD',
    report: 'Gabaasa Gurgurtaa',
    sales: 'Gurgurtaa Waliigalaa',
    profit: 'Buʼaa',
    cash: 'Maallaqa Callaa',
    digital: 'Kaffaltii Dijitaalaa',
    expenses: 'Baasii',
    debt: 'Liqii Kaffalamuu Hafe',
    credit: 'Liqii Maamiltootaa',
    stock: 'Cuunfaa Kuusaa',
    expenseList: 'Baasii Dhiheenya',
    noData: 'Odeeffannoon hin argamne.',
    buttons: { today: 'Harʼaa', week: 'Torban Kanaa', month: 'Jiʼa Kanaa', all: 'Yeroo Hundaa', custom: 'Guyyaa Filadhu', credit: 'Liqii', stock: 'Kuusaa', expenses: 'Baasii', help: 'Gargaarsa', menu: 'Baafata', language: 'Afaan' },
    languages: { am: 'Afaan Amaaraa', om: 'Afaan Oromoo', ti: 'Afaan Tigree', en: 'English' },
  },
  ti: {
    welcome: 'ናብ SuqSmart Bot ብደሓን መጻእኩም።',
    linkHint: 'ዱኳንኩም ንምርካብ ኣብ Profile “Connect Telegram Bot” ጠውቑ።',
    linked: 'ዱኳንኩም ተራኺቡ። ካብ ታሕቲ ጸብጻብ ምረጹ።',
    invalidReferral: 'ኮድ ዕድመ ኣይተረኽበን ወይ ካልእ Telegram ድሮ ተራኺቡ ኣሎ።',
    menu: 'ጸብጻብ ወይ ሓበሬታ ንምርካብ ምርጫ ጠውቑ።',
    help: 'ትእዛዛት: /menu, /daily, /weekly, /monthly, /alltime, /custom YYYY-MM-DD YYYY-MM-DD, /credit, /stock, /expenses, /lang.',
    noShop: 'ዝተራኸበ ዱኳን ኣይተረኽበን። ካብ Profile ኣራኽቡ።',
    languagePrompt: 'ቋንቋ ቦት ምረጹ።',
    languageChanged: 'ቋንቋ ቦት ተቐይሩ።',
    customHint: 'ዕለታት ከምዚ ስደዱ: /custom YYYY-MM-DD YYYY-MM-DD',
    report: 'ጸብጻብ መሸጣ',
    sales: 'ጠቕላላ መሸጣ',
    profit: 'መኽሰብ',
    cash: 'ጥረ ገንዘብ',
    digital: 'ዲጂታል ክፍሊት',
    expenses: 'ወጻኢታት',
    debt: 'ዘይተኸፍለ ልቃሕ',
    credit: 'ልቃሕ ዓማዊል',
    stock: 'ጠቕላላ ክምችት',
    expenseList: 'ናይ ቀረባ ወጻኢታት',
    noData: 'ሓበሬታ ኣይተረኽበን።',
    buttons: { today: 'ናይ ሎሚ', week: 'ናይዚ ሰሙን', month: 'ናይዚ ወርሒ', all: 'ናይ ኩሉ ግዜ', custom: 'ዕለት ምረጽ', credit: 'ልቃሕ', stock: 'ክምችት', expenses: 'ወጻኢታት', help: 'ሓገዝ', menu: 'ምናሌ', language: 'ቋንቋ' },
    languages: { am: 'ኣማርኛ', om: 'ኦሮምኛ', ti: 'ትግርኛ', en: 'English' },
  },
  en: {
    welcome: 'Welcome to SuqSmart Bot.',
    linkHint: 'Connect your shop by tapping “Connect Telegram Bot” in your profile.',
    linked: 'Your shop is connected. Choose a report below.',
    invalidReferral: 'Referral code not found or another Telegram account is already linked.',
    menu: 'Choose a report or information below.',
    help: 'Commands: /menu, /daily, /weekly, /monthly, /alltime, /custom YYYY-MM-DD YYYY-MM-DD, /credit, /stock, /expenses, /lang.',
    noShop: 'No linked shop found. Connect from your profile first.',
    languagePrompt: 'Choose the bot language.',
    languageChanged: 'Bot language updated.',
    customHint: 'Send dates like this: /custom YYYY-MM-DD YYYY-MM-DD',
    report: 'Sales report',
    sales: 'Gross sales',
    profit: 'Profit',
    cash: 'Cash',
    digital: 'Digital payments',
    expenses: 'Expenses',
    debt: 'Outstanding credit',
    credit: 'Customer credit',
    stock: 'Stock summary',
    expenseList: 'Recent expenses',
    noData: 'No records found.',
    buttons: { today: 'Today', week: 'This week', month: 'This month', all: 'All time', custom: 'Custom dates', credit: 'Credit', stock: 'Stock', expenses: 'Expenses', help: 'Help', menu: 'Menu', language: 'Language' },
    languages: { am: 'Amharic', om: 'Afaan Oromoo', ti: 'Tigrinya', en: 'English' },
  },
};
