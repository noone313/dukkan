'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Loader2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type { Locale } from '@dukkan/i18n';
import { fmtMoney } from '@/lib/format';

interface CartItem {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  variantNameAr: string | null;
  variantNameEn: string | null;
  images: string[];
  unitPrice: number;
  qty: number;
  stock: number;
  lineTotal: number;
}

interface CartView {
  items: CartItem[];
  count: number;
  subtotal: number;
}

export function CartClient({
  slug,
  base,
  locale,
  currency,
}: {
  slug: string;
  base: string;
  locale: Locale;
  currency: string;
}) {
  const [cart, setCart] = useState<CartView | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await fetch(`/api/storefront/${slug}/cart`, { cache: 'no-store' });
    if (res.ok) setCart((await res.json()) as CartView);
    else setError(locale === 'ar' ? 'تعذّر تحميل السلة' : 'Could not load your cart');
  }, [slug, locale]);

  useEffect(() => {
    void load();
  }, [load]);

  const labels = {
    title: locale === 'ar' ? 'سلة التسوق' : 'Your cart',
    empty: locale === 'ar' ? 'سلتك فارغة' : 'Your cart is empty',
    emptyHint: locale === 'ar' ? 'أضف بعض المنتجات لتبدأ التسوق.' : 'Add some products to start shopping.',
    browse: locale === 'ar' ? 'تصفّح المنتجات' : 'Browse products',
    qty: locale === 'ar' ? 'الكمية' : 'Qty',
    remove: locale === 'ar' ? 'إزالة' : 'Remove',
    summary: locale === 'ar' ? 'ملخص الطلب' : 'Order summary',
    subtotal: locale === 'ar' ? 'المجموع الفرعي' : 'Subtotal',
    shippingNote: locale === 'ar' ? 'تُحسب أجرة التوصيل عند إتمام الطلب' : 'Shipping is calculated at checkout',
    checkout: locale === 'ar' ? 'إتمام الشراء' : 'Checkout',
    continue: locale === 'ar' ? 'متابعة التسوق' : 'Continue shopping',
    retry: locale === 'ar' ? 'إعادة المحاولة' : 'Try again',
    items: (n: number) => (locale === 'ar' ? `${n} قطعة` : `${n} item${n === 1 ? '' : 's'}`),
  };

  async function mutate(id: string, action: 'qty' | 'remove', qty?: number) {
    setBusyId(id);
    setError('');
    try {
      const res = await fetch(`/api/storefront/${slug}/cart/items/${id}`, {
        method: action === 'qty' ? 'PATCH' : 'DELETE',
        headers: action === 'qty' ? { 'Content-Type': 'application/json' } : undefined,
        body: action === 'qty' ? JSON.stringify({ qty }) : undefined,
      });
      if (!res.ok) throw new Error('failed');
      setCart((await res.json()) as CartView);
      window.dispatchEvent(new Event('dukkan:cart'));
    } catch {
      setError(locale === 'ar' ? 'تعذّر تحديث السلة' : 'Could not update your cart');
    } finally {
      setBusyId(null);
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
        <div
          className="mb-4 grid size-16 place-items-center rounded-full"
          style={{ backgroundColor: 'var(--st-card)', color: 'var(--st-muted)' }}
        >
          <ShoppingBag className="size-7" />
        </div>
        <h1 className="text-lg font-semibold">{labels.empty}</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--st-muted)' }}>
          {labels.emptyHint}
        </p>
        <Link
          href={`${base}/products`}
          className="mt-6 inline-flex h-10 items-center rounded-[var(--st-radius)] px-6 text-sm font-medium"
          style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
        >
          {labels.browse}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">{labels.title}</h1>
      <p className="mt-1 text-sm" style={{ color: 'var(--st-muted)' }}>
        {labels.items(cart.count)}
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_320px]">
        <ul className="space-y-3">
          {cart.items.map((item) => {
            const name = locale === 'ar' ? item.nameAr : item.nameEn;
            const variantName = locale === 'ar' ? item.variantNameAr : item.variantNameEn;
            const busy = busyId === item.id;
            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-4 rounded-[var(--st-radius)] border p-3"
                style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
              >
                <Link href={`${base}/p/${item.slug}`} className="size-20 shrink-0 overflow-hidden rounded-md bg-black/5">
                  {item.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.images[0]} alt={name} className="size-full object-cover" />
                  ) : null}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`${base}/p/${item.slug}`} className="block truncate text-sm font-medium hover:underline">
                    {name}
                  </Link>
                  {variantName ? (
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--st-muted)' }}>
                      {variantName}
                    </p>
                  ) : null}
                  <p className="mt-1 text-sm" style={{ color: 'var(--st-primary)' }}>
                    {fmtMoney(item.unitPrice, currency, locale)}
                  </p>
                </div>
                <div className="flex w-full items-center justify-between gap-3 sm:ms-auto sm:w-auto sm:justify-end">
                  <div
                    className="inline-flex items-center rounded-[var(--st-radius)] border"
                    style={{ borderColor: 'var(--st-border)' }}
                  >
                    <button
                      type="button"
                      disabled={busy || item.qty <= 1}
                      onClick={() => void mutate(item.id, 'qty', item.qty - 1)}
                      className="grid size-8 place-items-center disabled:opacity-40"
                      aria-label="-"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm">{item.qty}</span>
                    <button
                      type="button"
                      disabled={busy || item.qty >= Math.min(99, item.stock)}
                      onClick={() => void mutate(item.id, 'qty', item.qty + 1)}
                      className="grid size-8 place-items-center disabled:opacity-40"
                      aria-label="+"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                  <p className="text-sm font-medium">{fmtMoney(item.lineTotal, currency, locale)}</p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void mutate(item.id, 'remove')}
                    className="grid size-8 place-items-center rounded-md text-red-600 hover:bg-red-50 disabled:opacity-40"
                    aria-label={labels.remove}
                  >
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <aside
          className="h-fit space-y-3 rounded-[var(--st-radius)] border p-5"
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        >
          <h2 className="text-sm font-semibold">{labels.summary}</h2>
          <div className="flex items-center justify-between text-sm">
            <span style={{ color: 'var(--st-muted)' }}>{labels.subtotal}</span>
            <span className="font-medium">{fmtMoney(cart.subtotal, currency, locale)}</span>
          </div>
          <p className="text-xs" style={{ color: 'var(--st-muted)' }}>
            {labels.shippingNote}
          </p>
          <Link
            href={`${base}/checkout`}
            className="flex h-11 items-center justify-center rounded-[var(--st-radius)] text-sm font-medium"
            style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
          >
            {labels.checkout}
          </Link>
          <Link
            href={`${base}/products`}
            className="flex h-10 items-center justify-center rounded-[var(--st-radius)] border text-sm"
            style={{ borderColor: 'var(--st-border)' }}
          >
            {labels.continue}
          </Link>
        </aside>
      </div>
      {error ? (
        <div className="mt-4 flex items-center gap-3 text-sm text-red-600">
          <span>{error}</span>
          <button type="button" className="underline" onClick={() => void load()}>
            {labels.retry}
          </button>
        </div>
      ) : null}
    </div>
  );
}
