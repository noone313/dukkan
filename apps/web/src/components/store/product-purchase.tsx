'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Check, Loader2, Minus, Plus, ShoppingBag } from 'lucide-react';
import type { Locale } from '@dukkan/i18n';
import { fmtMoney } from '@/lib/format';

interface VariantOption {
  id: string;
  nameAr: string;
  nameEn: string;
  price: string | number | null;
  stock: number;
}

export interface ProductPurchaseProps {
  slug: string;
  base: string;
  locale: Locale;
  currency: string;
  productId: string;
  price: string;
  salePrice: string | null;
  stock: number;
  variants: VariantOption[];
}

export function ProductPurchase({
  slug,
  base,
  locale,
  currency,
  productId,
  price,
  salePrice,
  stock,
  variants,
}: ProductPurchaseProps) {
  const [variantId, setVariantId] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [state, setState] = useState<'idle' | 'adding' | 'added' | 'error'>('idle');
  const [error, setError] = useState('');

  const variant = useMemo(() => variants.find((v) => v.id === variantId) ?? null, [variantId, variants]);

  const unitPrice = useMemo(() => {
    if (variant?.price !== null && variant?.price !== undefined) return Number(variant.price);
    const basePrice = Number(price);
    const sale = salePrice !== null ? Number(salePrice) : NaN;
    return Number.isFinite(sale) && sale < basePrice ? sale : basePrice;
  }, [variant, price, salePrice]);

  const availableStock = variant ? variant.stock : stock;
  const soldOut = availableStock <= 0;
  const maxQty = Math.max(1, Math.min(99, availableStock));

  const labels = {
    variant: locale === 'ar' ? 'الخيارات' : 'Options',
    qty: locale === 'ar' ? 'الكمية' : 'Quantity',
    add: locale === 'ar' ? 'أضف إلى السلة' : 'Add to cart',
    adding: locale === 'ar' ? 'جارٍ الإضافة…' : 'Adding…',
    added: locale === 'ar' ? 'أُضيف إلى السلة' : 'Added to cart',
    viewCart: locale === 'ar' ? 'عرض السلة' : 'View cart',
    soldOut: locale === 'ar' ? 'غير متوفر' : 'Sold out',
    stockLeft: (n: number) => (locale === 'ar' ? `متبقي ${n} فقط` : `Only ${n} left`),
    error: locale === 'ar' ? 'تعذّرت الإضافة، حاول مجدداً' : 'Could not add to cart, please try again',
  };

  async function addToCart() {
    setState('adding');
    setError('');
    try {
      const res = await fetch(`/api/storefront/${slug}/cart/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, variantId, qty }),
      });
      if (!res.ok) throw new Error('add-failed');
      window.dispatchEvent(new Event('dukkan:cart'));
      setState('added');
      window.setTimeout(() => setState((s) => (s === 'added' ? 'idle' : s)), 2500);
    } catch {
      setState('error');
      setError(labels.error);
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-2xl font-semibold" style={{ color: 'var(--st-primary)' }}>
        {fmtMoney(unitPrice, currency, locale)}
      </p>

      {variants.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-medium" style={{ color: 'var(--st-muted)' }}>
            {labels.variant}
          </p>
          <div className="flex flex-wrap gap-2">
            {variants.map((option) => {
              const selected = option.id === variantId;
              const disabled = option.stock <= 0;
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setVariantId(option.id);
                    setQty(1);
                    setState('idle');
                  }}
                  className="rounded-[var(--st-radius)] border px-3 py-2 text-sm disabled:line-through disabled:opacity-40"
                  style={{
                    borderColor: selected ? 'var(--st-primary)' : 'var(--st-border)',
                    color: selected ? 'var(--st-primary)' : 'var(--st-fg)',
                    backgroundColor: selected ? 'color-mix(in srgb, var(--st-primary) 8%, transparent)' : 'transparent',
                  }}
                >
                  {locale === 'ar' ? option.nameAr : option.nameEn}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div>
        <p className="mb-2 text-xs font-medium" style={{ color: 'var(--st-muted)' }}>
          {labels.qty}
        </p>
        <div
          className="inline-flex items-center rounded-[var(--st-radius)] border"
          style={{ borderColor: 'var(--st-border)' }}
        >
          <button
            type="button"
            className="grid size-10 place-items-center disabled:opacity-40"
            disabled={qty <= 1 || soldOut}
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="-"
          >
            <Minus className="size-4" />
          </button>
          <span className="w-10 text-center text-sm">{qty}</span>
          <button
            type="button"
            className="grid size-10 place-items-center disabled:opacity-40"
            disabled={qty >= maxQty || soldOut}
            onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
            aria-label="+"
          >
            <Plus className="size-4" />
          </button>
        </div>
        {availableStock > 0 && availableStock <= 5 ? (
          <p className="mt-2 text-xs" style={{ color: 'var(--st-muted)' }}>
            {labels.stockLeft(availableStock)}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={addToCart}
          disabled={soldOut || state === 'adding'}
          className="inline-flex h-11 items-center gap-2 rounded-[var(--st-radius)] px-6 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
          style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
        >
          {state === 'adding' ? (
            <Loader2 className="size-4 animate-spin" />
          ) : state === 'added' ? (
            <Check className="size-4" />
          ) : (
            <ShoppingBag className="size-4" />
          )}
          {soldOut ? labels.soldOut : state === 'adding' ? labels.adding : state === 'added' ? labels.added : labels.add}
        </button>
        {state === 'added' ? (
          <Link href={`${base}/cart`} className="text-sm font-medium underline underline-offset-4" style={{ color: 'var(--st-primary)' }}>
            {labels.viewCart}
          </Link>
        ) : null}
      </div>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
