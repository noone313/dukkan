// FIX: street theme - product page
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
import { ProductCard, streetGridClass, streetOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function ProductPage({ store, locale, base, categories, product, variants, related, categoryName, categorySlug }: ThemeProductPageProps) {
  const opts = streetOptions(store);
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
      className="mx-auto max-w-[1400px] px-4 pb-20 pt-6 md:px-8"
      data-testid="street-product"
      data-badge-style={opts.badgeStyle}
    >
      <nav className="flex flex-wrap items-center gap-2 border-b-2 border-[var(--st-primary)] pb-4 text-[11px] font-extrabold uppercase text-[var(--st-muted)]">
        <Link href={base} className="hover:text-[var(--st-fg)]">{t(locale, 'الرئيسية', 'Home')}</Link>
        <span aria-hidden>/</span>
        {categoryName && categorySlug ? (
          <>
            <Link href={`${base}/c/${categorySlug}`} className="hover:text-[var(--st-fg)]">{categoryName}</Link>
            <span aria-hidden>/</span>
          </>
        ) : null}
        <span className="text-[var(--st-fg)]">{name}</span>
      </nav>

      <div className="mt-8 grid gap-10 md:grid-cols-[1.05fr_0.95fr] md:gap-14">
        <div className="space-y-5">
          {images.map((src, i) => (
            <div key={src + i} className="relative border-2 border-[var(--st-primary)] bg-[var(--st-band)] shadow-[var(--st-shadow)]">
              <ThemedImage
                src={src}
                alt={`${name} ${i + 1}`}
                className="aspect-square w-full"
                sizes="(max-width: 768px) 100vw, 55vw"
                priority={i === 0}
              />
              {i === 0 && pct && opts.badgeStyle === 'sticker' ? (
                <span className="absolute start-4 top-4 inline-block -rotate-3 border-2 border-[var(--st-primary)] bg-[var(--st-accent)] px-3 py-1 text-sm font-extrabold text-[var(--st-accent-fg)] shadow-[3px_3px_0_0_var(--st-primary)]">
                  −{pct}%
                </span>
              ) : null}
              {i === 0 && pct && opts.badgeStyle === 'tag' ? (
                <span className="absolute start-0 top-0 border-b-2 border-e-2 border-[var(--st-primary)] bg-[var(--st-accent)] px-3 py-1.5 text-xs font-extrabold uppercase text-[var(--st-accent-fg)]">
                  −{pct}%
                </span>
              ) : null}
            </div>
          ))}
        </div>

        <div className="md:sticky md:top-24 md:self-start">
          <p className="inline-block -rotate-2 border-2 border-[var(--st-primary)] bg-[var(--st-accent)] px-2.5 py-1 text-[10px] font-extrabold uppercase text-[var(--st-accent-fg)]">
            {product.sku ? `SKU ${product.sku}` : t(locale, 'قطعة مختارة', 'Selected piece')}
          </p>
          <h1 className="mt-4 font-[family-name:var(--st-font-display)] text-4xl font-black uppercase leading-[0.92] tracking-[-0.03em] md:text-6xl">
            {name}
          </h1>
          <div className="mt-8 border-2 border-[var(--st-primary)] bg-[var(--st-card)] p-5 shadow-[var(--st-shadow)]">
            <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} />
          </div>
          <DeliveryInfo locale={locale} className="mt-6" />
          <div className="mt-8 border-t-2 border-[var(--st-primary)] pt-5">
            <h2 className="text-[12px] font-extrabold uppercase text-[var(--st-muted)]">{t(locale, 'التفاصيل', 'Details')}</h2>
            <p className="mt-3 whitespace-pre-line text-[15px] font-medium leading-8 text-[var(--st-fg)]">
              {description ?? t(locale, 'قطعة ستريت وير بخامة ثقيلة وقصّة واسعة، صُممت للاستخدام اليومي.', 'A heavyweight streetwear piece with a relaxed cut, made for every day.')}
            </p>
            {store.contactEmail ? (
              <p dir="ltr" className="mt-4 text-start text-[12px] font-bold text-[var(--st-muted)]">{store.contactEmail}</p>
            ) : null}
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-20">
          <div className="mb-6 border-b-2 border-[var(--st-primary)] pb-4">
            <h2 className="font-[family-name:var(--st-font-display)] text-3xl font-black uppercase leading-none tracking-[-0.03em] md:text-4xl">
              {t(locale, 'قد يعجبك أيضًا', 'You may also like')}
            </h2>
          </div>
          <div className={`grid gap-4 md:gap-5 ${streetGridClass(opts.gridColumns)}`}>
            {related.slice(0, 4).map((p) => (
              <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

export { streetOptions };
