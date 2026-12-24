'use client';

import Link from 'next/link';
import { Loader2, Minus, Plus, Trash2 } from 'lucide-react';
import type { Locale } from '@dukkan/i18n';
import { TrackOrderLink, useTheme } from '@dukkan/ui/themes';
import { fmtMoney } from '@/lib/format';
import { cartLabels, useCart } from './cart-shared';

export function CartGallery({ slug, base, locale, currency }: { slug: string; base: string; locale: Locale; currency: string }) {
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
    <div className="px-4 py-14 md:px-8">
      <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col border border-[var(--st-border)] bg-[var(--st-card)]">
        <div className="flex items-end justify-between border-b border-[var(--st-border)] px-6 py-6 md:px-10">
          <div>
            <p className="text-[10px] tracking-[0.32em] uppercase text-[var(--st-muted)]">{l.title}</p>
            <h1 className="mt-2 font-[family-name:var(--st-font-display)] text-4xl">{l.title}</h1>
          </div>
          <span className="text-[11px] tracking-[0.2em] uppercase text-[var(--st-muted)]">{l.items(cart.count)}</span>
        </div>

        {cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
            <p className="font-[family-name:var(--st-font-display)] text-2xl">{l.empty}</p>
            <p className="text-sm text-[var(--st-muted)]">{l.emptyHint}</p>
            <Link href={`${base}/products`} className="st-underline mt-2 text-[11px] tracking-[0.24em] uppercase">
              {l.browse}
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-[var(--st-border)] px-6 md:px-10">
              {cart.items.map((item) => {
                const name = locale === 'ar' ? item.nameAr : item.nameEn;
                const variant = locale === 'ar' ? item.variantNameAr : item.variantNameEn;
                const busy = busyId === item.id;
                return (
                  <li key={item.id} className="flex gap-5 py-6">
                    <Link href={`${base}/p/${item.slug}`} className="size-24 shrink-0 overflow-hidden bg-[var(--st-band)] md:size-28">
                      {item.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.images[0]} alt={name} className="size-full object-cover" />
                      ) : null}
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <Link href={`${base}/p/${item.slug}`} className="font-[family-name:var(--st-font-display)] text-xl leading-snug hover:text-[var(--st-accent)]">
                            {name}
                          </Link>
                          {variant ? <p className="mt-1 text-[11px] tracking-[0.16em] uppercase text-[var(--st-muted)]">{variant}</p> : null}
                        </div>
                        <button type="button" disabled={busy} onClick={() => void mutate(item.id, 'remove')} aria-label={l.remove} className="shrink-0 text-[var(--st-muted)] hover:text-[var(--st-fg)] disabled:opacity-40">
                          {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" strokeWidth={1.4} />}
                        </button>
                      </div>
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                        <div className="inline-flex items-center border border-[var(--st-border)]">
                          <button type="button" disabled={busy || item.qty <= 1} onClick={() => void mutate(item.id, 'qty', item.qty - 1)} className="grid size-8 place-items-center disabled:opacity-35" aria-label="-">
                            <Minus className="size-3" />
                          </button>
                          <span className="w-8 text-center text-xs tabular-nums">{item.qty}</span>
                          <button type="button" disabled={busy || item.qty >= Math.min(99, item.stock)} onClick={() => void mutate(item.id, 'qty', item.qty + 1)} className="grid size-8 place-items-center disabled:opacity-35" aria-label="+">
                            <Plus className="size-3" />
                          </button>
                        </div>
                        <p className="text-[11px] tracking-[0.14em] uppercase text-[var(--st-muted)]">
                          {fmtMoney(item.unitPrice, currency, locale)}
                        </p>
                        <p className="text-[14px] tabular-nums">{fmtMoney(item.lineTotal, currency, locale)}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="sticky bottom-0 border-t border-[var(--st-border)] bg-[var(--st-card)]/95 px-6 py-6 backdrop-blur md:px-10">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[11px] tracking-[0.2em] uppercase text-[var(--st-muted)]">{l.subtotal}</span>
                <span className="text-lg tabular-nums">{fmtMoney(cart.subtotal, currency, locale)}</span>
              </div>
              <p className="mt-1 text-[11px] text-[var(--st-muted)]">{l.shippingNote}</p>
              <Link
                href={`${base}/checkout`}
                className="mt-4 flex h-12 items-center justify-center bg-[var(--st-primary)] text-[11px] tracking-[0.26em] uppercase text-[var(--st-primary-fg)] transition-opacity hover:opacity-90"
              >
                {l.checkout}
              </Link>
              <div className="mt-3 flex items-center justify-between text-[10px] tracking-[0.2em] uppercase text-[var(--st-muted)]">
                <Link href={`${base}/products`} className="hover:text-[var(--st-fg)]">{l.continue}</Link>
                <TrackOrderLink base={base} locale={locale} className="gap-1.5 text-[10px] tracking-[0.2em] uppercase text-[var(--st-fg)] hover:opacity-80" iconClassName="size-4" />
              </div>
            </div>
          </>
        )}
      </div>
      {error ? (
        <div className="mx-auto mt-4 flex max-w-3xl items-center gap-3 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" className="underline" onClick={() => void load()}>{l.retry}</button>
        </div>
      ) : null}
    </div>
  );
}
