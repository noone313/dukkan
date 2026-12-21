'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { normalizeAbandonedPhone } from '@dukkan/shared';
import { useRouter } from 'next/navigation';
import { ChevronDown, Loader2, ShieldCheck, Tag, X } from 'lucide-react';
import type { Locale } from '@dukkan/i18n';
import { createTranslator } from '@/lib/i18n';
import { fmtMoney } from '@/lib/format';
import { cx } from '@dukkan/ui/themes';

interface CartItem {
  id: string;
  productId: string;
  variantId: string | null;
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

export type CheckoutVariant = 'default' | 'single' | 'stepper' | 'accordion';

export interface CheckoutClientProps {
  slug: string;
  base: string;
  locale: Locale;
  currency: string;
  shippingMethods: { id: string; nameAr: string; nameEn: string; fee: string }[];
  paymentMethods: { type: 'card' | 'cod'; nameAr: string; nameEn: string }[];
  customer: { name: string; email: string; phone: string | null } | null;
  variant?: CheckoutVariant;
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
  variant = 'default',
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

  const [step, setStep] = useState(0);
  const [accordion, setAccordion] = useState<'contact' | 'delivery' | 'payment'>('contact');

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

  const captureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fire-and-forget: a capture failure must never block or alter checkout.
  const captureAbandoned = useCallback(
    (phoneValue: string, nameValue: string) => {
      if (!cart || cart.items.length === 0) return;
      if (!normalizeAbandonedPhone(phoneValue)) return;
      fetch(`/api/storefront/${slug}/cart/capture`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeSlug: slug,
          phone: phoneValue,
          name: nameValue.trim() || undefined,
          items: cart.items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            qty: item.qty,
          })),
        }),
      }).catch(() => undefined);
    },
    [cart, slug],
  );

  const scheduleCapture = useCallback(
    (phoneValue: string) => {
      if (captureTimer.current) clearTimeout(captureTimer.current);
      captureTimer.current = setTimeout(() => captureAbandoned(phoneValue, name), 900);
    },
    [captureAbandoned, name],
  );

  useEffect(
    () => () => {
      if (captureTimer.current) clearTimeout(captureTimer.current);
    },
    [],
  );

  const method = shippingMethods.find((m) => m.id === shippingId) ?? null;
  const shippingFee = method ? Number(method.fee) : 0;
  const subtotal = cart?.subtotal ?? 0;
  const discount = coupon ? Math.min(coupon.discount, subtotal) : 0;
  const total = Math.max(0, subtotal - discount + shippingFee);
  const hasCard = paymentMethods.some((p) => p.type === 'card');
  const cardOption = paymentMethods.find((p) => p.type === 'card');
  const codOption = paymentMethods.find((p) => p.type === 'cod');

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
        setCouponError(body.message === 'COUPON_MIN' ? t('errors.couponMin') : t('errors.couponInvalid'));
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

  function validateIdentity() {
    if (name.trim().length < 2) return t('sf.fullName');
    if (phone.trim().length < 6) return t('sf.phone');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return t('sf.email');
    return '';
  }

  function validateAddress() {
    if (!city.trim()) return t('sf.city');
    if (street.trim().length < 3) return t('sf.street');
    if (!shippingId) return t('sf.shippingMethod');
    return '';
  }

  function validatePayment() {
    if (payment !== 'card' || !hasCard) return '';
    if (card.number.replace(/\D/g, '').length < 12) return t('sf.cardNumber');
    if (!/^\d{2}\/\d{2}$/.test(card.expiry)) return t('sf.cardExpiry');
    if (card.cvc.length < 3) return t('sf.cardCvc');
    return '';
  }

  function validateAll() {
    return validateIdentity() || validateAddress() || validatePayment();
  }

  async function placeOrder(event?: React.FormEvent) {
    event?.preventDefault();
    if (variant === 'stepper' && step < 3) return;
    setError('');
    const issue = validateAll();
    if (issue) {
      setError(issue);
      return;
    }
    if (!shippingId) {
      setError(t('sf.shippingMethod'));
      return;
    }
    void captureAbandoned(phone, name);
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
    const variantName = locale === 'ar' ? item.variantNameAr : item.variantNameEn;
    return `${locale === 'ar' ? item.nameAr : item.nameEn}${variantName ? ` · ${variantName}` : ''}`;
  };

  /* ------------------------------------------------------------ reusable blocks */

  const contactFields = (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="space-y-1.5">
        <span className="text-xs" style={{ color: 'var(--st-muted)' }}>{t('sf.fullName')}</span>
        <input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} style={{ borderColor: 'var(--st-border)' }} />
      </label>
      <label className="space-y-1.5">
        <span className="text-xs" style={{ color: 'var(--st-muted)' }}>{t('sf.phone')}</span>
        <input required minLength={6} value={phone} onChange={(e) => { setPhone(e.target.value); scheduleCapture(e.target.value); }} onBlur={() => { if (captureTimer.current) clearTimeout(captureTimer.current); captureAbandoned(phone, name); }} className={inputClass} dir="ltr" style={{ borderColor: 'var(--st-border)' }} />
      </label>
      <label className="space-y-1.5 sm:col-span-2">
        <span className="text-xs" style={{ color: 'var(--st-muted)' }}>{t('sf.email')}</span>
        <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} dir="ltr" style={{ borderColor: 'var(--st-border)' }} />
      </label>
    </div>
  );

  const addressFields = (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="space-y-1.5">
        <span className="text-xs" style={{ color: 'var(--st-muted)' }}>{t('sf.city')}</span>
        <input required value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} style={{ borderColor: 'var(--st-border)' }} />
      </label>
      <label className="space-y-1.5">
        <span className="text-xs" style={{ color: 'var(--st-muted)' }}>{t('sf.street')}</span>
        <input required minLength={3} value={street} onChange={(e) => setStreet(e.target.value)} className={inputClass} style={{ borderColor: 'var(--st-border)' }} />
      </label>
      <label className="space-y-1.5 sm:col-span-2">
        <span className="text-xs" style={{ color: 'var(--st-muted)' }}>{t('sf.notes')}</span>
        <textarea rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-[var(--st-radius)] border px-3 py-2 text-sm outline-none" style={{ borderColor: 'var(--st-border)' }} />
      </label>
    </div>
  );

  const shippingOptions = shippingMethods.length > 0 ? (
    <div className="space-y-2">
      {shippingMethods.map((m) => (
        <label key={m.id} className="flex cursor-pointer items-center justify-between gap-3 rounded-[var(--st-radius)] border px-3 py-2.5 text-sm" style={{ borderColor: shippingId === m.id ? 'var(--st-primary)' : 'var(--st-border)' }}>
          <span className="flex items-center gap-2">
            <input type="radio" name="shipping" checked={shippingId === m.id} onChange={() => setShippingId(m.id)} className="accent-[var(--st-primary)]" />
            {locale === 'ar' ? m.nameAr : m.nameEn}
          </span>
          <span style={{ color: 'var(--st-muted)' }}>{Number(m.fee) === 0 ? (locale === 'ar' ? 'مجاني' : 'Free') : fmtMoney(m.fee, currency, locale)}</span>
        </label>
      ))}
    </div>
  ) : null;

  const paymentOptions = (
    <>
      <div className="space-y-2">
        {hasCard && cardOption ? (
          <label className="flex cursor-pointer items-center gap-2 rounded-[var(--st-radius)] border px-3 py-2.5 text-sm" style={{ borderColor: payment === 'card' ? 'var(--st-primary)' : 'var(--st-border)' }}>
            <input type="radio" name="payment" checked={payment === 'card'} onChange={() => setPayment('card')} className="accent-[var(--st-primary)]" />
            {locale === 'ar' ? cardOption.nameAr : cardOption.nameEn}
          </label>
        ) : null}
        {codOption ? (
          <label className="flex cursor-pointer items-center gap-2 rounded-[var(--st-radius)] border px-3 py-2.5 text-sm" style={{ borderColor: payment === 'cod' ? 'var(--st-primary)' : 'var(--st-border)' }}>
            <input type="radio" name="payment" checked={payment === 'cod'} onChange={() => setPayment('cod')} className="accent-[var(--st-primary)]" />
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
              dir="ltr"
              className={inputClass}
              style={{ borderColor: 'var(--st-border)' }}
            />
            <input
              placeholder={t('sf.cardCvc')}
              value={card.cvc}
              onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })}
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
    </>
  );

  const couponBlock = coupon ? (
    <div className="flex items-center justify-between rounded-md bg-black/5 px-2.5 py-2 text-xs">
      <span className="flex items-center gap-1.5">
        <Tag className="size-3.5" style={{ color: 'var(--st-primary)' }} />
        <span className="font-mono">{coupon.code}</span>
        <span style={{ color: 'var(--st-muted)' }}>· {t('sf.couponApplied')}</span>
      </span>
      <button type="button" onClick={() => setCoupon(null)} className="grid size-6 place-items-center rounded hover:bg-black/10" aria-label={t('sf.remove')}>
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
        <button type="button" disabled={couponBusy || !couponInput.trim()} onClick={() => void applyCoupon()} className="h-9 rounded-[var(--st-radius)] border px-3 text-xs font-medium disabled:opacity-40" style={{ borderColor: 'var(--st-border)' }}>
          {couponBusy ? <Loader2 className="size-3.5 animate-spin" /> : t('sf.applyCoupon')}
        </button>
      </div>
      {couponError ? <p className="mt-1 text-xs text-red-600">{couponError}</p> : null}
    </div>
  );

  const totalsBlock = (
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
  );

  const itemsList = (
    <ul className="space-y-2 text-sm">
      {cart.items.map((item) => (
        <li key={item.id} className="flex items-start justify-between gap-3">
          <span className="min-w-0 flex-1">
            <span className="block truncate">{label(item)}</span>
            <span className="text-xs" style={{ color: 'var(--st-muted)' }}>× {item.qty}</span>
          </span>
          <span className="tabular-nums">{fmtMoney(item.lineTotal, currency, locale)}</span>
        </li>
      ))}
    </ul>
  );

  const summaryCard = (extra?: React.ReactNode) => (
    <div className="rounded-[var(--st-radius)] border p-5" style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}>
      <h2 className="mb-3 text-sm font-semibold">{t('sf.orderSummary')}</h2>
      <div className="border-b pb-3" style={{ borderColor: 'var(--st-border)' }}>{itemsList}</div>
      <div className="mt-3 space-y-3">
        {couponBlock}
        {totalsBlock}
        {extra}
        {error ? <p className="text-xs text-red-600">{error}</p> : null}
      </div>
    </div>
  );

  const submitButton = (
    <button type="submit" disabled={submitting} className="flex h-11 w-full items-center justify-center gap-2 rounded-[var(--st-radius)] text-sm font-medium disabled:opacity-60" style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}>
      {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
      {submitting ? t('sf.placingOrder') : t('sf.placeOrder')}
    </button>
  );

  /* ------------------------------------------------------------------ default */

  if (variant === 'default') {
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
            <section className="rounded-[var(--st-radius)] border p-5" style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}>
              <h2 className="mb-4 text-sm font-semibold">{t('sf.contact')}</h2>
              {contactFields}
            </section>
            <section className="rounded-[var(--st-radius)] border p-5" style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}>
              <h2 className="mb-4 text-sm font-semibold">{locale === 'ar' ? 'عنوان التوصيل' : 'Shipping address'}</h2>
              {addressFields}
            </section>
            {shippingOptions ? (
              <section className="rounded-[var(--st-radius)] border p-5" style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}>
                <h2 className="mb-3 text-sm font-semibold">{t('sf.shippingMethod')}</h2>
                {shippingOptions}
              </section>
            ) : null}
            <section className="rounded-[var(--st-radius)] border p-5" style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}>
              <h2 className="mb-3 text-sm font-semibold">{t('sf.paymentMethod')}</h2>
              {paymentOptions}
            </section>
          </div>
          <aside className="h-fit min-w-0 space-y-4 lg:sticky lg:top-6">{summaryCard(submitButton)}</aside>
        </div>
      </form>
    );
  }

  /* ------------------------------------------------------------------- single */

  if (variant === 'single') {
    const numbered = [
      { n: '01', title: t('sf.contact'), body: contactFields },
      { n: '02', title: locale === 'ar' ? 'التوصيل' : 'Delivery', body: (<div className="space-y-5">{addressFields}{shippingOptions}</div>) },
      { n: '03', title: t('sf.paymentMethod'), body: paymentOptions },
    ];
    return (
      <form onSubmit={placeOrder} className="px-4 py-14 md:px-8">
        <div className="mx-auto max-w-3xl">
          <p className="text-[10px] tracking-[0.32em] uppercase text-[var(--st-muted)]">{base.replace(/^\/[a-z]{2}\/s\//, '')}</p>
          <h1 className="mt-3 font-[family-name:var(--st-font-display)] text-4xl md:text-5xl">{t('sf.checkout')}</h1>
          <p className="mt-3 max-w-md text-sm leading-7 text-[var(--st-muted)]">
            {locale === 'ar' ? 'ثلاث خطوات هادئة، ثم نجهّز طلبك بعناية.' : 'Three quiet steps, then we prepare your order with care.'}
          </p>
          <div className="mt-10 space-y-10">
            {numbered.map((section, i) => (
              <section key={section.n} className={cx('grid gap-4', i > 0 && 'border-t border-[var(--st-border)] pt-10')}>
                <div className="flex items-baseline gap-4">
                  <span className="font-[family-name:var(--st-font-display)] text-2xl text-[var(--st-accent)]">{section.n}</span>
                  <h2 className="text-[11px] tracking-[0.24em] uppercase">{section.title}</h2>
                </div>
                <div className="ps-0 md:ps-12">{section.body}</div>
              </section>
            ))}
            <section className="border-t border-[var(--st-border)] pt-10">
              <div className="mx-auto max-w-md">{summaryCard(submitButton)}</div>
            </section>
          </div>
        </div>
        {error ? <p className="mt-4 text-center text-xs text-red-600">{error}</p> : null}
      </form>
    );
  }

  /* ------------------------------------------------------------------ stepper */

  if (variant === 'stepper') {
    const steps = [
      { key: 'contact', label: locale === 'ar' ? 'التواصل' : 'Contact', body: contactFields, check: validateIdentity },
      { key: 'shipping', label: locale === 'ar' ? 'الشحن' : 'Shipping', body: (<div className="space-y-5">{addressFields}{shippingOptions}</div>), check: validateAddress },
      { key: 'payment', label: t('sf.paymentMethod'), body: paymentOptions, check: validatePayment },
      { key: 'review', label: locale === 'ar' ? 'المراجعة' : 'Review', body: null, check: () => '' },
    ];
    const active = steps[step]!;
    const goNext = () => {
      const issue = active.check();
      if (issue) {
        setError(issue);
        return;
      }
      setError('');
      setStep((s) => Math.min(steps.length - 1, s + 1));
      window.scrollTo({ top: 0 });
    };
    const goBack = () => {
      setError('');
      setStep((s) => Math.max(0, s - 1));
      window.scrollTo({ top: 0 });
    };
    return (
      <form onSubmit={placeOrder} className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">{t('sf.checkout')}</h1>
        <ol className="mt-5 mb-6 flex flex-wrap items-center gap-2 text-[11px] text-[var(--st-muted)]">
          {steps.map((s, i) => (
            <li key={s.key} className="flex items-center gap-2">
              <span className={cx('grid size-6 place-items-center rounded-full border text-[10px]', i < step && 'border-[var(--st-primary)] bg-[var(--st-primary)] text-[var(--st-primary-fg)]', i === step && 'border-[var(--st-primary)] font-semibold text-[var(--st-primary)]')}>
                {i < step ? '✓' : i + 1}
              </span>
              <span className={cx(i === step && 'font-medium text-[var(--st-fg)]')}>{s.label}</span>
              {i < steps.length - 1 ? <span className="mx-1 h-px w-6 bg-[var(--st-border)]" aria-hidden /> : null}
            </li>
          ))}
        </ol>
        <div className="mb-6 h-1 overflow-hidden rounded-full bg-[var(--st-band)]">
          <div className="h-full origin-left bg-[var(--st-primary)] transition-transform duration-300 rtl:origin-right" style={{ transform: `scaleX(${(step + 1) / steps.length})` }} />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_350px]">
          <section className="min-w-0 rounded-[var(--st-radius)] border p-5" style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}>
            <h2 className="mb-4 text-sm font-semibold">{active.label}</h2>
            {step === 3 ? (
              <div className="space-y-5 text-sm">
                <div>
                  <p className="mb-1 text-xs text-[var(--st-muted)]">{t('sf.contact')}</p>
                  <p>{name} · <span dir="ltr">{phone}</span></p>
                  <p dir="ltr" className="text-start">{email}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs text-[var(--st-muted)]">{locale === 'ar' ? 'التوصيل' : 'Delivery'}</p>
                  <p>{city} — {street}</p>
                  <p>{method ? (locale === 'ar' ? method.nameAr : method.nameEn) : '—'} · {shippingFee === 0 ? (locale === 'ar' ? 'مجاني' : 'Free') : fmtMoney(shippingFee, currency, locale)}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs text-[var(--st-muted)]">{t('sf.paymentMethod')}</p>
                  <p>{payment === 'card' ? cardOption?.nameAr ?? cardOption?.nameEn ?? '—' : codOption?.nameAr ?? codOption?.nameEn ?? '—'}</p>
                </div>
                <div className="border-t pt-4" style={{ borderColor: 'var(--st-border)' }}>
                  {itemsList}
                </div>
              </div>
            ) : (
              active.body
            )}
            {error ? <p className="mt-4 text-xs text-red-600">{error}</p> : null}
            <div className="mt-6 flex items-center justify-between gap-3 border-t pt-4" style={{ borderColor: 'var(--st-border)' }}>
              <button type="button" onClick={goBack} disabled={step === 0} className="h-10 rounded-[var(--st-radius)] border px-4 text-sm disabled:opacity-40" style={{ borderColor: 'var(--st-border)' }}>
                {locale === 'ar' ? 'السابق' : 'Back'}
              </button>
              {step < 3 ? (
                <button type="button" onClick={goNext} className="h-10 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-6 text-sm font-medium text-[var(--st-primary-fg)]">
                  {locale === 'ar' ? 'متابعة' : 'Continue'}
                </button>
              ) : (
                <button type="submit" disabled={submitting} className="inline-flex h-10 items-center gap-2 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-6 text-sm font-medium text-[var(--st-primary-fg)] disabled:opacity-60">
                  {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
                  {submitting ? t('sf.placingOrder') : t('sf.placeOrder')}
                </button>
              )}
            </div>
          </section>
          <aside className="h-fit min-w-0 lg:sticky lg:top-[152px]">{summaryCard()}</aside>
        </div>
      </form>
    );
  }

  /* ---------------------------------------------------------------- accordion */

  const accordionSections = [
    { key: 'contact' as const, label: t('sf.contact'), body: contactFields },
    { key: 'delivery' as const, label: locale === 'ar' ? 'التوصيل' : 'Delivery', body: (<div className="space-y-5">{addressFields}{shippingOptions}</div>) },
    { key: 'payment' as const, label: t('sf.paymentMethod'), body: paymentOptions },
  ];
  return (
    <form onSubmit={placeOrder} className="mx-auto max-w-2xl px-4 pb-28 pt-12">
      <h1 className="text-center font-[family-name:var(--st-font-display)] text-4xl">{t('sf.checkout')}</h1>
      <p className="mt-3 text-center text-[13px] text-[var(--st-muted)]">
        {locale === 'ar' ? 'صفحة واحدة، أقسام تُفتح كما تحتاج.' : 'One page, sections that open as you need them.'}
      </p>
      <div className="mt-8 divide-y divide-[var(--st-border)] border-y border-[var(--st-border)]">
        {accordionSections.map((section, i) => {
          const open = accordion === section.key;
          return (
            <div key={section.key}>
              <button
                type="button"
                onClick={() => setAccordion(section.key)}
                className="flex w-full items-center justify-between gap-4 py-5 text-start"
                aria-expanded={open}
              >
                <span className="flex items-baseline gap-4">
                  <span className="font-[family-name:var(--st-font-display)] text-xl text-[var(--st-muted)]">{String(i + 1).padStart(2, '0')}</span>
                  <span className="text-[13px] font-medium">{section.label}</span>
                </span>
                <ChevronDown className={cx('size-4 transition-transform', open && 'rotate-180')} />
              </button>
              {open ? <div className="pb-6 ps-0 md:ps-10">{section.body}</div> : null}
            </div>
          );
        })}
      </div>
      <div className="mt-8">{summaryCard(submitButton)}</div>
      <Link href={`${base}/cart`} className="mt-3 block text-center text-[10.5px] tracking-[0.24em] uppercase text-[var(--st-muted)] hover:text-[var(--st-fg)]">
        {locale === 'ar' ? 'العودة إلى السلة' : 'Back to cart'}
      </Link>
    </form>
  );
}
