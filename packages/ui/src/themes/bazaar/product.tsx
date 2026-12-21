// bazaar theme - product: gallery, sticky deal card with promo band, spec grid and store card
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Store } from 'lucide-react';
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
import { ProductCard, bazaarGrid, bazaarOptions } from './home';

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
  const opts = bazaarOptions(store);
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
  const pct = discountPct(product);
  const specs = [
    { ar: 'رقم المنتج', en: 'SKU', value: product.sku ?? '—' },
    { ar: 'القسم', en: 'Category', value: categoryName ?? t(locale, 'منتجات المتجر', 'Store products') },
    { ar: 'المتوفر', en: 'Available', value: product.stock > 0 ? String(product.stock) : t(locale, 'نفد', 'Sold out') },
    { ar: 'العملة', en: 'Currency', value: store.currency },
  ];

  return (
    <div
      className="mx-auto max-w-7xl px-4 pb-24 pt-4 md:pb-16"
      data-testid="bazaar-product"
      data-grid-columns={opts.gridColumns}
      data-card-style={opts.cardStyle}
      data-header-tone={opts.headerTone}
    >
      <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--st-muted)]" aria-label={t(locale, 'مسار التنقل', 'Breadcrumb')}>
        <Link href={base} className="inline-flex min-h-7 items-center text-[var(--st-primary)] hover:underline">
          {t(locale, 'الرئيسية', 'Home')}
        </Link>
        <ChevronLeft className="size-3 rtl:hidden" aria-hidden />
        <ChevronRight className="hidden size-3 rtl:block" aria-hidden />
        {categoryName && categorySlug ? (
          <>
            <Link href={`${base}/c/${categorySlug}`} className="inline-flex min-h-7 items-center text-[var(--st-primary)] hover:underline">
              {categoryName}
            </Link>
            <ChevronLeft className="size-3 rtl:hidden" aria-hidden />
            <ChevronRight className="hidden size-3 rtl:block" aria-hidden />
          </>
        ) : null}
        <span className="truncate text-[var(--st-fg)]">{name}</span>
      </nav>

      <div className="grid gap-5 md:grid-cols-[1.05fr_0.95fr] md:items-start md:gap-8">
        <div className="rounded-[calc(var(--st-radius)*1.2)] bg-[var(--st-card)] p-3 shadow-[var(--st-shadow)]">
          <div className="overflow-hidden rounded-[calc(var(--st-radius)*0.9)] bg-[var(--st-band)]">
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
                    index === active ? 'border-[var(--st-primary)]' : 'border-transparent hover:border-[var(--st-border)]'
                  }`}
                >
                  <ThemedImage src={image} alt="" className="size-full" sizes="64px" />
                </ThemeButton>
              ))}
            </div>
          ) : null}
        </div>

        <div className="md:sticky md:top-[164px] md:self-start">
          <div className="overflow-hidden rounded-[calc(var(--st-radius)*1.2)] bg-[var(--st-card)] shadow-[var(--st-shadow)]">
            <div className="flex items-center justify-between gap-3 bg-[var(--st-primary)] px-4 py-2.5 text-[var(--st-primary-fg)]">
              <span className="text-[13px] font-bold">
                {pct ? t(locale, `خصم ${pct}%`, `${pct}% OFF`) : t(locale, 'الدفع عند الاستلام متاح', 'Cash on delivery')}
              </span>
              <span className="rounded-[4px] bg-[var(--st-bg)]/20 px-2 py-0.5 text-[10.5px]">
                {t(locale, 'اطلبه اليوم', 'Order today')}
              </span>
            </div>
            <div className="p-4">
              <h1 className="font-[family-name:var(--st-font-display)] text-[20px] font-bold leading-snug tracking-tight md:text-[26px]">
                {name}
              </h1>
              <div className="mt-4">
                <PurchasePanel
                  slug={store.slug}
                  base={base}
                  locale={locale}
                  currency={store.currency}
                  product={product}
                  variants={variants}
                />
              </div>
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-2 overflow-hidden rounded-[calc(var(--st-radius)*1.2)] border border-[var(--st-border)] bg-[var(--st-card)] text-[12px] [&>*:nth-child(2n)]:border-e-0 [&>*:nth-child(n+3)]:border-b-0">
            {specs.map((spec) => (
              <div key={spec.en} className="border-b border-e border-[var(--st-border)] p-3">
                <dt className="text-[10.5px] uppercase tracking-[0.08em] text-[var(--st-muted)]">{t(locale, spec.ar, spec.en)}</dt>
                <dd className="mt-1 truncate font-medium">{spec.value}</dd>
              </div>
            ))}
          </dl>

          <DeliveryInfo locale={locale} className="mt-4" />

          <div className="mt-4 flex items-center gap-3 rounded-[calc(var(--st-radius)*1.2)] bg-[var(--st-card)] p-3 shadow-[var(--st-shadow)]">
            <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--st-band)] text-[var(--st-primary)]">
              {store.logoUrl ? (
                <ThemedImage src={store.logoUrl} alt={store.name} className="size-full" sizes="44px" imgClassName="object-contain p-1" />
              ) : (
                <Store className="size-5" aria-hidden />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold">{store.name}</p>
              <p className="text-[11px] text-[var(--st-muted)]">{t(locale, 'البائع', 'Seller')}</p>
            </div>
            <Link
              href={base}
              className="inline-flex min-h-9 items-center rounded-[calc(var(--st-radius)*0.7)] border border-[var(--st-primary)] px-3 text-[11.5px] font-medium text-[var(--st-primary)] hover:bg-[color-mix(in_srgb,var(--st-primary)_8%,transparent)]"
            >
              {t(locale, 'زيارة المتجر', 'Visit store')}
            </Link>
          </div>

          <div className="mt-4 rounded-[calc(var(--st-radius)*1.2)] bg-[var(--st-card)] p-4 shadow-[var(--st-shadow)]">
            <h2 className="text-[13px] font-semibold">{t(locale, 'تفاصيل المنتج', 'Product details')}</h2>
            <p className="mt-2 whitespace-pre-line text-[12.5px] leading-6 text-[var(--st-muted)]">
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
        <section className="mt-10">
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2 className="font-[family-name:var(--st-font-display)] text-[18px] font-bold tracking-tight md:text-[22px]">
              {t(locale, 'قد يعجبك أيضاً', 'You may also like')}
            </h2>
            <span className="text-[11px] text-[var(--st-muted)]">
              {t(locale, `${related.length} منتج`, `${related.length} products`)}
            </span>
          </div>
          <div className={`grid gap-3 ${bazaarGrid(opts.gridColumns)}`}>
            {related.slice(0, 4).map((item) => (
              <ProductCard key={item.id} store={store} locale={locale} base={base} categories={categories} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
