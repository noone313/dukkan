// REVIEW-FIX: extracted home sections (Hero, CategoryStrip, ProductCard, ProductGridSection) from index.tsx
'use client';

import Link from 'next/link';
import { ChevronRight, Headphones, ShieldCheck, Truck } from 'lucide-react';
import type {
  ThemeBaseProps,
  ThemeGridSectionProps,
  ThemeProductCardProps,
} from '../types';
import {
  AddToCartButton,
  Reveal,
  SectionHeading,
  ThemedImage,
  bestProductHref,
  discountPct,
  effectivePrice,
  money,
  pName,
} from '../shared';
import { useTheme } from '../shared/theme-context';
import { ThemeBadge } from '../../primitives';
import { meridianAppearanceSchema } from './schema';

export function Hero({ store, locale, base }: ThemeBaseProps) {
  const { t } = useTheme();
  const title = locale === 'ar' ? store.heroTitleAr : store.heroTitleEn;
  const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
  const points =
    locale === 'ar'
      ? [
          { icon: Truck, title: t('storefront.hero.delivery.title'), body: t('storefront.hero.delivery.body') },
          { icon: ShieldCheck, title: t('storefront.hero.payment.title'), body: t('storefront.hero.payment.body') },
          { icon: Headphones, title: t('storefront.hero.support.title'), body: t('storefront.hero.support.body') },
        ]
      : [
          { icon: Truck, title: t('storefront.hero.delivery.title'), body: t('storefront.hero.delivery.body') },
          { icon: ShieldCheck, title: t('storefront.hero.payment.title'), body: t('storefront.hero.payment.body') },
          { icon: Headphones, title: t('storefront.hero.support.title'), body: t('storefront.hero.support.body') },
        ];
  return (
    <section className="bg-[var(--st-card)]" data-testid="hero">
      <div className="mx-auto grid max-w-6xl items-stretch gap-0 px-0 md:grid-cols-2">
        <Reveal className="flex flex-col justify-center px-6 py-14 md:px-10 md:py-20">
          <p className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--st-accent)_12%,transparent)] px-3 py-1 text-[11px] font-medium text-[var(--st-accent)]">
            {t('storefront.hero.trusted')}
          </p>
          <h1 className="font-[family-name:var(--st-font-display)] text-3xl leading-tight font-semibold tracking-tight text-balance md:text-[2.9rem]">
            {title}
          </h1>
          {subtitle ? <p className="mt-4 max-w-md text-[15px] leading-7 text-[var(--st-muted)]">{subtitle}</p> : null}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={`${base}/products`}
              className="inline-flex h-11 items-center gap-2 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-6 text-sm font-medium text-[var(--st-primary-fg)] transition-transform active:scale-[0.98]"
            >
              {t('storefront.hero.shopNow')} <ChevronRight className="size-4 rtl:rotate-180" />
            </Link>
            <Link
              href={`${base}/products?sort=price_asc`}
              className="inline-flex h-11 items-center rounded-[var(--st-radius)] border border-[var(--st-border)] px-6 text-sm font-medium hover:border-[var(--st-primary)] hover:text-[var(--st-primary)]"
            >
              {t('storefront.hero.bestPrices')}
            </Link>
          </div>
        </Reveal>
        <Reveal delay={100} className="relative min-h-72 md:min-h-[480px]">
          <ThemedImage src={store.heroImageUrl} alt={store.name} className="absolute inset-0" sizes="(max-width: 768px) 100vw, 50vw" priority />
          <div className="absolute inset-0 bg-gradient-to-t from-[color-mix(in_srgb,var(--st-fg)_45%,transparent)] via-transparent to-transparent" aria-hidden />
          <div className="absolute bottom-4 start-4 rounded-[var(--st-radius)] bg-[var(--st-card)]/92 px-4 py-3 text-xs shadow-[var(--st-shadow)] backdrop-blur">
            <p className="font-semibold">{store.name}</p>
            <p className="mt-0.5 text-[var(--st-muted)]">{t('storefront.hero.serviceNote')}</p>
          </div>
        </Reveal>
      </div>
      <div className="border-t border-[var(--st-border)] bg-[var(--st-band)]">
        <div className="mx-auto grid max-w-6xl gap-4 px-6 py-6 sm:grid-cols-3 md:px-10">
          {points.map((pt) => (
            <div key={pt.title} className="flex items-center gap-3">
              <pt.icon className="size-5 text-[var(--st-accent)]" />
              <div>
                <p className="text-[13px] font-semibold">{pt.title}</p>
                <p className="text-[11.5px] text-[var(--st-muted)]">{pt.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CategoryStrip({ locale, base, categories }: ThemeBaseProps) {
  const { t } = useTheme();
  if (!categories.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <SectionHeading
        kicker={t('storefront.product.categoryBrowse')}
        title={locale === 'ar' ? 'الفئات الرئيسية' : 'Main departments'}
      />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {categories.slice(0, 4).map((c, i) => (
          <Reveal key={c.id} delay={i * 60}>
            <Link
              href={`${base}/c/${c.slug}`}
              className="group flex items-center gap-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3 transition-colors hover:border-[var(--st-primary)]"
            >
              <ThemedImage
                src={c.imageUrl}
                alt={locale === 'ar' ? c.nameAr : c.nameEn}
                className="size-16 shrink-0 rounded-[calc(var(--st-radius)*0.7)]"
                sizes="64px"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium group-hover:text-[var(--st-primary)]">
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--st-muted)]">{t('storefront.product.categoryBrowse')}</p>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function ProductCard({ store, locale, base, product }: ThemeProductCardProps) {
  const { t } = useTheme();
  const { current, original } = effectivePrice(product);
  const pct = discountPct(product);
  return (
    <article
      data-testid="product-card"
      className="group flex h-full flex-col rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3 transition-shadow hover:shadow-[var(--st-shadow)]"
    >
      <Link href={bestProductHref(base, product)} className="relative block overflow-hidden rounded-[calc(var(--st-radius)*0.8)] bg-[var(--st-bg)]">
        <ThemedImage
          src={product.images[0]}
          alt={pName(product, locale)}
          className="aspect-square w-full"
          sizes="(max-width: 768px) 50vw, 25vw"
          imgClassName="transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute start-2 top-2 flex flex-col gap-1">
          {pct ? (
            <ThemeBadge className="rounded-[3px] bg-[var(--st-accent)] text-[var(--st-accent-fg)]">
              −{pct}%
            </ThemeBadge>
          ) : null}
          {product.stock === 0 ? (
            <ThemeBadge className="rounded-[3px] bg-[var(--st-fg)] font-normal text-[var(--st-bg)]">
              {t('storefront.product.outOfStock')}
            </ThemeBadge>
          ) : null}
        </div>
      </Link>
      <div className="flex flex-1 flex-col px-1 pt-3">
        <Link href={bestProductHref(base, product)} className="line-clamp-2 text-[13.5px] font-medium leading-5 hover:text-[var(--st-primary)]">
          {pName(product, locale)}
        </Link>
        <p className="mt-1 text-[11px] text-[var(--st-muted)]">
          {product.sku ? t('storefront.product.skuLabel', { sku: product.sku }) : t('storefront.product.stockAvailable')}
          {product.stock > 0 && product.stock <= 5 ? ` · ${t('storefront.product.left', { n: product.stock })}` : ''}
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <p className="text-[15px] font-semibold">{money(current, store.currency, locale)}</p>
            {original ? <p className="text-[11px] text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</p> : null}
          </div>
          {product.stock > 0 ? (
            <AddToCartButton
              slug={store.slug}
              productId={product.id}
              label={t('storefront.product.addShort')}
              className="h-8 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-3 text-[12px] font-medium text-[var(--st-primary-fg)] transition-transform active:scale-95"
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function ProductGridSection({ store, locale, base, categories, products, title, subtitle, viewAllHref }: ThemeGridSectionProps) {
  const { t } = useTheme();
  if (!products.length) return null;
  const parsedOpts = meridianAppearanceSchema.safeParse(store.themeOptions?.meridian ?? {});
  const opts = parsedOpts.success ? parsedOpts.data : meridianAppearanceSchema.parse({});
  return (
    <section className="mx-auto max-w-6xl px-4 py-14" data-show-filters={String(opts.showFilters)}>
      <SectionHeading
        kicker={t('storefront.product.relatedKicker')}
        title={title}
        action={
          viewAllHref ? (
            <Link href={viewAllHref} className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--st-primary)] hover:underline">
              {t('storefront.product.viewAll')} <ChevronRight className="size-4 rtl:rotate-180" />
            </Link>
          ) : undefined
        }
      />
      {subtitle ? <p className="-mt-4 mb-6 text-sm text-[var(--st-muted)]">{subtitle}</p> : null}
      {opts.showFilters && categories.length > 0 ? (
        <div data-testid="meridian-filters" className="mb-6 flex flex-wrap gap-2">
          {categories.slice(0, 6).map((c) => (
            <Link
              key={c.id}
              href={`${base}/c/${c.slug}`}
              className="rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-3 py-1.5 text-xs text-[var(--st-muted)] transition-colors hover:border-[var(--st-primary)] hover:text-[var(--st-primary)]"
            >
              {locale === 'ar' ? c.nameAr : c.nameEn}
            </Link>
          ))}
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.map((p, i) => (
          <Reveal key={p.id} delay={(i % 4) * 50} className="h-full">
            <ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
