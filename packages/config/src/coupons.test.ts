import { describe, expect, it } from 'vitest';
import { calculateTotals, validateCoupon } from './coupons';

const coupon = {
  type: 'percent' as const,
  value: 10,
  minSubtotal: 0,
  maxUses: null,
  usedCount: 0,
  startsAt: null,
  endsAt: null,
  isActive: true,
};

describe('calculateTotals', () => {
  it('sums lines and adds shipping', () => {
    const t = calculateTotals(
      [
        { price: 10, qty: 2 },
        { price: 5.5, qty: 1 },
      ],
      null,
      3,
    );
    expect(t.subtotal).toBe(25.5);
    expect(t.discount).toBe(0);
    expect(t.total).toBe(28.5);
  });

  it('applies percent discount and rounds', () => {
    const t = calculateTotals([{ price: 33.33, qty: 3 }], coupon, 5);
    expect(t.subtotal).toBe(99.99);
    expect(t.discount).toBe(10);
    expect(t.total).toBe(94.99);
  });

  it('caps fixed discount at subtotal', () => {
    const t = calculateTotals([{ price: 8, qty: 1 }], { type: 'fixed', value: 50 }, 0);
    expect(t.discount).toBe(8);
    expect(t.total).toBe(0);
  });

  it('never produces negative totals', () => {
    const t = calculateTotals([], { type: 'fixed', value: 10 }, 4);
    expect(t.total).toBe(4);
  });
});

describe('validateCoupon', () => {
  it('accepts a valid coupon', () => {
    expect(validateCoupon(coupon, 100).ok).toBe(true);
  });
  it('rejects exhausted coupons', () => {
    expect(validateCoupon({ ...coupon, maxUses: 2, usedCount: 2 }, 100)).toEqual({
      ok: false,
      error: 'COUPON_EXHAUSTED',
    });
  });
  it('rejects expired coupons', () => {
    const past = new Date(Date.now() - 86_400_000).toISOString();
    expect(validateCoupon({ ...coupon, endsAt: past }, 100).error).toBe('COUPON_EXPIRED');
  });
  it('rejects below minimum subtotal', () => {
    expect(validateCoupon({ ...coupon, minSubtotal: 50 }, 40).error).toBe('COUPON_MIN_SUBTOTAL');
  });
});
