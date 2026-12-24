'use client';

import Link from 'next/link';
import { Loader2, Minus, Plus, X } from 'lucide-react';
import type { Locale } from '@dukkan/i18n';
import { fmtMoney } from '@/lib/format';
import { cartLabels, useCart } from './cart-shared';
import { useTheme } from '@dukkan/ui/themes';

export function CartJournal({ slug, base, locale, currency }: { slug: string; base: string; locale: Locale; currency: string }) {
  const { cart, busyId, error, load, mutate } = useCart(slug, locale);
  const { t: st } = useTheme();
  const l = cartLabels(st);

  if (!cart) {
    return (
      <div className="grid place-items-center py-32 text-sm" style={{ color: 'var(--st-muted)' }}>
        <Loader2 className="size-4 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] bg-[var(--st-band)]">
      <div className="flex justify-end">
        <div className="flex min-h-[70vh] w-full max-w-xl flex-col border-s border-[var(--st-border)] bg-[var(--st-card)]">
          <header className="border-b border-[var(--st-border)] px-7 py-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] tracking-[0.3em] uppercase text-[var(--st-muted)]">
                  {st('storefront.cart.orderPage')}
                </p>
                <h1 className="mt-2 font-[family-name:var(--st-font-display)] text-3xl">{l.title}</h1>
              </div>
              <Link href={`${base}/products`} className="grid size-9 place-items-center rounded-full border border-[var(--st-border)]" aria-label={l.continue}>
                <X className="size-4" strokeWidth={1.4} />
              </Link>
            </div>
            <p className="mt-3 text-[11px] text-[var(--st-muted)]">{l.items(cart.count)}</p>
          </header>

          {cart.items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-7 py-20 text-center">
              <p className="font-[family-name:var(--st-font-display)] text-2xl">{l.empty}</p>
              <p className="text-[13px] text-[var(--st-muted)]">{l.emptyHint}</p>
              <Link href={`${base}/products`} className="st-underline mt-3 text-[10.5px] tracking-[0.24em] uppercase">{l.browse}</Link>
            </div>
          ) : (
            <>
              <ul className="flex-1 divide-y divide-[var(--st-border)] px-7">
                {cart.items.map((item, i) => {
                  const name = locale === 'ar' ? item.nameAr : item.nameEn;
                  const variant = locale === 'ar' ? item.variantNameAr : item.variantNameEn;
                  const busy = busyId === item.id;
                  return (
                    <li key={item.id} className="flex gap-4 py-6">
                      <span className="w-6 shrink-0 pt-1 text-[11px] tabular-nums text-[var(--st-muted)]">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <Link href={`${base}/p/${item.slug}`} className="size-20 shrink-0 overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-band)]">
                        {item.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.images[0]} alt={name} className="size-full object-cover" />
                        ) : null}
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <Link href={`${base}/p/${item.slug}`} className="font-[family-name:var(--st-font-display)] text-lg leading-snug hover:text-[var(--st-accent)]">
                          {name}
                        </Link>
                        {variant ? <p className="mt-0.5 text-[11px] text-[var(--st-muted)]">{variant}</p> : null}
                        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                          <div className="flex items-center gap-2 text-[12px]">
                            <button type="button" disabled={busy || item.qty <= 1} onClick={() => void mutate(item.id, 'qty', item.qty - 1)} className="grid size-6 place-items-center rounded-full border border-[var(--st-border)] disabled:opacity-35" aria-label="-">
                              <Minus className="size-3" />
                            </button>
                            <span className="w-5 text-center tabular-nums">{item.qty}</span>
                            <button type="button" disabled={busy || item.qty >= Math.min(99, item.stock)} onClick={() => void mutate(item.id, 'qty', item.qty + 1)} className="grid size-6 place-items-center rounded-full border border-[var(--st-border)] disabled:opacity-35" aria-label="+">
                              <Plus className="size-3" />
                            </button>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-[12.5px] tabular-nums">{fmtMoney(item.lineTotal, currency, locale)}</span>
                            <button type="button" disabled={busy} onClick={() => void mutate(item.id, 'remove')} className="text-[10px] uppercase tracking-[0.16em] text-[var(--st-muted)] hover:text-[var(--st-accent)] disabled:opacity-40">
                              {l.remove}
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <footer className="border-t border-[var(--st-border)] px-7 py-6">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] tracking-[0.26em] uppercase text-[var(--st-muted)]">{l.subtotal}</span>
                  <span className="font-[family-name:var(--st-font-display)] text-xl tabular-nums">{fmtMoney(cart.subtotal, currency, locale)}</span>
                </div>
                <p className="mt-1 text-[11px] text-[var(--st-muted)]">{l.shippingNote}</p>
                <Link href={`${base}/checkout`} className="mt-4 flex h-12 items-center justify-center rounded-full bg-[var(--st-primary)] text-[11px] tracking-[0.24em] uppercase text-[var(--st-primary-fg)]">
                  {l.checkout}
                </Link>
                <Link href={`${base}/products`} className="mt-3 block text-center text-[10px] tracking-[0.24em] uppercase text-[var(--st-muted)] hover:text-[var(--st-fg)]">
                  {l.continue}
                </Link>
              </footer>
            </>
          )}
        </div>
      </div>
      {error ? (
        <div className="mx-auto flex max-w-xl items-center gap-3 px-7 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" className="underline" onClick={() => void load()}>{l.retry}</button>
        </div>
      ) : null}
    </div>
  );
}
