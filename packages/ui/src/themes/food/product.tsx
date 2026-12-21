// FIX: food theme - product page (large appetizing photo, rounded info card)
'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import type { ThemeProductPageProps } from '../types';
import {
  DeliveryInfo,
  PurchasePanel,
  ThemedImage,
  discountPct,
  pName,
  trackRecentlyViewed,
} from '../shared';
import { ProductCard, foodGridClass, foodOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function ProductPage({ store, locale, base, categories, product, variants, related, categoryName, categorySlug }: ThemeProductPageProps) {
  const opts = foodOptions(store);
  const pct = discountPct(product);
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
      className="mx-auto max-w-6xl px-4 pb-16 pt-5 md:px-6"
      data-testid="food-product"
      data-menu-layout={opts.menuLayout}
      data-price-style={opts.priceStyle}
    >
      <nav className="flex flex-wrap items-center gap-2 py-2 text-[12px] font-semibold text-[var(--st-muted)]">
        <Link href={base} className="inline-flex min-h-8 items-center hover:text-[var(--st-primary)]">
          {t(locale, 'الرئيسية', 'Home')}
        </Link>
        <span aria-hidden>/</span>
        {categoryName && categorySlug ? (
          <>
            <Link href={`${base}/c/${categorySlug}`} className="inline-flex min-h-8 items-center hover:text-[var(--st-primary)]">
              {categoryName}
            </Link>
            <span aria-hidden>/</span>
          </>
        ) : null}
        <span className="text-[var(--st-fg)]">{name}</span>
      </nav>

      <div className="mt-3 grid gap-8 md:grid-cols-[1.05fr_0.95fr] md:gap-10">
        <div className="space-y-4">
          {images.map((src, i) => (
            <div
              key={src + i}
              className="relative overflow-hidden rounded-[calc(var(--st-radius)*1.6)] border border-[var(--st-border)] bg-[var(--st-band)] shadow-[var(--st-shadow)]"
            >
              <ThemedImage
                src={src}
                alt={`${name} ${i + 1}`}
                className="aspect-[4/3] w-full"
                sizes="(max-width: 768px) 100vw, 55vw"
                priority={i === 0}
              />
              {i === 0 && pct ? (
                <span className="absolute start-4 top-4 inline-flex items-center rounded-full bg-[var(--st-accent)] px-3 py-1 text-sm font-extrabold text-[var(--st-accent-fg)]">
                  −{pct}%
                </span>
              ) : null}
            </div>
          ))}
        </div>

        <div className="md:sticky md:top-24 md:self-start">
          <p className="inline-flex min-h-8 items-center rounded-full bg-[var(--st-band)] px-3 text-[12px] font-bold text-[var(--st-primary)]">
            {categoryName ?? (product.sku ? `SKU ${product.sku}` : t(locale, 'طازج اليوم', 'Fresh today'))}
          </p>
          <h1 className="mt-3 font-[family-name:var(--st-font-display)] text-3xl font-extrabold leading-tight tracking-tight text-[var(--st-fg)] md:text-5xl">
            {name}
          </h1>
          <p className="mt-3 text-[14px] leading-7 text-[var(--st-muted)]">
            {description ?? t(locale, 'يُحضّر طازجاً عند الطلب بمكونات مختارة بعناية.', 'Made fresh to order with carefully picked ingredients.')}
          </p>
          <div className="mt-6 rounded-[calc(var(--st-radius)*1.5)] border border-[var(--st-border)] bg-[var(--st-card)] p-5 shadow-[var(--st-shadow)]">
            <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} />
          </div>
          <DeliveryInfo locale={locale} className="mt-6" />
          <div className="mt-8">
            <h2 className="font-[family-name:var(--st-font-display)] text-xl font-extrabold text-[var(--st-fg)]">
              {t(locale, 'التفاصيل', 'Details')}
            </h2>
            <p className="mt-3 whitespace-pre-line text-[14px] leading-7 text-[var(--st-muted)]">
              {description ?? t(locale, 'أخبرنا بأي ملاحظات عند الطلب وسنجهّزها كما تحب.', 'Tell us any notes at checkout and we will prepare it your way.')}
            </p>
            {store.contactEmail ? (
              <p dir="ltr" className="mt-4 text-start text-[12px] font-semibold text-[var(--st-muted)]">{store.contactEmail}</p>
            ) : null}
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-16">
          <h2 className="mb-5 font-[family-name:var(--st-font-display)] text-2xl font-extrabold tracking-tight text-[var(--st-fg)] md:text-3xl">
            {t(locale, 'جرّب أيضاً', 'Try these too')}
          </h2>
          <div className={`grid gap-4 md:gap-5 ${foodGridClass(opts.menuLayout)}`}>
            {related.slice(0, 4).map((p) => (
              <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

export { foodOptions };
