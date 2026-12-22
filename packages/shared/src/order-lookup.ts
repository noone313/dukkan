// Storefront customer accounts are hidden from the UI while this flag is false.
// Flip it to true to bring back account/login links across all themes.
export const STOREFRONT_CUSTOMER_ACCOUNTS_ENABLED = false;

const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const TATWEEL = /\u0640/g;

/**
 * Normalize an Arabic name for tolerant matching:
 * remove diacritics and tatweel, unify alef forms, ى -> ي, ة -> ه,
 * lower-case Latin letters and collapse whitespace.
 */
export function normalizeArabicName(input: string): string {
  return (input ?? '')
    .normalize('NFKC')
    .replace(TASHKEEL, '')
    .replace(TATWEEL, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Normalized words of a name, keeping only words of 2+ characters. */
export function nameTokens(input: string): string[] {
  return normalizeArabicName(input)
    .split(' ')
    .filter((token) => token.length >= 2);
}

/**
 * True when every meaningful word of the entered name (2+ chars) appears
 * as a word in the order's shipping name, and at least one word was entered.
 */
export function nameMatchesOrder(orderName: string, inputName: string): boolean {
  const wanted = nameTokens(inputName);
  if (wanted.length === 0) return false;
  const have = new Set(normalizeArabicName(orderName).split(' ').filter(Boolean));
  return wanted.every((token) => have.has(token));
}
