
// import { Language } from '@/types/pos';

// const FIDEL_ROWS: Record<string, string[]> = {
//   h: ['ሀ', 'ሁ', 'ሂ', 'ሃ', 'ሄ', 'ህ', 'ሆ'], l: ['ለ', 'ሉ', 'ሊ', 'ላ', 'ሌ', 'ል', 'ሎ'],
//   m: ['መ', 'ሙ', 'ሚ', 'ማ', 'ሜ', 'ም', 'ሞ'], s: ['ሰ', 'ሱ', 'ሲ', 'ሳ', 'ሴ', 'ስ', 'ሶ'],
//   r: ['ረ', 'ሩ', 'ሪ', 'ራ', 'ሬ', 'ር', 'ሮ'], sh: ['ሸ', 'ሹ', 'ሺ', 'ሻ', 'ሼ', 'ሽ', 'ሾ'],
//   q: ['ቀ', 'ቁ', 'ቂ', 'ቃ', 'ቄ', 'ቅ', 'ቆ'], b: ['በ', 'ቡ', 'ቢ', 'ባ', 'ቤ', 'ብ', 'ቦ'],
//   v: ['ቨ', 'ቩ', 'ቪ', 'ቫ', 'ቬ', 'ቭ', 'ቮ'], t: ['ተ', 'ቱ', 'ቲ', 'ታ', 'ቴ', 'ት', 'ቶ'],
//   c: ['ቸ', 'ቹ', 'ቺ', 'ቻ', 'ቼ', 'ች', 'ቾ'], ch: ['ጨ', 'ጩ', 'ጪ', 'ጫ', 'ጬ', 'ጭ', 'ጮ'],
//   n: ['ነ', 'ኑ', 'ኒ', 'ና', 'ኔ', 'ን', 'ኖ'], ny: ['ኘ', 'ኙ', 'ኚ', 'ኛ', 'ኜ', 'ኝ', 'ኞ'],
//   k: ['ከ', 'ኩ', 'ኪ', 'ካ', 'ኬ', 'ክ', 'ኮ'], w: ['ወ', 'ዉ', 'ዊ', 'ዋ', 'ዌ', 'ው', 'ዎ'],
//   z: ['ዘ', 'ዙ', 'ዚ', 'ዛ', 'ዜ', 'ዝ', 'ዞ'], zh: ['ዠ', 'ዡ', 'ዢ', 'ዣ', 'ዤ', 'ዥ', 'ዦ'],
//   y: ['የ', 'ዩ', 'ዪ', 'ያ', 'ዬ', 'ይ', 'ዮ'], d: ['ደ', 'ዱ', 'ዲ', 'ዳ', 'ዴ', 'ድ', 'ዶ'],
//   j: ['ጀ', 'ጁ', 'ጂ', 'ጃ', 'ጄ', 'ጅ', 'ጆ'], g: ['ገ', 'ጉ', 'ጊ', 'ጋ', 'ጌ', 'ግ', 'ጎ'],
//   th: ['ጠ', 'ጡ', 'ጢ', 'ጣ', 'ጤ', 'ጥ', 'ጦ'], ph: ['ጰ', 'ጱ', 'ጲ', 'ጳ', 'ጴ', 'ጵ', 'ጶ'],
//   ts: ['ጸ', 'ጹ', 'ጺ', 'ጻ', 'ጼ', 'ጽ', 'ጾ'], f: ['ፈ', 'ፉ', 'ፊ', 'ፋ', 'ፌ', 'ፍ', 'ፎ'],
//   p: ['ፐ', 'ፑ', 'ፒ', 'ፓ', 'ፔ', 'ፕ', 'ፖ'],
// };

// const VOWELS: Record<string, number> = { e: 0, u: 1, i: 2, a: 3, o: 6 };
// const VOWEL_OUT = ['e', 'u', 'i', 'a', 'ie', '', 'o'];
// const VOWEL_GEEZ: Record<string, string> = { a: 'አ', u: 'ኡ', i: 'ኢ', e: 'ኤ', o: 'ኦ' };

