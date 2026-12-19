import type { Language } from '@/lib/types';

export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 2147483640) + 1;
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

export function seededShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pickRandom<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

export function formatNumber(
  value: number | string,
  lang: Language,
  usePersianDigits: boolean,
): string {
  if (lang === 'fa' && usePersianDigits) {
    return toPersianDigits(value);
  }
  return String(value);
}

/**
 * Normalizes Persian letters so crossword intersections match consistently
 * (e.g., آ/أ/إ -> ا, ي/ئ -> ی, ك -> ک, ة -> ه, removes diacritics, ZWNJ, and spaces).
 */
export function normalizePersianWord(raw: string): string {
  return raw
    .trim()
    .replace(/[\u200B-\u200F\u202A-\u202E\u064B-\u065F\u0670\u0640\s\-]/g, '')
    .replace(/[آأإٱ]/g, 'ا')
    .replace(/[يئى]/g, 'ی')
    .replace(/[ك]/g, 'ک')
    .replace(/[ة]/g, 'ه')
    .replace(/[ؤ]/g, 'و');
}

export function normalizeEnglishWord(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z]/g, '');
}

export function normalizeWordForLang(raw: string, lang: Language): string {
  return lang === 'fa' ? normalizePersianWord(raw) : normalizeEnglishWord(raw);
}
