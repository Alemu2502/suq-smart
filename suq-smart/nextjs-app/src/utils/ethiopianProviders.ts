import { Language } from '@/types/pos';

export interface ProviderItem {
  id: string;
  labels: Record<Language, string>;
}

export const ETHIOPIAN_PROVIDERS: ProviderItem[] = [
  { id: 'Telebirr', labels: { am: 'ቴሌብር (Telebirr)', om: 'Telebirr', ti: 'ቴሌብር (Telebirr)', en: 'Telebirr' } },
  { id: 'CBE', labels: { am: 'የኢትዮጵያ ንግድ ባንክ (CBE)', om: 'Baankii Daldalaa (CBE)', ti: 'ንግዲ ባንኪ ኢትዮጵያ (CBE)', en: 'CBE / CBE Birr' } },
  { id: 'MPesa', labels: { am: 'ኤም-ፔሳ (M-Pesa)', om: 'M-Pesa', ti: 'ኤም-ፔሳ (M-Pesa)', en: 'M-Pesa' } },
  { id: 'eBirr', labels: { am: 'ኢ-ብር (eBirr)', om: 'eBirr', ti: 'ኢ-ብር (eBirr)', en: 'eBirr' } },
  { id: 'Kacha', labels: { am: 'ካቻ (Kacha)', om: 'Kacha', ti: 'ካቻ (Kacha)', en: 'Kacha' } },
  { id: 'Awash', labels: { am: 'አዋሽ ባንክ (Awash)', om: 'Baankii Awaash', ti: 'ኣዋሽ ባንኪ', en: 'Awash Bank' } },
  { id: 'Abyssinia', labels: { am: 'አቢሲኒያ ባንክ (BoA)', om: 'Baankii Abisiiniyaa (BoA)', ti: 'ኣቢሲንያ ባንኪ (BoA)', en: 'Bank of Abyssinia (BoA)' } },
  { id: 'Dashen', labels: { am: 'ዳሽን ባንክ (Dashen)', om: 'Baankii Daashin', ti: 'ዳሽን ባንኪ', en: 'Dashen Bank' } },
  { id: 'Coopay', labels: { am: 'ኦሮሚያ ኅብረት ሥራ ባንክ (Coopay)', om: 'Baankii Hojii Gamtaa Oromiyaa', ti: 'ሕብረት ስራሕ ባንኪ ኦሮሚያ', en: 'Cooperative Bank (Coopay)' } },
  { id: 'Oromia', labels: { am: 'ኦሮሚያ ባንክ', om: 'Baankii Oromiyaa', ti: 'ኦሮሚያ ባንኪ', en: 'Oromia Bank' } },
  { id: 'Nib', labels: { am: 'ንብ ባንክ (Nib)', om: 'Baankii Nib', ti: 'ንብ ባንኪ', en: 'Nib International Bank' } },
  { id: 'Zemen', labels: { am: 'ዘመን ባንክ (Zemen)', om: 'Baankii Zaman', ti: 'ዘመን ባንኪ', en: 'Zemen Bank' } },
  { id: 'Hibret', labels: { am: 'ኅብረት ባንክ (Hibret)', om: 'Baankii Hibret', ti: 'ሕብረት ባንኪ', en: 'Hibret Bank' } },
  { id: 'Wegagen', labels: { am: 'ወጋገን ባንክ (Wegagen)', om: 'Baankii Wagaagan', ti: 'ወጋገን ባንኪ', en: 'Wegagen Bank' } },
  { id: 'Bunna', labels: { am: 'ቡና ባንክ (Bunna)', om: 'Baankii Bunaa', ti: 'ቡና ባንኪ', en: 'Bunna Bank' } },
  { id: 'Berhan', labels: { am: 'ብርሃን ባንክ (Berhan)', om: 'Baankii Birhaan', ti: 'ብርሃን ባንኪ', en: 'Berhan Bank' } },
  { id: 'Abay', labels: { am: 'አባይ ባንክ (Abay)', om: 'Baankii Abbay', ti: 'ኣባይ ባንኪ', en: 'Abay Bank' } },
  { id: 'Enat', labels: { am: 'እናት ባንክ (Enat)', om: 'Baankii Innaat', ti: 'እናት ባንኪ', en: 'Enat Bank' } },
  { id: 'Lion', labels: { am: 'አንበሳ ባንክ (Lion)', om: 'Baankii Anbassaa', ti: 'ኣንበሳ ባንኪ', en: 'Lion Bank' } },
  { id: 'Amhara', labels: { am: 'አማራ ባንክ', om: 'Baankii Amaaraa', ti: 'ኣምሓራ ባንኪ', en: 'Amhara Bank' } },
  { id: 'Tsedey', labels: { am: 'ፀደይ ባንክ (Tsedey)', om: 'Baankii Tsaday', ti: 'ጸደይ ባንኪ', en: 'Tsedey Bank' } },
  { id: 'Siinqee', labels: { am: 'ሲንቄ ባንክ (Siinqee)', om: 'Baankii Siinqee', ti: 'ሲንቄ ባንኪ', en: 'Siinqee Bank' } },
  { id: 'Ahadu', labels: { am: 'አሐዱ ባንክ (Ahadu)', om: 'Baankii Ahaduu', ti: 'ኣሓዱ ባንኪ', en: 'Ahadu Bank' } },
  { id: 'Hijra', labels: { am: 'ሂጅራ ባንክ (Hijra)', om: 'Baankii Hijraa', ti: 'ሂጅራ ባንኪ', en: 'Hijra Bank' } },
  { id: 'ZamZam', labels: { am: 'ዘምዘም ባንክ (ZamZam)', om: 'Baankii Zamzam', ti: 'ዘምዘም ባንኪ', en: 'ZamZam Bank' } },
  { id: 'Goh', labels: { am: 'ጎህ ቤቶች ባንክ (Goh)', om: 'Baankii Manaa Goh', ti: 'ጎህ ቤታት ባንኪ', en: 'Goh Betoch Bank' } },
  { id: 'Gadaa', labels: { am: 'ገዳ ባንክ (Gadaa)', om: 'Baankii Gadaa', ti: 'ገዳ ባንኪ', en: 'Gadaa Bank' } },
  { id: 'Shabelle', labels: { am: 'ሸበሌ ባንክ (Shabelle)', om: 'Baankii Shabalee', ti: 'ሸበሌ ባንኪ', en: 'Shabelle Bank' } },
  { id: 'Rammis', labels: { am: 'ራሚስ ባንክ (Rammis)', om: 'Baankii Rammis', ti: 'ራሚስ ባንኪ', en: 'Rammis Bank' } },
  { id: 'Global', labels: { am: 'ግሎባል ባንክ (Global)', om: 'Baankii Global', ti: 'ግሎባል ባንኪ', en: 'Global Bank Ethiopia' } },
];

export function getProviderLabel(id: string, lang: Language): string {
  return ETHIOPIAN_PROVIDERS.find((p) => p.id === id)?.labels[lang] ?? id;
}
