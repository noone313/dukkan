// mall theme - product: gallery, buy panel, spec table and a related row
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import type { ThemeProductPageProps } from '../types';
import { DeliveryInfo, PurchasePanel, ThemedImage, pName, trackRecentlyViewed } from '../shared';
import { ThemeButton } from '../../primitives';
import { ProductCard, mallGrid, mallOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function ProductPage({ store, locale, base, categories, product, variants, related, categoryName, categorySlug }: ThemeProductPageProps) {
  const opts = mallOptions(store);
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
  const specs = [
    { ar: 'رمز المنتج', en: 'SKU', value: product.sku ?? '—' },
    { ar: 'القسم', en: 'Category', value: categoryName ?? t(locale, 'منتجات المتجر', 'Store products') },
    { ar: 'المتوفر', en: 'Available', value: product.stock > 0 ? String(product.stock) : t(locale, 'نفد', 'Sold out') },
    { ar: 'العملة', en: 'Currency', value: store.currency },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-4 md:pb-16" data-testid="mall-product" data-grid-columns={opts.gridColumns} data-row-style={opts.rowStyle}>
      <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--st-muted)]">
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

      <div className="grid gap-4 md:grid-cols-[1fr_420px] md:items-start">
        <div className="rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3">
          <div className="overflow-hidden rounded-[8px] bg-[var(--st-band)]">
            <ThemedImage src={images[active]} alt={name} className="aspect-square w-full" sizes="(max-width: 768px) 100vw, 60vw" priority />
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
                  className={`size-16 shrink-0 overflow-hidden rounded-[6px] border-2 bg-[var(--st-band)] ${index === active ? 'border-[var(--st-primary)]' : 'border-transparent hover:border-[var(--st-border)]'}`}
                >
                  <ThemedImage src={image} alt="" className="size-full" sizes="64px" />
                </ThemeButton>
              ))}
            </div>
          ) : null}

          <dl className="mt-4 grid grid-cols-2 overflow-hidden rounded-[8px] border border-[var(--st-border)] text-[12px] [&>*:nth-child(2n)]:border-e-0 [&>*:nth-child(n+3)]:border-b-0">
            {specs.map((spec) => (
              <div key={spec.en} className="border-b border-e border-[var(--st-border)] p-3">
                <dt className="text-[10.5px] uppercase tracking-[0.06em] text-[var(--st-muted)]">{t(locale, spec.ar, spec.en)}</dt>
                <dd className="mt-1 truncate font-medium">{spec.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 border-t border-[var(--st-border)] pt-4">
            <h2 className="text-[13px] font-bold">{t(locale, 'تفاصيل المنتج', 'Product details')}</h2>
            <p className="mt-2 whitespace-pre-line text-[12.5px] leading-6 text-[var(--st-muted)]">
              {description ?? t(locale, 'منتج مختار بعناية وجاهز للتوصيل. للاستفسار عن المقاسات أو الألوان تواصل معنا.', 'A carefully picked product, ready to ship. Contact us for sizes or colours.')}
            </p>
          </div>
        </div>

        <div className="md:sticky md:top-[160px]">
          <div className="rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-4">
            {categoryName ? (
              <Link href={categorySlug ? `${base}/c/${categorySlug}` : `${base}/products`} className="inline-flex min-h-7 items-center rounded-[4px] bg-[var(--st-band)] px-2 text-[10.5px] font-semibold text-[var(--st-primary)]">
                {categoryName}
              </Link>
            ) : null}
            <h1 className="mt-2 font-[family-name:var(--st-font-display)] text-[20px] font-bold leading-snug md:text-[25px]">{name}</h1>
            <div className="mt-4">
              <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { icon: Truck, ar: 'توصيل سريع', en: 'Fast delivery' },
              { icon: RotateCcw, ar: 'إرجاع سهل', en: 'Easy returns' },
              { icon: ShieldCheck, ar: 'دفع آمن', en: 'Secure payment' },
            ].map((item) => (
              <div key={item.ar} className="flex flex-col items-center gap-1.5 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-2 py-3 text-center">
                <item.icon className="size-4 text-[var(--st-primary)]" aria-hidden />
                <span className="text-[10.5px] font-medium leading-tight">{t(locale, item.ar, item.en)}</span>
              </div>
            ))}
          </div>
          <DeliveryInfo locale={locale} className="mt-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-4" />
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-10">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-[family-name:var(--st-font-display)] text-[16px] font-bold md:text-[19px]">{t(locale, 'منتجات مشابهة', 'Similar products')}</h2>
            <span className="text-[11px] text-[var(--st-muted)]">{related.length}</span>
          </div>
          <div className={`grid gap-2.5 ${mallGrid(opts.gridColumns)}`}>
            {related.slice(0, 4).map((item) => (
              <ProductCard key={item.id} store={store} locale={locale} base={base} categories={categories} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
