import { z } from 'zod';

/** 32 random bytes base64url-encoded → 43 chars, unguessable. */
export function generateRecoveryToken(): string {
  const runtime = globalThis as unknown as {
    crypto?: { getRandomValues?: (array: Uint8Array) => Uint8Array };
  };
  if (!runtime.crypto?.getRandomValues) throw new Error('CRYPTO_UNAVAILABLE');
  const bytes = new Uint8Array(32);
  runtime.crypto.getRandomValues(bytes);
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let output = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index]!;
    const second = bytes[index + 1];
    const third = bytes[index + 2];
    output += alphabet[first >> 2];
    output += alphabet[((first & 3) << 4) | ((second ?? 0) >> 4)];
    if (second !== undefined) output += alphabet[((second & 15) << 2) | ((third ?? 0) >> 6)];
    if (third !== undefined) output += alphabet[third & 63];
  }
  return output;
}

export const ABANDONED_ACTIVE_MINUTES = 60;

export const ABANDONED_RECOVERY_TTL_DAYS = 30;
export const ABANDONED_STORE_OPEN_LIMIT = 1000;
export const ABANDONED_MAX_LINES = 50;
export const ABANDONED_MAX_QTY = 99;
export const ABANDONED_MAX_TOTAL_QTY = 200;
export const ABANDONED_CLEANUP_OPEN_DAYS = 30;
export const ABANDONED_CLEANUP_ORDERED_DAYS = 90;

export function recoveryExpiryAt(now: Date = new Date(), days: number = ABANDONED_RECOVERY_TTL_DAYS): Date {
  return new Date(now.getTime() + days * 86_400_000);
}

export function isRecoveryExpired(
  expiresAt: Date | string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!expiresAt) return true;
  const time = new Date(expiresAt).getTime();
  return Number.isNaN(time) || time <= now.getTime();
}

export const ABANDONED_STATUSES = ['open', 'recovered', 'ordered', 'dismissed'] as const;
export type AbandonedCartStatus = (typeof ABANDONED_STATUSES)[number];

export interface AbandonedCartItem {
  productId: string;
  variantId: string | null;
  nameAr: string;
  nameEn: string;
  qty: number;
  unitPrice: number;
}

export interface AbandonedCartSnapshot {
  items: AbandonedCartItem[];
  subtotal: number;
  currency: string;
}

const LOCAL_IRAQI = /^07\d{9}$/;
const INTERNATIONAL_IRAQI = /^9647\d{9}$/;

/**
 * Canonical Iraqi phone: `9647XXXXXXXXX` (13 digits).
 * Accepts 07xxxxxxxxx, 00964..., +964... and already-international 9647...
 * Returns null for anything else so callers can reject or disable the action.
 */
export function normalizeAbandonedPhone(input: string): string | null {
  const digits = (input ?? '').replace(/[\s\-().+]/g, '');
  if (!digits) return null;
  if (digits.startsWith('00')) {
    return /^9647\d{9}$/.test(digits.slice(2)) ? digits.slice(2) : null;
  }
  if (LOCAL_IRAQI.test(digits)) return `964${digits.slice(1)}`;
  if (INTERNATIONAL_IRAQI.test(digits)) return digits;
  return null;
}

export const abandonedPhoneSchema = z
  .string()
  .min(6)
  .max(30)
  .transform((value) => normalizeAbandonedPhone(value))
  .refine((value): value is string => value !== null, { message: 'INVALID_PHONE' });

export const abandonedCaptureItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullable().optional(),
  qty: z.number().int().min(1).max(ABANDONED_MAX_QTY),
});

export const abandonedCaptureSchema = z
  .object({
    storeSlug: z.string().min(1).max(80),
    phone: abandonedPhoneSchema,
    name: z.string().min(2).max(80).optional(),
    items: z.array(abandonedCaptureItemSchema).min(1).max(ABANDONED_MAX_LINES),
  })
  .refine((value) => value.items.reduce((sum, item) => sum + item.qty, 0) <= ABANDONED_MAX_TOTAL_QTY, {
    message: 'TOO_MANY_ITEMS',
    path: ['items'],
  });

export type AbandonedCaptureInput = z.infer<typeof abandonedCaptureSchema>;

export function isAbandoned(
  lastActivityAt: Date | string,
  now: Date = new Date(),
  minutes: number = ABANDONED_ACTIVE_MINUTES,
): boolean {
  const last = new Date(lastActivityAt).getTime();
  if (Number.isNaN(last)) return true;
  return now.getTime() - last >= minutes * 60_000;
}

export function formatAbandonedItems(
  items: { nameAr: string; nameEn: string; qty: number }[],
  locale: 'ar' | 'en',
  max = 6,
): string {
  const lines = items.slice(0, max).map((item) => {
    const name = locale === 'ar' ? item.nameAr : item.nameEn;
    return `• ${name} × ${item.qty}`;
  });
  if (items.length > max) lines.push(`… +${items.length - max}`);
  return lines.join('\n');
}

export const ABANDONED_DEFAULT_TEMPLATES = {
  ar: 'أهلاً {customer}، سلتك في {store} ما زالت محفوظة.\n{items}\nالمجموع: {total}\nلاستعادة سلتك: {link}',
  en: 'Hi {customer}, your cart at {store} is still saved.\n{items}\nTotal: {total}\nRecover your cart: {link}',
} as const;

export function renderAbandonedMessage(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}