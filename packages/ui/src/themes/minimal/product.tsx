// FIX: minimal theme - product page (imagery first, quiet info column)
'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import type { ThemeProductPageProps } from '../types';
import {
  DeliveryInfo,
  PurchasePanel,
  ThemedImage,
  pName,
  trackRecentlyViewed,
} from '../shared';
import { ProductCard, minimalGridClass, minimalOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function ProductPage({ store, locale, base, categories, product, variants, related, categoryName, categorySlug }: ThemeProductPageProps) {
  const opts = minimalOptions(store);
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
  const description = locale === 'ar' ? product.descriptionAr : product.descriptionEn;
  const images = product.images.length > 0 ? product.images : [''];
  return (
    <div
      className="mx-auto max-w-6xl px-5 pb-16 pt-6"
      data-testid="minimal-product"
      data-show-sku={String(opts.showSku)}
    >
      <nav className="flex flex-wrap items-center gap-2 py-3 text-[11px] text-[var(--st-muted)]">
        <Link href={base} className="inline-flex min-h-7 items-center underline-offset-4 hover:text-[var(--st-fg)] hover:underline">
          {t(locale, 'الرئيسية', 'Home')}
        </Link>
        <span aria-hidden>/</span>
        {categoryName && categorySlug ? (
          <>
            <Link href={`${base}/c/${categorySlug}`} className="inline-flex min-h-7 items-center underline-offset-4 hover:text-[var(--st-fg)] hover:underline">
              {categoryName}
            </Link>
            <span aria-hidden>/</span>
          </>
        ) : null}
        <span className="text-[var(--st-fg)]">{name}</span>
      </nav>

      <div className="mt-4 grid gap-10 md:grid-cols-[1.15fr_0.85fr] md:gap-14">
        <div className="space-y-4">
          {images.map((src, i) => (
            <div key={src + i} className="overflow-hidden bg-[var(--st-band)]">
              <ThemedImage
                src={src}
                alt={`${name} ${i + 1}`}
                className="aspect-[4/5] w-full"
                sizes="(max-width: 768px) 100vw, 58vw"
                priority={i === 0}
              />
            </div>
          ))}
        </div>

        <div className="md:sticky md:top-24 md:self-start">
          {opts.showSku && product.sku ? (
            <p className="mb-2 font-mono text-[11px] tracking-[0.08em] text-[var(--st-muted)] uppercase">{product.sku}</p>
          ) : null}
          <h1 className="font-[family-name:var(--st-font-display)] text-2xl font-medium leading-snug tracking-tight md:text-3xl">
            {name}
          </h1>
          <p className="mt-2 text-[12px] text-[var(--st-muted)]">
            {categoryName ?? t(locale, 'أساسيات يومية', 'Everyday essentials')}
          </p>
          <div className="mt-7">
            <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} />
          </div>
          <DeliveryInfo locale={locale} className="mt-6" />
          <div className="mt-8 border-t border-[var(--st-border)] pt-5">
            <h2 className="text-[11px] tracking-[0.14em] text-[var(--st-muted)] uppercase">{t(locale, 'التفاصيل', 'Details')}</h2>
            <p className="mt-3 whitespace-pre-line text-[13px] leading-7 text-[var(--st-fg)]">
              {description ?? t(locale, 'قطعة أساسية بتصميم نظيف وخامة مريحة للاستخدام اليومي.', 'A basic piece with a clean design and a comfortable everyday fabric.')}
            </p>
            {store.contactEmail ? <p dir="ltr" className="mt-4 text-start text-[12px] text-[var(--st-muted)]">{store.contactEmail}</p> : null}
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-20">
          <h2 className="mb-6 font-[family-name:var(--st-font-display)] text-lg font-medium tracking-tight md:text-xl">
            {t(locale, 'قد يعجبك أيضًا', 'You may also like')}
          </h2>
          <div className={`grid gap-x-4 gap-y-10 md:gap-x-6 ${minimalGridClass(opts.gridColumns)}`}>
            {related.slice(0, 4).map((p) => (
              <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

export { minimalOptions };
