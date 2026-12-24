'use client';

import Link from 'next/link';
import { ChevronRight, Loader2, Minus, Plus, Trash2 } from 'lucide-react';
import type { Locale } from '@dukkan/i18n';
import { fmtMoney } from '@/lib/format';
import { cartLabels, useCart } from './cart-shared';
import { useTheme } from '@dukkan/ui/themes';

export function CartMarket({ slug, base, locale, currency }: { slug: string; base: string; locale: Locale; currency: string }) {
  const { cart, busyId, error, load, mutate } = useCart(slug, locale);
  const { t: st } = useTheme();
  const l = cartLabels(st);

  if (!cart) {
    return (
      <div className="mx-auto grid max-w-7xl place-items-center px-4 py-24 text-sm" style={{ color: 'var(--st-muted)' }}>
        <Loader2 className="size-4 animate-spin" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <nav className="mb-3 flex items-center gap-2 text-[11.5px] text-[var(--st-muted)]">
        <Link href={base} className="hover:text-[var(--st-primary)]">{st('storefront.nav.home')}</Link>
        <ChevronRight className="size-3 rtl:rotate-180" />
        <span className="text-[var(--st-fg)]">{l.title}</span>
      </nav>
      <div className="mb-4 flex flex-wrap items-baseline gap-3 border-b border-[var(--st-border)] pb-3">
        <h1 className="text-xl font-semibold">{l.title}</h1>
        <span className="text-[12px] text-[var(--st-muted)]">{l.items(cart.count)}</span>
        <Link href={`${base}/products`} className="ms-auto text-[12px] font-medium text-[var(--st-primary)] hover:underline">
          {l.continue}
        </Link>
      </div>

      {cart.items.length === 0 ? (
        <div className="rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-6 py-16 text-center">
          <p className="text-sm font-medium">{l.empty}</p>
          <p className="mt-1 text-[12.5px] text-[var(--st-muted)]">{l.emptyHint}</p>
          <Link href={`${base}/products`} className="mt-5 inline-flex h-9 items-center rounded-[var(--st-radius)] bg-[var(--st-primary)] px-4 text-[12px] font-medium text-[var(--st-primary-fg)]">
            {l.browse}
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="min-w-0 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)]">
            <table className="hidden w-full text-[12.5px] md:table">
              <thead>
                <tr className="border-b border-[var(--st-border)] text-start text-[10.5px] uppercase tracking-[0.1em] text-[var(--st-muted)]">
                  <th className="px-4 py-2.5 text-start font-medium">{l.product}</th>
                  <th className="px-3 py-2.5 text-start font-medium">{l.qty}</th>
                  <th className="px-3 py-2.5 text-start font-medium">{l.unit}</th>
                  <th className="px-3 py-2.5 text-start font-medium">{l.line}</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--st-border)]">
                {cart.items.map((item) => {
                  const name = locale === 'ar' ? item.nameAr : item.nameEn;
                  const variant = locale === 'ar' ? item.variantNameAr : item.variantNameEn;
                  const busy = busyId === item.id;
                  return (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Link href={`${base}/p/${item.slug}`} className="size-14 shrink-0 overflow-hidden border border-[var(--st-border)] bg-[var(--st-bg)]">
                            {item.images[0] ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={item.images[0]} alt={name} className="size-full object-cover" />
                            ) : null}
                          </Link>
                          <div className="min-w-0">
                            <Link href={`${base}/p/${item.slug}`} className="line-clamp-2 font-medium hover:text-[var(--st-primary)]">{name}</Link>
                            {variant ? <p className="mt-0.5 text-[11px] text-[var(--st-muted)]">{variant}</p> : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="inline-flex items-center rounded-[var(--st-radius)] border border-[var(--st-border)]">
                          <button type="button" disabled={busy || item.qty <= 1} onClick={() => void mutate(item.id, 'qty', item.qty - 1)} className="grid size-7 place-items-center disabled:opacity-35" aria-label="-">
                            <Minus className="size-3" />
                          </button>
                          <span className="w-7 text-center tabular-nums">{item.qty}</span>
                          <button type="button" disabled={busy || item.qty >= Math.min(99, item.stock)} onClick={() => void mutate(item.id, 'qty', item.qty + 1)} className="grid size-7 place-items-center disabled:opacity-35" aria-label="+">
                            <Plus className="size-3" />
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-3 tabular-nums">{fmtMoney(item.unitPrice, currency, locale)}</td>
                      <td className="px-3 py-3 font-medium tabular-nums">{fmtMoney(item.lineTotal, currency, locale)}</td>
                      <td className="px-3 py-3 text-end">
                        <button type="button" disabled={busy} onClick={() => void mutate(item.id, 'remove')} aria-label={l.remove} className="text-[var(--st-muted)] hover:text-red-700 disabled:opacity-40">
                          {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <ul className="divide-y divide-[var(--st-border)] md:hidden">
              {cart.items.map((item) => {
                const name = locale === 'ar' ? item.nameAr : item.nameEn;
                const busy = busyId === item.id;
                return (
                  <li key={item.id} className="flex gap-3 p-3">
                    <Link href={`${base}/p/${item.slug}`} className="size-16 shrink-0 overflow-hidden border border-[var(--st-border)]">
                      {item.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.images[0]} alt={name} className="size-full object-cover" />
                      ) : null}
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`${base}/p/${item.slug}`} className="line-clamp-2 text-[13px] font-medium">{name}</Link>
                        <button type="button" disabled={busy} onClick={() => void mutate(item.id, 'remove')} aria-label={l.remove} className="text-[var(--st-muted)] disabled:opacity-40">
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <div className="inline-flex items-center rounded-[var(--st-radius)] border border-[var(--st-border)]">
                          <button type="button" disabled={busy || item.qty <= 1} onClick={() => void mutate(item.id, 'qty', item.qty - 1)} className="grid size-7 place-items-center" aria-label="-">
                            <Minus className="size-3" />
                          </button>
                          <span className="w-7 text-center text-xs tabular-nums">{item.qty}</span>
                          <button type="button" disabled={busy || item.qty >= Math.min(99, item.stock)} onClick={() => void mutate(item.id, 'qty', item.qty + 1)} className="grid size-7 place-items-center" aria-label="+">
                            <Plus className="size-3" />
                          </button>
                        </div>
                        <span className="text-[13px] font-medium tabular-nums">{fmtMoney(item.lineTotal, currency, locale)}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <aside className="h-fit rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-4 lg:sticky lg:top-[152px]">
            <h2 className="border-b border-[var(--st-border)] pb-2.5 text-[13px] font-semibold">{l.summary}</h2>
            <dl className="mt-3 space-y-2 text-[12.5px]">
              <div className="flex justify-between">
                <dt className="text-[var(--st-muted)]">{l.subtotal}</dt>
                <dd className="tabular-nums">{fmtMoney(cart.subtotal, currency, locale)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--st-muted)]">{st('storefront.cart.shipping')}</dt>
                <dd className="text-[var(--st-muted)]">{st('storefront.cart.calculatedLater')}</dd>
              </div>
            </dl>
            <Link href={`${base}/checkout`} className="mt-4 flex h-11 items-center justify-center rounded-[var(--st-radius)] bg-[var(--st-primary)] text-[12.5px] font-medium text-[var(--st-primary-fg)]">
              {l.checkout}
            </Link>
            <p className="mt-3 text-center text-[11px] text-[var(--st-muted)]">{l.shippingNote}</p>
          </aside>
        </div>
      )}

      {error ? (
        <div className="mt-4 flex items-center gap-3 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" className="underline" onClick={() => void load()}>{l.retry}</button>
        </div>
      ) : null}
    </div>
  );
}
