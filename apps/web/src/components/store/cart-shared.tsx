'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Locale } from '@dukkan/i18n';

export interface CartItem {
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

export interface CartView {
  items: CartItem[];
  count: number;
  subtotal: number;
}

export function useCart(slug: string, locale: Locale) {
  const [cart, setCart] = useState<CartView | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const res = await fetch(`/api/storefront/${slug}/cart`, { cache: 'no-store' });
    if (res.ok) setCart((await res.json()) as CartView);
    else setError(locale === 'ar' ? 'تعذّر تحميل السلة' : 'Could not load your cart');
  }, [slug, locale]);

  useEffect(() => {
    void load();
  }, [load]);

  const mutate = useCallback(
    async (id: string, action: 'qty' | 'remove', qty?: number) => {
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
    },
    [slug, locale],
  );

  return { cart, busyId, error, load, mutate };
}

export function cartLabels(locale: Locale) {
  return {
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
    unit: locale === 'ar' ? 'السعر' : 'Price',
    line: locale === 'ar' ? 'الإجمالي' : 'Line total',
    product: locale === 'ar' ? 'المنتج' : 'Product',
    back: locale === 'ar' ? 'متابعة التسوق' : 'Keep shopping',
    loading: locale === 'ar' ? 'جارٍ التحميل…' : 'Loading…',
  };
}
