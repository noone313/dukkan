import { roundMoney } from './money';

export interface CouponLike {
  type: 'percent' | 'fixed';
  value: number;
  minSubtotal: number;
  maxUses: number | null;
  usedCount: number;
  startsAt: string | Date | null;
  endsAt: string | Date | null;
  isActive: boolean;
}

export interface CartLine {
  price: number;
  qty: number;
}

export interface CartTotals {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
}

/** Computes cart totals; coupon discount never exceeds the subtotal. */
export function calculateTotals(
  lines: CartLine[],
  coupon: { type: 'percent' | 'fixed'; value: number } | null,
  shippingFee: number,
): CartTotals {
  const subtotal = roundMoney(lines.reduce((sum, l) => sum + l.price * l.qty, 0));
  let discount = 0;
  if (coupon) {
    discount =
      coupon.type === 'percent'
        ? roundMoney((subtotal * coupon.value) / 100)
        : roundMoney(coupon.value);
    discount = Math.min(discount, subtotal);
  }
  const total = roundMoney(Math.max(0, subtotal - discount) + shippingFee);
  return { subtotal, discount, shipping: roundMoney(shippingFee), total };
}

export function validateCoupon(
  coupon: CouponLike,
  subtotal: number,
  now: Date = new Date(),
): { ok: boolean; error?: string } {
  if (!coupon.isActive) return { ok: false, error: 'COUPON_INACTIVE' };
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses)
    return { ok: false, error: 'COUPON_EXHAUSTED' };
  if (coupon.startsAt && new Date(coupon.startsAt) > now) return { ok: false, error: 'COUPON_NOT_STARTED' };
  if (coupon.endsAt && new Date(coupon.endsAt) < now) return { ok: false, error: 'COUPON_EXPIRED' };
  if (subtotal < coupon.minSubtotal) return { ok: false, error: 'COUPON_MIN_SUBTOTAL' };
  return { ok: true };
}
