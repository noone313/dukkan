import ar from '../messages/ar.json';
import en from '../messages/en.json';

export const LOCALES = ['ar', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ar';

export const messages = { ar, en } as const;

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function getMessages(locale: string) {
  return messages[isLocale(locale) ? locale : DEFAULT_LOCALE];
}
