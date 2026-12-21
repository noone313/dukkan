// bloom theme - product: rounded gallery and a soft information card
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, RotateCcw, Truck } from 'lucide-react';
import type { ThemeProductPageProps } from '../types';
import { DeliveryInfo, PurchasePanel, ThemedImage, pName, trackRecentlyViewed } from '../shared';
import { ThemeButton } from '../../primitives';
import { ProductCard, bloomGrid, bloomOptions, bloomRound } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function ProductPage({ store, locale, base, categories, product, variants, related, categoryName, categorySlug }: ThemeProductPageProps) {
  const opts = bloomOptions(store);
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
  const perks = [
    { icon: Truck, ar: 'توصيل سريع', en: 'Fast delivery' },
    { icon: RotateCcw, ar: 'إرجاع مريح', en: 'Easy returns' },
    { icon: Heart, ar: 'جودة مختارة', en: 'Chosen quality' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-5 md:pb-16" data-testid="bloom-product" data-card-round={opts.cardRound}>
      <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--st-muted)]">
        <Link href={base} className="inline-flex min-h-7 items-center hover:text-[var(--st-fg)]">{t(locale, 'الرئيسية', 'Home')}</Link>
        <ChevronLeft className="size-3 rtl:hidden" aria-hidden />
        <ChevronRight className="hidden size-3 rtl:block" aria-hidden />
        {categoryName && categorySlug ? (
          <>
            <Link href={`${base}/c/${categorySlug}`} className="inline-flex min-h-7 items-center hover:text-[var(--st-fg)]">{categoryName}</Link>
            <ChevronLeft className="size-3 rtl:hidden" aria-hidden />
            <ChevronRight className="hidden size-3 rtl:block" aria-hidden />
          </>
        ) : null}
        <span className="truncate text-[var(--st-fg)]">{name}</span>
      </nav>

      <div className="grid gap-5 md:grid-cols-[1.05fr_0.95fr] md:gap-8">
        <div className={`bg-[var(--st-card)] p-3 shadow-[var(--st-shadow)] ${bloomRound(opts.cardRound)}`}>
          <div className="overflow-hidden rounded-[18px] bg-[var(--st-band)]">
            <ThemedImage src={images[active]} alt={name} className="aspect-square w-full" sizes="(max-width: 768px) 100vw, 52vw" priority />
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
                  className={`size-16 shrink-0 overflow-hidden rounded-[14px] border-2 bg-[var(--st-band)] ${index === active ? 'border-[var(--st-primary)]' : 'border-transparent hover:border-[var(--st-border)]'}`}
                >
                  <ThemedImage src={image} alt="" className="size-full" sizes="64px" />
                </ThemeButton>
              ))}
            </div>
          ) : null}
        </div>

        <div className="md:sticky md:top-[104px] md:self-start">
          <div className={`bg-[var(--st-card)] p-5 shadow-[var(--st-shadow)] ${bloomRound(opts.cardRound)}`}>
            {categoryName ? (
              <Link href={categorySlug ? `${base}/c/${categorySlug}` : `${base}/products`} className="inline-flex min-h-7 items-center rounded-full bg-[var(--st-band)] px-3 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[var(--st-primary)]">
                {categoryName}
              </Link>
            ) : null}
            <h1 className="mt-3 font-[family-name:var(--st-font-display)] text-[24px] font-semibold leading-snug tracking-tight md:text-[32px]">{name}</h1>
            <div className="mt-4">
              <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {perks.map((perk) => (
              <div key={perk.ar} className="flex flex-col items-center gap-2 rounded-[18px] border border-[var(--st-border)] bg-[var(--st-card)] px-2 py-3 text-center">
                <span className="grid size-9 place-items-center rounded-full bg-[var(--st-band)] text-[var(--st-primary)]">
                  <perk.icon className="size-4" aria-hidden />
                </span>
                <span className="text-[10.5px] font-medium leading-tight">{t(locale, perk.ar, perk.en)}</span>
              </div>
            ))}
          </div>
          <DeliveryInfo locale={locale} className="mt-4" />

          <div className={`mt-4 bg-[var(--st-card)] p-5 shadow-[var(--st-shadow)] ${bloomRound(opts.cardRound)}`}>
            <h2 className="text-[13px] font-semibold">{t(locale, 'التفاصيل', 'Details')}</h2>
            <p className="mt-2 whitespace-pre-line text-[12.5px] leading-6 text-[var(--st-muted)]">
              {description ?? t(locale, 'منتج مختار بعناية وجاهز للتوصيل. للاستفسار عن المقاسات أو الألوان تواصل معنا.', 'A carefully picked product, ready to ship. Contact us for sizes or colours.')}
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-12">
          <h2 className="mb-4 font-[family-name:var(--st-font-display)] text-[18px] font-semibold tracking-tight md:text-[22px]">{t(locale, 'قد يعجبك أيضاً', 'You may also like')}</h2>
          <div className={`grid gap-3 md:gap-4 ${bloomGrid(opts.gridColumns)}`}>
            {related.slice(0, 4).map((item) => (
              <ProductCard key={item.id} store={store} locale={locale} base={base} categories={categories} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
