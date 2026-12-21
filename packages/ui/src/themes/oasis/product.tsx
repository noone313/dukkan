// oasis theme - product: quiet gallery, oversized title, buy panel and hairline details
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
import { ThemeButton } from '../../primitives';
import { ProductCard, oasisGrid, oasisGridFrame, oasisOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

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
  const opts = oasisOptions(store);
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
    { icon: Truck, ar: 'توصيل سريع', en: 'Fast delivery' },
    { icon: RotateCcw, ar: 'إرجاع سهل', en: 'Easy returns' },
    { icon: ShieldCheck, ar: 'دفع آمن عند الاستلام', en: 'Secure cash on delivery' },
  ];

  return (
    <div
      className="mx-auto max-w-7xl px-4 pb-24 pt-6 md:pb-16"
      data-testid="oasis-product"
      data-grid-style={opts.gridStyle}
      data-grid-columns={opts.gridColumns}
    >
      <nav className="mb-5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--st-muted)]" aria-label={t(locale, 'مسار التنقل', 'Breadcrumb')}>
        <Link href={base} className="inline-flex min-h-7 items-center hover:text-[var(--st-fg)]">
          {t(locale, 'الرئيسية', 'Home')}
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

      <div className="grid gap-8 md:grid-cols-[1.05fr_0.95fr] md:gap-12">
        <div>
          <div className="overflow-hidden rounded-[12px] bg-[var(--st-band)]">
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
                  className={`size-16 shrink-0 overflow-hidden rounded-[8px] border bg-[var(--st-band)] transition-colors ${
                    index === active ? 'border-[var(--st-primary)]' : 'border-[var(--st-border)] hover:border-[var(--st-muted)]'
                  }`}
                >
                  <ThemedImage src={image} alt="" className="size-full" sizes="64px" />
                </ThemeButton>
              ))}
            </div>
          ) : null}
        </div>

        <div className="md:sticky md:top-[110px] md:self-start">
          <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[var(--st-primary)]">
            {categoryName ? (
              <Link href={categorySlug ? `${base}/c/${categorySlug}` : `${base}/products`} className="inline-flex min-h-7 items-center hover:underline">
                {categoryName}
              </Link>
            ) : (
              <span>{t(locale, 'منتجات المتجر', 'Store products')}</span>
            )}
            {product.sku ? <span className="font-mono text-[10px] tracking-[0.08em] text-[var(--st-muted)]">SKU {product.sku}</span> : null}
          </div>
          <h1 className="mt-3 font-[family-name:var(--st-font-display)] text-[28px] font-light leading-[1.15] tracking-tight md:text-[40px]">
            {name}
          </h1>

          <div className="mt-6">
            <PurchasePanel
              slug={store.slug}
              base={base}
              locale={locale}
              currency={store.currency}
              product={product}
              variants={variants}
            />
          </div>

          <ul className="mt-6 divide-y divide-[var(--st-border)] border-y border-[var(--st-border)]">
            {trust.map((item) => (
              <li key={item.ar} className="flex items-center gap-3 py-3 text-[12.5px] text-[var(--st-muted)]">
                <item.icon className="size-4 shrink-0 text-[var(--st-primary)]" aria-hidden />
                {t(locale, item.ar, item.en)}
              </li>
            ))}
          </ul>
          <DeliveryInfo locale={locale} className="mt-4" />

          <div className="mt-6">
            <h2 className="text-[12px] uppercase tracking-[0.16em] text-[var(--st-muted)]">{t(locale, 'التفاصيل', 'Details')}</h2>
            <p className="mt-3 whitespace-pre-line text-[13px] leading-7">
              {description ??
                t(
                  locale,
                  'منتج مختار بعناية وجاهز للتوصيل. للاستفسار عن المقاسات أو الألوان تواصل معنا.',
                  'A carefully picked product, ready to ship. Contact us for sizes or colours.',
                )}
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-14">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 className="font-[family-name:var(--st-font-display)] text-[26px] font-light tracking-tight md:text-[34px]">
              {t(locale, 'قد يعجبك أيضاً', 'You may also like')}
            </h2>
            <span className="text-[11px] text-[var(--st-muted)]">
              {t(locale, `${related.length} منتج`, `${related.length} products`)}
            </span>
          </div>
          <div className={`grid ${oasisGrid(opts.gridColumns)} ${oasisGridFrame(opts.gridStyle)}`}>
            {related.slice(0, 4).map((item) => (
              <ProductCard key={item.id} store={store} locale={locale} base={base} categories={categories} product={item} />
            ))}
          </div>
        </section>
      ) : null}

      {store.contactEmail ? (
        <p dir="ltr" className="mt-10 text-start text-[11.5px] text-[var(--st-muted)]">
          {store.contactEmail}
        </p>
      ) : null}
      <p className="mt-1 text-[11.5px] text-[var(--st-muted)]">
        {t(locale, `الأسعار المعروضة بـ ${store.currency}`, `Prices shown in ${store.currency}`)}
      </p>
    </div>
  );
}
