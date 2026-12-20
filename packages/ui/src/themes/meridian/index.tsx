// REVIEW-FIX: meridian/index.tsx now imports modular layout.tsx, home.tsx, meta.ts, and tokens.ts
'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import type { ThemeDefinition, ThemeProductPageProps } from '../types';
import {
  DeliveryInfo,
  PurchasePanel,
  SectionHeading,
  ThemedImage,
  pName,
  trackRecentlyViewed,
} from '../shared';
import { ThemeBadge } from '../../primitives';
import { meridianMeta } from './meta';
import { meridianAppearanceSchema } from './schema';
import { meridianFonts, meridianPalette, meridianTokens } from './tokens';
import { AnnouncementBar, Footer, Header } from './layout';
import { CategoryStrip, Hero, ProductCard, ProductGridSection } from './home';

function ProductPage({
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
  // FIX: read and validate meridian themeOptions (productView, showReviews)
  const parsedOpts = meridianAppearanceSchema.safeParse(store.themeOptions?.meridian ?? {});
  const opts = parsedOpts.success ? parsedOpts.data : meridianAppearanceSchema.parse({});
  const isFull = opts.productView === 'full';
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16" data-product-view={opts.productView}>
      <nav className="flex flex-wrap items-center gap-1.5 py-4 text-[12px] text-[var(--st-muted)]">
        <Link href={base} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? 'الرئيسية' : 'Home'}</Link>
        <ChevronRight className="size-3 rtl:rotate-180" />
        {categoryName && categorySlug ? (
          <>
            <Link href={`${base}/c/${categorySlug}`} className="hover:text-[var(--st-primary)]">{categoryName}</Link>
            <ChevronRight className="size-3 rtl:rotate-180" />
          </>
        ) : null}
        <span className="text-[var(--st-fg)]">{name}</span>
      </nav>

      <div
        className={`grid gap-8 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-4 md:p-6 ${
          isFull ? 'grid-cols-1' : 'md:grid-cols-2'
        }`}
      >
        <div className="space-y-3">
          <ThemedImage src={product.images[0]} alt={name} className="group aspect-square w-full rounded-[calc(var(--st-radius)*0.8)]" sizes="(max-width: 768px) 100vw, 50vw" imgClassName="transition-transform duration-500 group-hover:scale-105" priority />
          {product.images.length > 1 ? (
            <div className="grid grid-cols-4 gap-2">
              {product.images.slice(1, 5).map((src, i) => (
                <ThemedImage key={src + i} src={src} alt={`${name} ${i + 2}`} className="aspect-square rounded-[calc(var(--st-radius)*0.6)]" sizes="15vw" />
              ))}
            </div>
          ) : null}
        </div>
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium">
            {/* FIX: use ThemeBadge primitive */}
            <ThemeBadge className="bg-[color-mix(in_srgb,var(--st-primary)_9%,transparent)] text-[11px] font-medium text-[var(--st-primary)]">
              {locale === 'ar' ? 'أصلي 100%' : '100% authentic'}
            </ThemeBadge>
            {product.stock > 0 ? (
              <ThemeBadge className="bg-[color-mix(in_srgb,var(--st-accent)_14%,transparent)] text-[11px] font-medium text-[var(--st-accent)]">
                {locale === 'ar' ? 'متوفر' : 'In stock'}
              </ThemeBadge>
            ) : null}
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight md:text-3xl" data-testid="product-title">{name}</h1>
          {product.sku ? <p className="mt-1 text-[11px] text-[var(--st-muted)]">SKU {product.sku}</p> : null}
          <div className="my-5 h-px bg-[var(--st-border)]" />
          <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} />
          <DeliveryInfo locale={locale} className="mt-7" />
        </div>
      </div>

      {description ? (
        <section className="mt-8 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-5 md:p-7">
          <h2 className="text-sm font-semibold">{locale === 'ar' ? 'تفاصيل المنتج' : 'Product details'}</h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[var(--st-muted)]">{description}</p>
        </section>
      ) : null}

      {/* FIX: render customer reviews section when meridian showReviews is enabled */}
      {opts.showReviews ? (
        <section
          data-testid="product-reviews"
          className="mt-8 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-5 md:p-7"
        >
          <h2 className="text-sm font-semibold">{locale === 'ar' ? 'تقييمات العملاء' : 'Customer reviews'}</h2>
          <p className="mt-2 text-sm text-[var(--st-muted)]">
            {locale === 'ar' ? 'لا توجد تقييمات بعد لهذا المنتج.' : 'No customer reviews for this product yet.'}
          </p>
        </section>
      ) : null}

      {related.length > 0 ? (
        <section className="mt-12">
          <SectionHeading
            kicker={locale === 'ar' ? 'مقترحات' : 'Suggestions'}
            title={locale === 'ar' ? 'منتجات ذات صلة' : 'Related products'}
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

const meridian: ThemeDefinition = {
  id: meridianMeta.id,
  name: meridianMeta.name,
  tagline: meridianMeta.tagline,
  tokens: { ...meridianTokens },
  fonts: {
    displayAr: meridianFonts.displayAr,
    displayEn: meridianFonts.displayEn,
    ar: [...meridianFonts.ar],
    en: [...meridianFonts.en],
  },
  palette: {
    primary: [...meridianPalette.primary],
    accent: [...meridianPalette.accent],
  },
  AnnouncementBar,
  Header,
  Hero,
  CategoryStrip,
  ProductCard,
  ProductGridSection,
  ProductPage,
  Footer,
};

export default meridian;