// const GEEZ_TO_LATIN: Record<string, string> = (() => {
//   const map: Record<string, string> = { 'አ': 'a', 'ኡ': 'u', 'ኢ': 'i', 'ኣ': 'a', 'ኤ': 'e', 'እ': 'e', 'ኦ': 'o', 'ሐ': 'ha', 'ሑ': 'hu', 'ሒ': 'hi', 'ሓ': 'ha', 'ሔ': 'hie', 'ሕ': 'h', 'ሖ': 'ho', 'ፀ': 'tse', 'ፁ': 'tsu', 'ፂ': 'tsi', 'ፃ': 'tsa', 'ፄ': 'tsie', 'ፅ': 'ts', 'ፆ': 'tso' };
//   for (const [key, row] of Object.entries(FIDEL_ROWS)) row.forEach((ch, i) => { map[ch] = key + (VOWEL_OUT.at(i) ?? ''); });
//   return map;
// })();

// export function formatDisplayName(rawName: string, lang: Language): string {
//   const hasGeez = /[\u1200-\u137F]/.test(rawName);
//   if (lang === 'en' || lang === 'om') {
//     return hasGeez ? Array.from(rawName).map((ch) => GEEZ_TO_LATIN[ch] ?? ch).join('') : rawName;
//   }
//   if (hasGeez) return rawName;
//   return rawName.split(/\s+/).map((w) => latinToGeez(w.toLowerCase())).join(' ');
// }

// function latinToGeez(word: string): string {
//   let out = '';
//   for (let i = 0; i < word.length; ) {
//     const two = word.slice(i, i + 2);
//     const one = word.charAt(i);
//     if (one === 'x') { out += 'ክስ'; i += 1; continue; }
//     const key = two in FIDEL_ROWS ? two : one in FIDEL_ROWS ? one : null;
//     if (key) {
//       const step = key.length;
//       const vChar = word.charAt(i + step);
//       const row = FIDEL_ROWS[key];
//       if (vChar && vChar in VOWELS) { out += row.at(VOWELS[vChar]) ?? ''; i += step + 1; }
//       else { out += row.at(5) ?? ''; i += step; }
//     } else if (one in VOWEL_GEEZ) { out += VOWEL_GEEZ[one]; i += 1; }
//     else { out += one; i += 1; }
//   }
//   return out;
// }


import { Language } from '@/types/pos';

const FIDEL_ROWS: Record<string, string[]> = {
  h: ['ሀ', 'ሁ', 'ሂ', 'ሃ', 'ሄ', 'ህ', 'ሆ'], l: ['ለ', 'ሉ', 'ሊ', 'ላ', 'ሌ', 'ል', 'ሎ'],
  m: ['መ', 'ሙ', 'ሚ', 'ማ', 'ሜ', 'ም', 'ሞ'], s: ['ሰ', 'ሱ', 'ሲ', 'ሳ', 'ሴ', 'ስ', 'ሶ'],
  r: ['ረ', 'ሩ', 'ሪ', 'ራ', 'ሬ', 'ር', 'ሮ'], sh: ['ሸ', 'ሹ', 'ሺ', 'ሻ', 'ሼ', 'ሽ', 'ሾ'],
  q: ['ቀ', 'ቁ', 'ቂ', 'ቃ', 'ቄ', 'ቅ', 'ቆ'], b: ['በ', 'ቡ', 'ቢ', 'ባ', 'ቤ', 'ብ', 'ቦ'],
  v: ['ቨ', 'ቩ', 'ቪ', 'ቫ', 'ቬ', 'ቭ', 'ቮ'], t: ['ተ', 'ቱ', 'ቲ', 'ታ', 'ቴ', 'ት', 'ቶ'],
  c: ['ቸ', 'ቹ', 'ቺ', 'ቻ', 'ቼ', 'ች', 'ቾ'], ch: ['ጨ', 'ጩ', 'ጪ', 'ጫ', 'ጬ', 'ጭ', 'ጮ'],
  n: ['ነ', 'ኑ', 'ኒ', 'ና', 'ኔ', 'ን', 'ኖ'], ny: ['ኘ', 'ኙ', 'ኚ', 'ኛ', 'ኜ', 'ኝ', 'ኞ'],
  k: ['ከ', 'ኩ', 'ኪ', 'ካ', 'ኬ', 'ክ', 'ኮ'], w: ['ወ', 'ዉ', 'ዊ', 'ዋ', 'ዌ', 'ው', 'ዎ'],
  z: ['ዘ', 'ዙ', 'ዚ', 'ዛ', 'ዜ', 'ዝ', 'ዞ'], zh: ['ዠ', 'ዡ', 'ዢ', 'ዣ', 'ዤ', 'ዥ', 'ዦ'],
  y: ['የ', 'ዩ', 'ዪ', 'ያ', 'ዬ', 'ይ', 'ዮ'], d: ['ደ', 'ዱ', 'ዲ', 'ዳ', 'ዴ', 'ድ', 'ዶ'],
  j: ['ጀ', 'ጁ', 'ጂ', 'ጃ', 'ጄ', 'ጅ', 'ጆ'], g: ['ገ', 'ጉ', 'ጊ', 'ጋ', 'ጌ', 'ግ', 'ጎ'],
  th: ['ጠ', 'ጡ', 'ጢ', 'ጣ', 'ጤ', 'ጥ', 'ጦ'], ph: ['ጰ', 'ጱ', 'ጲ', 'ጳ', 'ጴ', 'ጵ', 'ጶ'],
  ts: ['ጸ', 'ጹ', 'ጺ', 'ጻ', 'ጼ', 'ጽ', 'ጾ'], f: ['ፈ', 'ፉ', 'ፊ', 'ፋ', 'ፌ', 'ፍ', 'ፎ'],
  p: ['ፐ', 'ፑ', 'ፒ', 'ፓ', 'ፔ', 'ፕ', 'ፖ'],
};

