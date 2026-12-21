import { describe, expect, it } from 'vitest';
import {
  ABANDONED_ACTIVE_MINUTES,
  ABANDONED_RECOVERY_TTL_DAYS,
  abandonedCaptureSchema,
  generateRecoveryToken,
  isAbandoned,
  isRecoveryExpired,
  normalizeAbandonedPhone,
  renderAbandonedMessage,
  recoveryExpiryAt,
} from './abandoned-carts';
import { buildWhatsAppLink } from './whatsapp';

describe('normalizeAbandonedPhone', () => {
  it('normalizes a local Iraqi number', () => {
    expect(normalizeAbandonedPhone('07712345678')).toBe('9647712345678');
  });

  it('accepts +964, 00964 and formatted input', () => {
    expect(normalizeAbandonedPhone('+964 771 234 5678')).toBe('9647712345678');
    expect(normalizeAbandonedPhone('009647712345678')).toBe('9647712345678');
    expect(normalizeAbandonedPhone('077-1234-5678')).toBe('9647712345678');
  });

  it('keeps an already-international number', () => {
    expect(normalizeAbandonedPhone('9647712345678')).toBe('9647712345678');
  });

  it('rejects non-Iraqi and invalid numbers', () => {
    expect(normalizeAbandonedPhone('+12025550123')).toBeNull();
    expect(normalizeAbandonedPhone('123')).toBeNull();
    expect(normalizeAbandonedPhone('')).toBeNull();
  });
});

describe('abandonedCaptureSchema', () => {
  const base = {
    storeSlug: 'aura',
    phone: '07712345678',
    items: [{ productId: '11111111-1111-4111-8111-111111111111', qty: 2 }],
  };

  it('normalizes the phone and strips unknown price fields', () => {
    const parsed = abandonedCaptureSchema.parse({
      ...base,
      name: 'Layla',
      items: [...base.items, { productId: '22222222-2222-4222-8222-222222222222', variantId: null, qty: 1, unitPrice: 1 }],
    });
    expect(parsed.phone).toBe('9647712345678');
    expect(parsed.items[0]).not.toHaveProperty('unitPrice');
  });

  it('rejects invalid quantities and empty item lists', () => {
    expect(abandonedCaptureSchema.safeParse({ ...base, items: [] }).success).toBe(false);
    expect(
      abandonedCaptureSchema.safeParse({ ...base, items: [{ ...base.items[0], qty: 0 }] }).success,
    ).toBe(false);
    expect(
      abandonedCaptureSchema.safeParse({ ...base, items: [{ ...base.items[0], qty: 100 }] }).success,
    ).toBe(false);
  });

  it('rejects too many units and too many lines', () => {
    expect(
      abandonedCaptureSchema.safeParse({
        ...base,
        items: Array.from({ length: 50 }, (_, index) => ({
          productId: `33333333-3333-4333-8333-333333333${String(index).padStart(3, '0')}`,
          qty: 5,
        })),
      }).success,
    ).toBe(false);
    expect(
      abandonedCaptureSchema.safeParse({
        ...base,
        items: Array.from({ length: 51 }, (_, index) => ({
          productId: `44444444-4444-4444-8444-444444444${String(index).padStart(3, '0')}`,
          qty: 1,
        })),
      }).success,
    ).toBe(false);
  });

  it('rejects an invalid phone', () => {
    expect(abandonedCaptureSchema.safeParse({ ...base, phone: '123' }).success).toBe(false);
  });
});

describe('abandoned thresholds and tokens', () => {
  const now = new Date('2026-12-21T12:00:00.000Z');

  it('treats carts younger than the threshold as active', () => {
    expect(isAbandoned(new Date(now.getTime() - 59 * 60_000), now)).toBe(false);
    expect(isAbandoned(new Date(now.getTime() - 61 * 60_000), now)).toBe(true);
    expect(isAbandoned(new Date(now.getTime() - ABANDONED_ACTIVE_MINUTES * 60_000), now)).toBe(true);
  });

  it('generates unguessable 43-char tokens', () => {
    const a = generateRecoveryToken();
    const b = generateRecoveryToken();
    expect(a).toHaveLength(43);
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a).not.toBe(b);
  });

  it('uses a 30-day recovery expiry and treats missing/old tokens as expired', () => {
    const now = new Date('2026-12-21T12:00:00.000Z');
    const expires = recoveryExpiryAt(now);
    expect(ABANDONED_RECOVERY_TTL_DAYS).toBe(30);
    expect(expires.toISOString()).toBe('2027-01-20T12:00:00.000Z');
    expect(isRecoveryExpired(expires, now)).toBe(false);
    expect(isRecoveryExpired(new Date(now.getTime() - 1), now)).toBe(true);
    expect(isRecoveryExpired(null, now)).toBe(true);
    expect(isRecoveryExpired('not-a-date', now)).toBe(true);
  });
});

describe('abandoned WhatsApp message', () => {
  it('renders the template with customer, store, items, total and link', () => {
    const message = renderAbandonedMessage(
      'Hi {customer}, your cart at {store} is still saved.\n{items}\nTotal: {total}\nRecover: {link}',
      { customer: 'Layla', store: 'Aura', items: '• Serum × 2', total: '50,000 IQD', link: 'https://x/recover' },
    );
    expect(message).toBe(
      'Hi Layla, your cart at Aura is still saved.\n• Serum × 2\nTotal: 50,000 IQD\nRecover: https://x/recover',
    );
  });

  it('builds a wa.me link for the recovery message', () => {
    const link = buildWhatsAppLink('9647712345678', renderAbandonedMessage('Hi {customer}', { customer: 'Layla' }));
    expect(link).toBe('https://wa.me/9647712345678?text=Hi%20Layla');
  });

  it('keeps unknown placeholders untouched', () => {
    expect(renderAbandonedMessage('{customer} {missing}', { customer: 'Layla' })).toBe('Layla {missing}');
  });
});