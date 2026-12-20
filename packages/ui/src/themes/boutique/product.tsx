// FIX: boutique theme - product page
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import type { ThemeProductPageProps } from '../types';
import {
  DeliveryInfo,
  PurchasePanel,
  ThemedImage,
  discountPct,
  pName,
  trackRecentlyViewed,
} from '../shared';
import { ThemeButton } from '../../primitives';
import { ProductCard, boutiqueOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function ProductPage({ store, locale, base, categories, product, variants, related, categoryName, categorySlug }: ThemeProductPageProps) {
  const [zoom, setZoom] = useState<number | null>(null);
  const [details, setDetails] = useState(true);
  const opts = boutiqueOptions(store);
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
    <div className="mx-auto max-w-7xl px-6 pb-24 pt-10 md:px-10" data-testid="boutique-product">
      <nav className="flex flex-wrap items-center justify-center gap-2 py-4 text-[10px] tracking-[0.22em] uppercase text-[var(--st-muted)]">
        <Link href={base} className="hover:text-[var(--st-fg)]">{t(locale, 'الرئيسية', 'Home')}</Link>
        <span className="opacity-40">/</span>
        {categoryName && categorySlug ? (
          <>
            <Link href={`${base}/c/${categorySlug}`} className="hover:text-[var(--st-fg)]">{categoryName}</Link>
            <span className="opacity-40">/</span>
          </>
        ) : null}
        <span className="text-[var(--st-fg)]">{name}</span>
      </nav>

      <div className="mt-6 grid gap-12 md:grid-cols-[1.1fr_0.9fr] md:gap-16">
        <div className="space-y-5">
          {images.map((src, i) => (
            <ThemeButton
              bare
              key={src + i}
              type="button"
              onClick={() => src && setZoom(i)}
              className="group relative block w-full overflow-hidden bg-[var(--st-band)]"
              aria-label={t(locale, 'تكبير الصورة', 'Zoom image')}
            >
              <ThemedImage
                src={src}
                alt={`${name} ${i + 1}`}
                className="aspect-[3/4] w-full"
                sizes="(max-width: 768px) 100vw, 55vw"
                priority={i === 0}
                imgClassName="transition-transform duration-[1800ms] ease-out group-hover:scale-[1.03]"
              />
              <span className="absolute end-4 top-4 grid size-9 place-items-center rounded-full bg-[var(--st-card)]/85 opacity-0 transition-opacity group-hover:opacity-100">
                <ZoomIn className="size-4" strokeWidth={1.4} />
              </span>
            </ThemeButton>
          ))}
        </div>

        <div className="md:sticky md:top-10 md:self-start">
          <p className="text-[10px] tracking-[0.36em] uppercase text-[var(--st-muted)]">
            {product.sku ? `N° ${product.sku}` : t(locale, 'قطعة مختارة', 'Selected piece')}
          </p>
          <h1 className="mt-4 font-[family-name:var(--st-font-display)] text-4xl leading-[1.08] tracking-tight md:text-5xl">{name}</h1>
          {discountPct(product) ? (
            <p className="mt-3 text-[11px] tracking-[0.24em] uppercase text-[var(--st-accent)]">
              {t(locale, 'إصدار محدود', 'Limited release')} · −{discountPct(product)}%
            </p>
          ) : null}
          <div className="my-8 h-px bg-[var(--st-border)]" />
          <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} stickyBar={false} />
          <DeliveryInfo locale={locale} className="mt-9" />
          <div className="my-10 h-px bg-[var(--st-border)]" />
          <ThemeButton bare type="button" onClick={() => setDetails((v) => !v)} className="flex w-full items-center justify-between py-2 text-[10.5px] tracking-[0.3em] uppercase" aria-expanded={details}>
            {t(locale, 'التفاصيل', 'The details')}
            <span className="text-lg leading-none">{details ? '−' : '+'}</span>
          </ThemeButton>
          {details ? (
            <p className="whitespace-pre-line pb-4 text-[14.5px] leading-8 text-[var(--st-muted)]">
              {description ?? t(locale, 'قطعة مصنوعة بعناية من مواد مختارة، تُغلَّف بيدين وتُرسل إليك في علبة هدايا.', 'Made with care from considered materials, wrapped by hand and sent in a gift box.')}
            </p>
          ) : null}
          <div className="mt-6 space-y-2 border-t border-[var(--st-border)] pt-4 text-[10.5px] tracking-[0.22em] uppercase text-[var(--st-muted)]">
            <p>{t(locale, 'تغليف هدايا مجاني', 'Complimentary gift wrapping')} · {t(locale, 'إرجاع خلال 14 يومًا', '14-day returns')}</p>
            {store.contactEmail ? <p dir="ltr" className="text-start">{store.contactEmail}</p> : null}
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-28">
          <div className="mb-12 text-center">
            <p className="mb-4 text-[10px] tracking-[0.4em] uppercase text-[var(--st-muted)]">
              {t(locale, 'أكمل الإطلالة', 'Complete the look')}
            </p>
            <h2 className="font-[family-name:var(--st-font-display)] text-3xl tracking-tight md:text-4xl">
              {t(locale, 'قد يعجبك أيضًا', 'You may also like')}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-14 md:grid-cols-3 md:gap-x-8">
            {related.slice(0, 3).map((p) => (
              <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
            ))}
          </div>
        </section>
      ) : null}

      {zoom !== null && images[zoom] ? (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-[#14120f]/93 p-6 backdrop-blur-sm" onClick={() => setZoom(null)}>
          <ThemeButton bare type="button" onClick={() => setZoom(null)} className="absolute end-6 top-6 grid size-11 place-items-center rounded-full border border-white/30 text-white" aria-label={t(locale, 'إغلاق', 'Close')}>
            <X className="size-5" strokeWidth={1.4} />
          </ThemeButton>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[zoom]} alt={name} className="max-h-[88vh] max-w-full object-contain" />
        </div>
      ) : null}
    </div>
  );
}

export { boutiqueOptions };
