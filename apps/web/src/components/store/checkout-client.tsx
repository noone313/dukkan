'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, ShieldCheck, Tag, X } from 'lucide-react';
import type { Locale } from '@dukkan/i18n';
import { createTranslator } from '@/lib/i18n';
import { fmtMoney } from '@/lib/format';

interface CartItem {
  id: string;
  nameAr: string;
  nameEn: string;
  variantNameAr: string | null;
  variantNameEn: string | null;
  unitPrice: number;
  qty: number;
  lineTotal: number;
}

interface CartView {
  items: CartItem[];
  count: number;
  subtotal: number;
}

export interface CheckoutClientProps {
  slug: string;
  base: string;
  locale: Locale;
  currency: string;
  shippingMethods: { id: string; nameAr: string; nameEn: string; fee: string }[];
  paymentMethods: { type: 'card' | 'cod'; nameAr: string; nameEn: string }[];
  customer: { name: string; email: string; phone: string | null } | null;
}

const inputClass =
  'h-10 w-full rounded-[var(--st-radius)] border px-3 text-sm outline-none focus:ring-2';

export function CheckoutClient({
  slug,
  base,
  locale,
  currency,
  shippingMethods,
  paymentMethods,
  customer,
}: CheckoutClientProps) {
  const t = useMemo(() => createTranslator(locale), [locale]);
  const router = useRouter();

  const [cart, setCart] = useState<CartView | null>(null);
  const [name, setName] = useState(customer?.name ?? '');
  const [email, setEmail] = useState(customer?.email ?? '');
  const [phone, setPhone] = useState(customer?.phone ?? '');
  const [city, setCity] = useState('');
  const [street, setStreet] = useState('');
  const [notes, setNotes] = useState('');

  const [shippingId, setShippingId] = useState(shippingMethods[0]?.id ?? '');
  const [payment, setPayment] = useState<'card' | 'cod'>(paymentMethods[0]?.type ?? 'cod');
  const [card, setCard] = useState({ number: '', expiry: '', cvc: '' });

  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [couponBusy, setCouponBusy] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await fetch(`/api/storefront/${slug}/cart`, { cache: 'no-store' });
    if (res.ok) setCart((await res.json()) as CartView);
    else setCart({ items: [], count: 0, subtotal: 0 });
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  const method = shippingMethods.find((m) => m.id === shippingId) ?? null;
  const shippingFee = method ? Number(method.fee) : 0;
  const subtotal = cart?.subtotal ?? 0;
  const discount = coupon ? Math.min(coupon.discount, subtotal) : 0;
  const total = Math.max(0, subtotal - discount + shippingFee);
  const hasCard = paymentMethods.some((p) => p.type === 'card');

  async function applyCoupon() {
    const code = couponInput.trim();
    if (!code) return;
    setCouponBusy(true);
    setCouponError('');
    try {
      const res = await fetch(
        `/api/storefront/${slug}/coupons/${encodeURIComponent(code)}?subtotal=${subtotal}`,
        { cache: 'no-store' },
      );
      const body = (await res.json().catch(() => ({}))) as { code?: string; discount?: number; message?: string };
      if (!res.ok) {
        setCouponError(
          body.message === 'COUPON_MIN' ? t('errors.couponMin') : t('errors.couponInvalid'),
        );
        return;
      }
      if (body.code && typeof body.discount === 'number') {
        setCoupon({ code: body.code, discount: body.discount });
        setCouponInput('');
      }
    } catch {
      setCouponError(t('errors.generic'));
    } finally {
      setCouponBusy(false);
    }
  }

  async function placeOrder(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    if (!shippingId) {
      setError(t('sf.shippingMethod'));
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/storefront/${slug}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          name,
          phone,
          city,
          street,
          notes: notes || undefined,
          shippingMethodId: shippingId,
          paymentMethod: payment,
          couponCode: coupon?.code,
          ...(payment === 'card' ? { card } : {}),
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { orderNumber?: number; email?: string; message?: string };
      if (!res.ok || !body.orderNumber) {
        const message = body.message;
        setError(
          message === 'OUT_OF_STOCK'
            ? t('errors.outOfStock')
            : message === 'CARD_DECLINED'
              ? locale === 'ar'
                ? 'رُفضت البطاقة — جرّب بطاقة أخرى'
                : 'Card declined — try a different card'
              : message === 'CART_EMPTY'
                ? t('sf.emptyCart')
                : t('errors.generic'),
        );
        return;
      }
      window.dispatchEvent(new Event('dukkan:cart'));
      router.push(`${base}/order/${body.orderNumber}?email=${encodeURIComponent(body.email ?? email)}`);
    } catch {
      setError(t('errors.generic'));
    } finally {
      setSubmitting(false);
    }
  }

  if (!cart) {
    return (
      <div className="mx-auto grid max-w-6xl place-items-center px-4 py-24">
        <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--st-muted)' }}>
          <Loader2 className="size-4 animate-spin" />
          {locale === 'ar' ? 'جارٍ التحميل…' : 'Loading…'}
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
        <h1 className="text-lg font-semibold">{t('sf.emptyCart')}</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--st-muted)' }}>
          {t('sf.emptyCartHint')}
        </p>
        <Link
          href={`${base}/products`}
          className="mt-6 inline-flex h-10 items-center rounded-[var(--st-radius)] px-6 text-sm font-medium"
          style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
        >
          {t('sf.continueShopping')}
        </Link>
      </div>
    );
  }

  const label = (item: CartItem) => {
    const variant = locale === 'ar' ? item.variantNameAr : item.variantNameEn;
    return `${locale === 'ar' ? item.nameAr : item.nameEn}${variant ? ` · ${variant}` : ''}`;
  };

  const cardOption = paymentMethods.find((p) => p.type === 'card');
  const codOption = paymentMethods.find((p) => p.type === 'cod');

  return (
    <form onSubmit={placeOrder} className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: 'var(--st-font-display, inherit)' }}>
        {t('sf.checkout')}
      </h1>
      <ol className="mt-3 flex items-center gap-2 text-[11px]" style={{ color: 'var(--st-muted)' }}>
        <li className="inline-flex items-center gap-1.5">
          <span className="grid size-5 place-items-center rounded-full" style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}>✓</span>
          {locale === 'ar' ? 'السلة' : 'Cart'}
        </li>
        <li aria-hidden>—</li>
        <li className="inline-flex items-center gap-1.5 font-medium" style={{ color: 'var(--st-fg)' }}>
          <span className="grid size-5 place-items-center rounded-full border" style={{ borderColor: 'var(--st-primary)', color: 'var(--st-primary)' }}>2</span>
          {locale === 'ar' ? 'الدفع' : 'Payment'}
        </li>
        <li aria-hidden>—</li>
        <li className="inline-flex items-center gap-1.5">
          <span className="grid size-5 place-items-center rounded-full border" style={{ borderColor: 'var(--st-border)' }}>3</span>
          {locale === 'ar' ? 'التأكيد' : 'Confirmation'}
        </li>
      </ol>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <section
            className="rounded-[var(--st-radius)] border p-5"
            style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
          >
            <h2 className="mb-4 text-sm font-semibold">{t('sf.contact')}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5">
                <span className="text-xs" style={{ color: 'var(--st-muted)' }}>
                  {t('sf.fullName')}
                </span>
                <input
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                  style={{ borderColor: 'var(--st-border)' }}
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-xs" style={{ color: 'var(--st-muted)' }}>
                  {t('sf.phone')}
                </span>
                <input
                  required
                  minLength={6}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputClass}
                  dir="ltr"
                  style={{ borderColor: 'var(--st-border)' }}
                />
              </label>
              <label className="space-y-1.5 sm:col-span-2">
                <span className="text-xs" style={{ color: 'var(--st-muted)' }}>
                  {t('sf.email')}
                </span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  dir="ltr"
                  style={{ borderColor: 'var(--st-border)' }}
                />
              </label>
            </div>
          </section>

          <section
            className="rounded-[var(--st-radius)] border p-5"
            style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
          >
            <h2 className="mb-4 text-sm font-semibold">{locale === 'ar' ? 'عنوان التوصيل' : 'Shipping address'}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5">
                <span className="text-xs" style={{ color: 'var(--st-muted)' }}>
                  {t('sf.city')}
                </span>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className={inputClass}
                  style={{ borderColor: 'var(--st-border)' }}
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-xs" style={{ color: 'var(--st-muted)' }}>
                  {t('sf.street')}
                </span>
                <input
                  required
                  minLength={3}
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className={inputClass}
                  style={{ borderColor: 'var(--st-border)' }}
                />
              </label>
              <label className="space-y-1.5 sm:col-span-2">
                <span className="text-xs" style={{ color: 'var(--st-muted)' }}>
                  {t('sf.notes')}
                </span>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-[var(--st-radius)] border px-3 py-2 text-sm outline-none"
                  style={{ borderColor: 'var(--st-border)' }}
                />
              </label>
            </div>
          </section>

          {shippingMethods.length > 0 ? (
            <section
              className="rounded-[var(--st-radius)] border p-5"
              style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
            >
              <h2 className="mb-3 text-sm font-semibold">{t('sf.shippingMethod')}</h2>
              <div className="space-y-2">
                {shippingMethods.map((m) => (
                  <label
                    key={m.id}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-[var(--st-radius)] border px-3 py-2.5 text-sm"
                    style={{ borderColor: shippingId === m.id ? 'var(--st-primary)' : 'var(--st-border)' }}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="shipping"
                        checked={shippingId === m.id}
                        onChange={() => setShippingId(m.id)}
                        className="accent-[var(--st-primary)]"
                      />
                      {locale === 'ar' ? m.nameAr : m.nameEn}
                    </span>
                    <span style={{ color: 'var(--st-muted)' }}>
                      {Number(m.fee) === 0 ? (locale === 'ar' ? 'مجاني' : 'Free') : fmtMoney(m.fee, currency, locale)}
                    </span>
                  </label>
                ))}
              </div>
            </section>
          ) : null}

          <section
            className="rounded-[var(--st-radius)] border p-5"
            style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
          >
            <h2 className="mb-3 text-sm font-semibold">{t('sf.paymentMethod')}</h2>
            <div className="space-y-2">
              {hasCard && cardOption ? (
                <label
                  className="flex cursor-pointer items-center gap-2 rounded-[var(--st-radius)] border px-3 py-2.5 text-sm"
                  style={{ borderColor: payment === 'card' ? 'var(--st-primary)' : 'var(--st-border)' }}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={payment === 'card'}
                    onChange={() => setPayment('card')}
                    className="accent-[var(--st-primary)]"
                  />
                  {locale === 'ar' ? cardOption.nameAr : cardOption.nameEn}
                </label>
              ) : null}
              {codOption ? (
                <label
                  className="flex cursor-pointer items-center gap-2 rounded-[var(--st-radius)] border px-3 py-2.5 text-sm"
                  style={{ borderColor: payment === 'cod' ? 'var(--st-primary)' : 'var(--st-border)' }}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={payment === 'cod'}
                    onChange={() => setPayment('cod')}
                    className="accent-[var(--st-primary)]"
                  />
                  {locale === 'ar' ? codOption.nameAr : codOption.nameEn}
                </label>
              ) : null}
            </div>

            {payment === 'card' && hasCard ? (
              <div className="mt-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-[1fr_110px_90px]">
                  <input
                    placeholder={t('sf.cardNumber')}
                    value={card.number}
                    onChange={(e) => setCard({ ...card, number: e.target.value })}
                    required
                    minLength={12}
                    maxLength={23}
                    dir="ltr"
                    className={inputClass}
                    style={{ borderColor: 'var(--st-border)' }}
                  />
                  <input
                    placeholder={t('sf.cardExpiry')}
                    value={card.expiry}
                    onChange={(e) => {
                      let v = e.target.value.replace(/[^\d/]/g, '');
                      if (v.length === 2 && !v.includes('/')) v = `${v}/`;
                      setCard({ ...card, expiry: v.slice(0, 5) });
                    }}
                    required
                    pattern="\d{2}/\d{2}"
                    dir="ltr"
                    className={inputClass}
                    style={{ borderColor: 'var(--st-border)' }}
                  />
                  <input
                    placeholder={t('sf.cardCvc')}
                    value={card.cvc}
                    onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                    required
                    minLength={3}
                    maxLength={4}
                    dir="ltr"
                    className={inputClass}
                    style={{ borderColor: 'var(--st-border)' }}
                  />
                </div>
                <p className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--st-muted)' }}>
                  <ShieldCheck className="size-3.5" />
                  {t('sf.cardSimulation')}
                </p>
              </div>
            ) : null}
          </section>
        </div>

        <aside className="h-fit min-w-0 space-y-4 lg:sticky lg:top-6">
          <div
            className="rounded-[var(--st-radius)] border p-5"
            style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
          >
            <h2 className="mb-3 text-sm font-semibold">{t('sf.orderSummary')}</h2>
            <ul className="space-y-2 border-b pb-3" style={{ borderColor: 'var(--st-border)' }}>
              {cart.items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{label(item)}</span>
                    <span className="text-xs" style={{ color: 'var(--st-muted)' }}>
                      × {item.qty}
                    </span>
                  </span>
                  <span>{fmtMoney(item.lineTotal, currency, locale)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-3 space-y-3">
              {coupon ? (
                <div className="flex items-center justify-between rounded-md bg-black/5 px-2.5 py-2 text-xs">
                  <span className="flex items-center gap-1.5">
                    <Tag className="size-3.5" style={{ color: 'var(--st-primary)' }} />
                    <span className="font-mono">{coupon.code}</span>
                    <span style={{ color: 'var(--st-muted)' }}>· {t('sf.couponApplied')}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setCoupon(null)}
                    className="grid size-6 place-items-center rounded hover:bg-black/10"
                    aria-label={t('sf.remove')}
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex gap-2">
                    <input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder={t('sf.coupon')}
                      className="h-9 min-w-0 flex-1 rounded-[var(--st-radius)] border px-2.5 text-sm uppercase outline-none"
                      style={{ borderColor: 'var(--st-border)' }}
                    />
                    <button
                      type="button"
                      disabled={couponBusy || !couponInput.trim()}
                      onClick={() => void applyCoupon()}
                      className="h-9 rounded-[var(--st-radius)] border px-3 text-xs font-medium disabled:opacity-40"
                      style={{ borderColor: 'var(--st-border)' }}
                    >
                      {couponBusy ? <Loader2 className="size-3.5 animate-spin" /> : t('sf.applyCoupon')}
                    </button>
                  </div>
                  {couponError ? <p className="mt-1 text-xs text-red-600">{couponError}</p> : null}
                </div>
              )}

              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt style={{ color: 'var(--st-muted)' }}>{t('common.subtotal')}</dt>
                  <dd>{fmtMoney(subtotal, currency, locale)}</dd>
                </div>
                {discount > 0 ? (
                  <div className="flex justify-between" style={{ color: 'var(--st-primary)' }}>
                    <dt>{t('sf.coupon')}</dt>
                    <dd>-{fmtMoney(discount, currency, locale)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <dt style={{ color: 'var(--st-muted)' }}>{t('common.shipping')}</dt>
                  <dd>{shippingFee === 0 ? (locale === 'ar' ? 'مجاني' : 'Free') : fmtMoney(shippingFee, currency, locale)}</dd>
                </div>
                <div className="flex justify-between border-t pt-2 text-base font-semibold" style={{ borderColor: 'var(--st-border)' }}>
                  <dt>{t('common.total')}</dt>
                  <dd>{fmtMoney(total, currency, locale)}</dd>
                </div>
              </dl>

              {error ? <p className="text-xs text-red-600">{error}</p> : null}

              <button
                type="submit"
                disabled={submitting}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-[var(--st-radius)] text-sm font-medium disabled:opacity-60"
                style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
              >
                {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
                {submitting ? t('sf.placingOrder') : t('sf.placeOrder')}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}