const VOWELS: Record<string, number> = { e: 0, u: 1, i: 2, a: 3, o: 6 };
const VOWEL_OUT = ['e', 'u', 'i', 'a', 'ie', '', 'o'];
const VOWEL_GEEZ: Record<string, string> = { a: 'አ', u: 'ኡ', i: 'ኢ', e: 'ኤ', o: 'ኦ' };

const GEEZ_TO_LATIN: Record<string, string> = (() => {
  const map: Record<string, string> = { 'አ': 'a', 'ኡ': 'u', 'ኢ': 'i', 'ኣ': 'a', 'ኤ': 'e', 'እ': 'e', 'ኦ': 'o', 'ሐ': 'ha', 'ሑ': 'hu', 'ሒ': 'hi', 'ሓ': 'ha', 'ሔ': 'hie', 'ሕ': 'h', 'ሖ': 'ho', 'ፀ': 'tse', 'ፁ': 'tsu', 'ፂ': 'tsi', 'ፃ': 'tsa', 'ፄ': 'tsie', 'ፅ': 'ts', 'ፆ': 'tso' };
  for (const [key, row] of Object.entries(FIDEL_ROWS)) row.forEach((ch, i) => { map[ch] = key + (VOWEL_OUT.at(i) ?? ''); });
  return map;
})();

export function formatDisplayName(rawName: string, lang: Language): string {
  const hasGeez = /[\u1200-\u137F]/.test(rawName);
  if (lang === 'en' || lang === 'om') {
    return hasGeez ? Array.from(rawName).map((ch) => GEEZ_TO_LATIN[ch] ?? ch).join('') : rawName;
  }
  if (hasGeez) return rawName;
  return rawName.split(/\s+/).map((w) => latinToGeez(w.toLowerCase())).join(' ');
}

export function matchesBilingual(rawName: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const norm = (s: string) => s.toLowerCase().replace(/k/g, 'q');
  const raw = rawName.toLowerCase();
  const latin = formatDisplayName(rawName, 'en').toLowerCase();
  const geez = formatDisplayName(rawName, 'am').toLowerCase();
  return raw.includes(q) || latin.includes(q) || norm(latin).includes(norm(q)) || geez.includes(q);
}

function latinToGeez(word: string): string {
  let out = '';
  for (let i = 0; i < word.length; ) {
    const two = word.slice(i, i + 2);
    const one = word.charAt(i);
    if (one === 'x') { out += 'ክስ'; i += 1; continue; }
    const key = two in FIDEL_ROWS ? two : one in FIDEL_ROWS ? one : null;
    if (key) {
      const step = key.length;
      const vChar = word.charAt(i + step);
      const row = FIDEL_ROWS[key];
      if (vChar && vChar in VOWELS) { out += row.at(VOWELS[vChar]) ?? ''; i += step + 1; }
      else { out += row.at(5) ?? ''; i += step; }
    } else if (one in VOWEL_GEEZ) { out += VOWEL_GEEZ[one]; i += 1; }
    else { out += one; i += 1; }
  }
  return out;
}
