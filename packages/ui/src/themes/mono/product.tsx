// mono theme - product: gallery and a ruled information column
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ThemeProductPageProps } from '../types';
import { DeliveryInfo, PurchasePanel, ThemedImage, pName, trackRecentlyViewed } from '../shared';
import { ThemeButton } from '../../primitives';
import { ProductCard, monoGrid, monoOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function ProductPage({ store, locale, base, categories, product, variants, related, categoryName, categorySlug }: ThemeProductPageProps) {
  const opts = monoOptions(store);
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

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 md:pb-16" data-testid="mono-product" data-image-ratio={opts.imageRatio}>
      <nav className="mb-5 flex flex-wrap items-center gap-1.5 text-[10.5px] uppercase tracking-[0.12em] text-[var(--st-muted)]">
        <Link href={base} className="inline-flex min-h-7 items-center hover:text-[var(--st-fg)]">{t(locale, 'الرئيسية', 'Home')}</Link>
        <span aria-hidden>/</span>
        {categoryName && categorySlug ? (
          <>
            <Link href={`${base}/c/${categorySlug}`} className="inline-flex min-h-7 items-center hover:text-[var(--st-fg)]">{categoryName}</Link>
            <span aria-hidden>/</span>
          </>
        ) : null}
        <span className="truncate text-[var(--st-fg)]">{name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-[1.1fr_0.9fr] md:gap-12">
        <div>
          <div className="overflow-hidden bg-[var(--st-band)]">
            <ThemedImage src={images[active]} alt={name} className={opts.imageRatio === 'square' ? 'aspect-square w-full' : 'aspect-[4/5] w-full'} sizes="(max-width: 768px) 100vw, 55vw" priority />
          </div>
          {images.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map((image, index) => (
                <ThemeButton
                  bare
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setActive(index)}
                  aria-pressed={index === active}
                  aria-label={`${name} ${index + 1}`}
                  className={`size-14 shrink-0 overflow-hidden border bg-[var(--st-band)] ${index === active ? 'border-[var(--st-fg)]' : 'border-transparent hover:border-[var(--st-border)]'}`}
                >
                  <ThemedImage src={image} alt="" className="size-full" sizes="56px" />
                </ThemeButton>
              ))}
            </div>
          ) : null}
        </div>

        <div className="md:sticky md:top-[90px] md:self-start">
          <h1 className="font-[family-name:var(--st-font-display)] text-[26px] font-light leading-tight tracking-tight md:text-[36px]">{name}</h1>
          <p className="mt-2 text-[10.5px] uppercase tracking-[0.14em] text-[var(--st-muted)]">
            {product.sku ? `SKU ${product.sku}` : t(locale, 'منتج أصلي', 'Original product')}
          </p>
          <div className="mt-6 border-t border-[var(--st-border)] pt-6">
            <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} />
          </div>
          <DeliveryInfo locale={locale} className="mt-6 border-t border-[var(--st-border)] pt-4" />
          <div className="mt-6 border-t border-[var(--st-border)] pt-4">
            <h2 className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--st-muted)]">{t(locale, 'التفاصيل', 'Details')}</h2>
            <p className="mt-3 whitespace-pre-line text-[13px] leading-7">
              {description ?? t(locale, 'قطعة مختارة بعناية بتصميم هادئ وخامة مريحة للاستخدام اليومي.', 'A considered piece with a quiet design and comfortable everyday materials.')}
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-16">
          <h2 className="mb-5 border-b border-[var(--st-border)] pb-3 text-[11px] font-medium uppercase tracking-[0.2em]">{t(locale, 'قد يعجبك أيضاً', 'You may also like')}</h2>
          <div className={`grid gap-x-4 gap-y-10 md:gap-x-6 ${monoGrid(opts.gridColumns)}`}>
            {related.slice(0, 4).map((item) => (
              <ProductCard key={item.id} store={store} locale={locale} base={base} categories={categories} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
