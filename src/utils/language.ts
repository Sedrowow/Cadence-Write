export type LanguageMode = 'auto' | 'en' | 'de';
export type DetectedLanguage = 'en' | 'de' | 'unknown';

const ENGLISH_WORDS = new Set([
  'the', 'and', 'is', 'are', 'this', 'that', 'with', 'you', 'your', 'we', 'should',
  'have', 'from', 'for', 'need', 'please', 'hello', 'thanks', 'receive', 'recieve',
  'utilize', 'basically', 'definately', 'seperate', 'alot',
]);
const GERMAN_WORDS = new Set([
  'der', 'die', 'das', 'und', 'ist', 'sind', 'ich', 'wir', 'sie', 'ein', 'eine',
  'einer', 'einen', 'mit', 'nicht', 'für', 'auf', 'von', 'dass', 'bitte', 'danke',
  'hallo', 'können', 'haben', 'wird', 'garnicht', 'warscheinlich', 'standart',
]);

export function detectLanguage(text: string): DetectedLanguage {
  const words = text.toLocaleLowerCase().match(/\p{L}+/gu) ?? [];
  let en = 0;
  let de = 0;
  for (const word of words) {
    if (ENGLISH_WORDS.has(word)) en++;
    if (GERMAN_WORDS.has(word)) de++;
  }
  if (en === 0 && de === 0) return 'unknown';
  if (en > de && (en >= 2 || words.length === 1)) return 'en';
  if (de > en && (de >= 2 || words.length === 1)) return 'de';
  return 'unknown';
}

export function resolveLanguage(text: string, mode: LanguageMode): DetectedLanguage {
  return mode === 'auto' ? detectLanguage(text) : mode;
}

export function languageLabel(language: DetectedLanguage): string {
  return language === 'en' ? 'English' : language === 'de' ? 'German' : 'Undetermined';
}
