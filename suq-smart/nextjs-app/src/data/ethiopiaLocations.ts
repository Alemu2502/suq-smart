import { Language } from '@/types/pos';

export const ETHIOPIA_REGIONS: { id: string; label: Record<Language, string> }[] = [
  { id: 'Addis Ababa', label: { am: 'አዲስ አበባ', om: 'Addis Ababa', ti: 'ኣዲስ ኣበባ', en: 'Addis Ababa' } },
  { id: 'Oromia', label: { am: 'ኦሮሚያ', om: 'Oromiyaa', ti: 'ኦሮሚያ', en: 'Oromia' } },
  { id: 'Amhara', label: { am: 'አማራ', om: 'Amaaraa', ti: 'ኣምሓራ', en: 'Amhara' } },
  { id: 'Tigray', label: { am: 'ትግራይ', om: 'Tigraay', ti: 'ትግራይ', en: 'Tigray' } },
  { id: 'Sidama', label: { am: 'ሲዳማ', om: 'Sidaamaa', ti: 'ሲዳማ', en: 'Sidama' } },
  { id: 'Central Ethiopia', label: { am: 'ማዕከላዊ ኢትዮጵያ', om: 'Giddu-galeessa Itoophiyaa', ti: 'ማእከላይ ኢትዮጵያ', en: 'Central Ethiopia' } },
  { id: 'South Ethiopia', label: { am: 'ደቡብ ኢትዮጵያ', om: 'Kibba Itoophiyaa', ti: 'ደቡብ ኢትዮጵያ', en: 'South Ethiopia' } },
  { id: 'South West', label: { am: 'ደቡብ ምዕራብ', om: 'Kibba Lixaa', ti: 'ደቡብ ምዕራብ', en: 'South West' } },
  { id: 'Dire Dawa', label: { am: 'ድሬዳዋ', om: 'Dirre Dhawaa', ti: 'ድሬዳዋ', en: 'Dire Dawa' } },
  { id: 'Harari', label: { am: 'ሐረሪ', om: 'Hararii', ti: 'ሐረሪ', en: 'Harari' } },
  { id: 'Somali', label: { am: 'ሶማሌ', om: 'Soomaalee', ti: 'ሶማሌ', en: 'Somali' } },
  { id: 'Afar', label: { am: 'አፋር', om: 'Afaar', ti: 'ዓፋር', en: 'Afar' } },
  { id: 'Benishangul-Gumuz', label: { am: 'ቤኒሻንጉል ጉሙዝ', om: 'Beenishaangul Gumuz', ti: 'ቤኒሻንጉል ጉሙዝ', en: 'Benishangul-Gumuz' } },
  { id: 'Gambela', label: { am: 'ጋምቤላ', om: 'Gaambeellaa', ti: 'ጋምቤላ', en: 'Gambela' } },
];
