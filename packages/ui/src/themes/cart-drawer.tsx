'use client';

// FIX: raw <button>/<input> replaced with ThemeButton/ThemeInput bare mode (same className, same DOM)
import { ThemeButton } from '../primitives';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { money, pName, ThemedImage } from './shared';
import type { Locale, StoreView } from './types';

interface CartLine {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  variantNameAr: string | null;
  variantNameEn: string | null;
  images: string[];
  unitPrice: string;
  qty: number;
  stock: number;
  lineTotal: string;
}

interface CartData {
  items: CartLine[];
  count: number;
  subtotal: string;
  currency?: string;
}

export function CartDrawer({ store, locale, base }: { store: StoreView; locale: Locale; base: string }) {
  const [open, setOpen] = useState(false);
  const [cart, setCart] = useState<CartData | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await fetch(`/api/storefront/${store.slug}/cart`);
      if (!res.ok) return;
      setCart((await res.json()) as CartData);
    } catch {
      /* keep current */
    }
  };

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onCart = () => void load();
    window.addEventListener('dukkan:open-cart', onOpen);
    window.addEventListener('dukkan:cart', onCart);
    void load();
    return () => {
      window.removeEventListener('dukkan:open-cart', onOpen);
      window.removeEventListener('dukkan:cart', onCart);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.slug]);

  useEffect(() => {
    if (!open) return;
    void load();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const qty = async (line: CartLine, next: number) => {
    setBusy(line.id);
    try {
      const res = await fetch(`/api/storefront/${store.slug}/cart/items/${line.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ qty: next }),
      });
      if (res.ok) {
        await load();
        window.dispatchEvent(new CustomEvent('dukkan:cart'));
      }
    } finally {
      setBusy(null);
    }
  };

  const remove = async (line: CartLine) => {
    setBusy(line.id);
    try {
      const res = await fetch(`/api/storefront/${store.slug}/cart/items/${line.id}`, { method: 'DELETE' });
      if (res.ok) {
        await load();
        window.dispatchEvent(new CustomEvent('dukkan:cart'));
      }
    } finally {
      setBusy(null);
    }
  };

  const currency = cart?.currency ?? store.currency;
  const t = {
    title: locale === 'ar' ? 'سلة التسوق' : 'Your cart',
    empty: locale === 'ar' ? 'سلتك فارغة حالياً.' : 'Your cart is empty.',
    browse: locale === 'ar' ? 'تصفّح المنتجات' : 'Browse products',
    subtotal: locale === 'ar' ? 'المجموع الفرعي' : 'Subtotal',
    shippingNote: locale === 'ar' ? 'الشحن والضرائب تُحسب عند الدفع.' : 'Shipping and taxes calculated at checkout.',
    checkout: locale === 'ar' ? 'إتمام الشراء' : 'Checkout',
    viewCart: locale === 'ar' ? 'عرض السلة' : 'View full cart',
  };

  return (
    <div aria-hidden={!open} inert={!open} className={open ? '' : 'pointer-events-none'}>
      <div
        className={`fixed inset-0 z-[80] bg-black/45 transition-opacity duration-500 ${open ? 'opacity-100' : 'opacity-0'}`}
        onClick={() => setOpen(false)}
      />
      <aside
        data-open={open}
        className="st-drawer fixed inset-y-0 end-0 z-[81] flex w-full max-w-md flex-col border-s border-[var(--st-border)] bg-[var(--st-bg)] text-[var(--st-fg)] shadow-[var(--st-shadow)]"
        role="dialog"
        aria-modal="true"
        aria-label={t.title}
      >
        <header className="flex items-center justify-between border-b border-[var(--st-border)] px-5 py-4">
          <h2 className="font-[family-name:var(--st-font-display)] text-lg">
            {t.title}
            {cart && cart.count > 0 ? (
              <span className="ms-2 text-xs text-[var(--st-muted)]">({cart.count})</span>
            ) : null}
          </h2>
          <ThemeButton bare
            type="button"
            onClick={() => setOpen(false)}
            className="grid size-9 place-items-center rounded-full border border-[var(--st-border)] transition-colors hover:bg-[color-mix(in_srgb,var(--st-fg)_6%,transparent)]"
            aria-label="Close"
          >
            <X className="size-4" />
          </ThemeButton>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!cart || cart.items.length === 0 ? (
            <div className="grid h-full place-items-center text-center">
              <div>
                <p className="text-sm text-[var(--st-muted)]">{t.empty}</p>
                <Link
                  href={`${base}/products`}
                  onClick={() => setOpen(false)}
                  className="mt-4 inline-flex h-10 items-center rounded-full bg-[var(--st-primary)] px-5 text-sm text-[var(--st-primary-fg)]"
                >
                  {t.browse}
                </Link>
              </div>
            </div>
          ) : (
            <ul className="space-y-4">
              {cart.items.map((line) => (
                <li key={line.id} className="flex gap-3">
                  <Link href={`${base}/p/${line.slug}`} onClick={() => setOpen(false)}>
                    <ThemedImage
                      src={line.images[0]}
                      alt={pName(line, locale)}
                      className="size-20 shrink-0 rounded-[calc(var(--st-radius)*0.7)]"
                      sizes="80px"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`${base}/p/${line.slug}`}
                      onClick={() => setOpen(false)}
                      className="block truncate text-sm hover:text-[var(--st-primary)]"
                    >
                      {pName(line, locale)}
                    </Link>
                    {line.variantNameAr || line.variantNameEn ? (
                      <p className="truncate text-xs text-[var(--st-muted)]">
                        {locale === 'ar' ? line.variantNameAr : line.variantNameEn}
                      </p>
                    ) : null}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-full border border-[var(--st-border)]">
                        <ThemeButton bare
                          type="button"
                          disabled={busy === line.id || line.qty <= 1}
                          onClick={() => void qty(line, line.qty - 1)}
                          className="grid size-7 place-items-center disabled:opacity-35"
                          aria-label="−"
                        >
                          <Minus className="size-3" />
                        </ThemeButton>
                        <span className="w-6 text-center text-xs tabular-nums">{line.qty}</span>
                        <ThemeButton bare
                          type="button"
                          disabled={busy === line.id || line.qty >= line.stock}
                          onClick={() => void qty(line, line.qty + 1)}
                          className="grid size-7 place-items-center disabled:opacity-35"
                          aria-label="+"
                        >
                          <Plus className="size-3" />
                        </ThemeButton>
                      </div>
                      <span className="text-sm">{money(line.lineTotal, currency, locale)}</span>
                    </div>
                  </div>
                  <ThemeButton bare
                    type="button"
                    onClick={() => void remove(line)}
                    disabled={busy === line.id}
                    className="self-start text-[var(--st-muted)] transition-colors hover:text-[var(--st-accent)]"
                    aria-label="Remove"
                  >
                    <Trash2 className="size-4" />
                  </ThemeButton>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart && cart.items.length > 0 ? (
          <footer className="space-y-3 border-t border-[var(--st-border)] px-5 py-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--st-muted)]">{t.subtotal}</span>
              <span className="font-medium">{money(cart.subtotal, currency, locale)}</span>
            </div>
            <p className="text-[11px] text-[var(--st-muted)]">{t.shippingNote}</p>
            <Link
              href={`${base}/checkout`}
              onClick={() => setOpen(false)}
              className="flex h-12 items-center justify-center rounded-[calc(var(--st-radius)*0.8)] bg-[var(--st-primary)] text-sm font-medium tracking-wide text-[var(--st-primary-fg)] transition-opacity hover:opacity-90"
            >
              {t.checkout}
            </Link>
            <Link
              href={`${base}/cart`}
              onClick={() => setOpen(false)}
              className="block text-center text-xs uppercase tracking-[0.16em] text-[var(--st-muted)] hover:text-[var(--st-primary)]"
            >
              {t.viewCart}
            </Link>
          </footer>
        ) : null}
      </aside>
    </div>
  );
}
