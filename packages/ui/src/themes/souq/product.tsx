// souq theme - product: gallery with thumbs, buy panel, trust list and related grid
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import type { ThemeProductPageProps } from '../types';
import {
  DeliveryInfo,
  PurchasePanel,
  ThemedImage,
  pName,
  trackRecentlyViewed,
} from '../shared';
import { useTheme } from '../shared/theme-context';
import { ThemeButton } from '../../primitives';
import { ProductCard, souqGrid, souqOptions } from './home';

export function ProductPage({
  store,
  locale,
  base,
  categories,
  product,
  variants,
  related,
  categoryName,
  categorySlug,
}: ThemeProductPageProps) {
  const { t } = useTheme();
  const opts = souqOptions(store);
  const [active, setActive] = useState(0);
  useEffect(() => {
    trackRecentlyViewed(store.slug, {
      slug: product.slug,
      nameAr: product.nameAr,
      nameEn: product.nameEn,
      price: product.price,
      salePrice: product.salePrice,
      image: product.images[0] ?? null,
    });
  }, [store.slug, product]);

  const name = pName(product, locale);
  const description = ((locale === 'ar' ? product.descriptionAr : product.descriptionEn) ?? '').trim() || null;
  const images = product.images.length > 0 ? product.images : [''];
  const current = images[Math.min(active, images.length - 1)]!;
  const trust = [
    { icon: Truck, key: 'storefront.info.fastDelivery' },
    { icon: RotateCcw, key: 'storefront.info.easyReturns' },
    { icon: ShieldCheck, key: 'theme.souq.product.trustCod' },
  ];

  return (
    <div
      className="mx-auto max-w-7xl px-4 pb-24 pt-5 md:pb-16"
      data-testid="souq-product"
      data-grid-columns={opts.gridColumns}
      data-card-style={opts.cardStyle}
      data-show-discount-badge={String(opts.showDiscountBadge)}
    >
      <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--st-muted)]" aria-label={t('storefront.nav.breadcrumb')}>
        <Link href={base} className="inline-flex min-h-7 items-center hover:text-[var(--st-fg)]">
          {t('storefront.nav.home')}
        </Link>
        <ChevronLeft className="size-3 rtl:hidden" aria-hidden />
        <ChevronRight className="hidden size-3 rtl:block" aria-hidden />
        {categoryName && categorySlug ? (
          <>
            <Link href={`${base}/c/${categorySlug}`} className="inline-flex min-h-7 items-center hover:text-[var(--st-fg)]">
              {categoryName}
            </Link>
            <ChevronLeft className="size-3 rtl:hidden" aria-hidden />
            <ChevronRight className="hidden size-3 rtl:block" aria-hidden />
          </>
        ) : null}
        <span className="truncate text-[var(--st-fg)]">{name}</span>
      </nav>

      <div className="grid gap-7 md:grid-cols-[1.05fr_0.95fr] md:gap-10">
        <div>
          <div className="overflow-hidden rounded-[calc(var(--st-radius)*1.2)] border border-[var(--st-border)] bg-[var(--st-band)]">
            <ThemedImage
              src={current}
              alt={name}
              className="aspect-square w-full"
              sizes="(max-width: 768px) 100vw, 52vw"
              priority
            />
          </div>
          {images.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {images.map((image, index) => (
                <ThemeButton
                  bare
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setActive(index)}
                  aria-pressed={index === active}
                  aria-label={`${name} ${index + 1}`}
                  className={`size-16 shrink-0 overflow-hidden rounded-[calc(var(--st-radius)*0.7)] border-2 bg-[var(--st-band)] transition-colors ${
                    index === active ? 'border-[var(--st-primary)]' : 'border-[var(--st-border)] hover:border-[var(--st-muted)]'
                  }`}
                >
                  <ThemedImage src={image} alt="" className="size-full" sizes="64px" />
                </ThemeButton>
              ))}
            </div>
          ) : null}
        </div>

        <div className="md:sticky md:top-[150px] md:self-start">
          {categoryName ? (
            <Link
              href={categorySlug ? `${base}/c/${categorySlug}` : `${base}/products`}
              className="inline-flex min-h-8 items-center rounded-full bg-[color-mix(in_srgb,var(--st-primary)_9%,transparent)] px-3 text-[11px] font-medium text-[var(--st-primary)]"
            >
              {categoryName}
            </Link>
          ) : null}
          <h1 className="mt-3 font-[family-name:var(--st-font-display)] text-[24px] font-semibold leading-snug tracking-tight md:text-[30px]">
            {name}
          </h1>
          {product.sku ? (
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--st-muted)]">SKU {product.sku}</p>
          ) : null}

          <div className="mt-5">
            <PurchasePanel
              slug={store.slug}
              base={base}
              locale={locale}
              currency={store.currency}
              product={product}
              variants={variants}
            />
          </div>

          <ul className="mt-5 grid gap-2 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3 sm:grid-cols-3">
            {trust.map((item) => (
              <li key={item.key} className="flex items-center gap-2 text-[11.5px] text-[var(--st-muted)]">
                <item.icon className="size-4 shrink-0 text-[var(--st-primary)]" aria-hidden />
                {t(item.key)}
              </li>
            ))}
          </ul>
          <DeliveryInfo locale={locale} className="mt-3" />

          <div className="mt-6 border-t border-[var(--st-border)] pt-4">
            <h2 className="text-[13px] font-semibold">{t('storefront.product.detailsTitle')}</h2>
            <p className="mt-2 whitespace-pre-line text-[13px] leading-7 text-[var(--st-fg)]">
              {description ?? t('theme.souq.product.descriptionFallback')}
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-12">
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2 className="flex items-center gap-2 font-[family-name:var(--st-font-display)] text-[17px] font-semibold tracking-tight md:text-[20px]">
              <span aria-hidden className="h-5 w-1 rounded-full bg-[var(--st-primary)]" />
              {t('storefront.product.youMayAlsoLike')}
            </h2>
            <span className="text-[11px] text-[var(--st-muted)]">
              {t('storefront.messages.countProducts', { count: related.length })}
            </span>
          </div>
          <div className={`grid gap-3 ${souqGrid(opts.gridColumns)}`}>
            {related.slice(0, 4).map((item) => (
              <ProductCard key={item.id} store={store} locale={locale} base={base} categories={categories} product={item} />
            ))}
          </div>
        </section>
      ) : null}

      {store.contactEmail ? (
        <p dir="ltr" className="mt-8 text-start text-[11.5px] text-[var(--st-muted)]">
          {store.contactEmail}
        </p>
      ) : null}
      <p className="mt-1 text-[11.5px] text-[var(--st-muted)]">
        {t('theme.souq.product.pricesShown', { currency: store.currency })}
      </p>
    </div>
  );
}
