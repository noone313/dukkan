import type { Locale } from './constants';

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function toNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const n = typeof value === 'number' ? value : parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

function intlLocale(locale: Locale | string): string {
  return locale === 'ar' ? 'ar-IQ-u-nu-latn' : 'en-US';
}

export function formatMoney(
  amount: string | number,
  currency: string = 'IQD',
  locale: Locale | string = 'ar',
): string {
  const value = toNumber(amount);
  const noDecimals = currency === 'IQD';
  return new Intl.NumberFormat(intlLocale(locale), {
    style: 'currency',
    currency,
    minimumFractionDigits: noDecimals ? 0 : 2,
    maximumFractionDigits: noDecimals ? 0 : 2,
  }).format(value);
}

export function formatNumber(value: number, locale: Locale | string = 'ar'): string {
  return new Intl.NumberFormat(intlLocale(locale)).format(value);
}

export function formatDate(
  date: Date | string,
  locale: Locale | string = 'ar',
  withTime = false,
): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(intlLocale(locale), {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' as const } : {}),
  }).format(d);
}

export function currencySymbol(currency: string): string {
  const parts = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
  }).formatToParts(0);
  return parts.find((p) => p.type === 'currency')?.value ?? currency;
}
