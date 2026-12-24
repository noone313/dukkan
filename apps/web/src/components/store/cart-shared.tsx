'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Locale } from '@dukkan/i18n';
import { useTheme } from '@dukkan/ui/themes';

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
  const { t: st } = useTheme();
  const [cart, setCart] = useState<CartView | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const res = await fetch(`/api/storefront/${slug}/cart`, { cache: 'no-store' });
    if (res.ok) setCart((await res.json()) as CartView);
    else setError(st('storefront.cart.errLoad'));
  }, [slug, st]);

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
        setError(st('storefront.cart.errUpdate'));
      } finally {
        setBusyId(null);
      }
    },
    [slug, st],
  );

  return { cart, busyId, error, load, mutate };
}

export function cartLabels(st: (key: string, vars?: Record<string, string | number>) => string) {
  return {
    title: st('storefront.cart.yourCart'),
    empty: st('storefront.cart.empty'),
    emptyHint: st('storefront.cart.startShopping'),
    browse: st('storefront.cart.browse'),
    qty: st('storefront.cart.qty'),
    remove: st('storefront.cart.remove'),
    summary: st('storefront.cart.orderSummary'),
    subtotal: st('storefront.cart.subtotal'),
    shippingNote: st('storefront.cart.shippingNote'),
    checkout: st('storefront.cart.checkout'),
    continue: st('storefront.cart.continueShopping'),
    retry: st('storefront.cart.retry'),
    items: (n: number) => st('storefront.cart.itemsCount', { count: n }),
    unit: st('storefront.cart.price'),
    line: st('storefront.cart.lineTotal'),
    product: st('storefront.cart.product'),
    back: st('storefront.cart.keepShopping'),
    loading: st('storefront.general.loading'),
  };
}
