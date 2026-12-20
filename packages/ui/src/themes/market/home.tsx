// FIX: market modular architecture - extracted home sections (Hero, CategoryStrip, ProductCard, ProductGridSection, Home)
'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronRight, ShieldCheck } from 'lucide-react';
import type {
  StoreView,
  ThemeBaseProps,
  ThemeGridSectionProps,
  ThemeHomeProps,
  ThemeProductCardProps,
} from '../types';
import {
  AddToCartButton,
  QuickViewButton,
  RecentlyViewed,
  ThemedImage,
  bestProductHref,
  cx,
  discountPct,
  effectivePrice,
  money,
  pName,
} from '../shared';
import { ThemeButton } from '../../primitives';
import { marketAppearanceSchema } from './schema';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

// FIX: read market themeOptions (gridDensity, showSidebar, showDiscountBadge) with safe defaults
export function marketOptions(store: StoreView) {
  const parsed = marketAppearanceSchema.safeParse(store.themeOptions?.market ?? {});
  return parsed.success ? parsed.data : marketAppearanceSchema.parse({});
}

export function Hero({ store, locale, base }: ThemeBaseProps) {
  return (
    <section className="border-b border-[var(--st-border)] bg-[var(--st-card)]" data-testid="hero">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 lg:grid-cols-[1fr_340px]">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            {locale === 'ar' ? store.heroTitleAr : store.heroTitleEn}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--st-muted)]">
            {locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn}
          </p>
        </div>
        <Link href={`${base}/products`} className="group relative hidden overflow-hidden lg:block">
          <ThemedImage src={store.heroImageUrl} alt={store.name} className="h-full min-h-40 w-full" sizes="340px" priority />
          <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-[var(--st-card)]/92 px-4 py-2.5 text-xs font-medium backdrop-blur">
            {t(locale, 'تسوق الأكثر مبيعًا', 'Shop best sellers')}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 rtl:rotate-180" />
          </span>
        </Link>
      </div>
    </section>
  );
}

export function CategoryStrip({ locale, base, categories }: ThemeBaseProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {categories.map((c) => (
          <Link key={c.id} href={`${base}/c/${c.slug}`} className="flex items-center gap-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3 hover:border-[var(--st-primary)]">
            <ThemedImage src={c.imageUrl} alt={locale === 'ar' ? c.nameAr : c.nameEn} className="size-12 shrink-0" sizes="48px" />
            <span className="min-w-0 text-[13px] font-medium">{locale === 'ar' ? c.nameAr : c.nameEn}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function ProductCard({ store, locale, base, product }: ThemeProductCardProps) {
  const { current, original } = effectivePrice(product);
  const pct = discountPct(product);
  const opts = marketOptions(store);
  const compact = opts.gridDensity === 'compact';
  return (
    <article
      className="group flex h-full flex-col rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] transition-shadow hover:shadow-[var(--st-shadow)]"
      data-testid="product-card"
      data-grid-density={opts.gridDensity}
    >
      <div className="relative">
        <Link href={bestProductHref(base, product)} className="block overflow-hidden border-b border-[var(--st-border)] bg-[var(--st-bg)]">
          <ThemedImage src={product.images[0]} alt={pName(product, locale)} className="aspect-square w-full" sizes="(max-width: 768px) 50vw, 25vw" />
        </Link>
        <div className="absolute start-2 top-2 flex flex-col items-start gap-1">
          {/* FIX: showDiscountBadge option hides the discount badge */}
          {pct && opts.showDiscountBadge ? (
            <span data-testid="market-discount-badge" className="rounded-[2px] bg-[var(--st-accent)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--st-accent-fg)]">−{pct}%</span>
          ) : null}
          {product.stock === 0 ? (
            <span className="rounded-[2px] bg-[var(--st-fg)] px-1.5 py-0.5 text-[10px] text-[var(--st-bg)]">{t(locale, 'نفد', 'Out')}</span>
          ) : product.stock <= 5 ? (
            <span className="rounded-[2px] bg-[var(--st-band)] px-1.5 py-0.5 text-[10px] text-[var(--st-fg)]">
              {t(locale, `آخر ${product.stock}`, `Only ${product.stock}`)}
            </span>
          ) : null}
        </div>
        <QuickViewButton
          slug={store.slug}
          locale={locale}
          product={product}
          base={base}
          currency={store.currency}
          className="absolute bottom-2 end-2 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)]/95 px-2.5 py-1.5 text-[11px] font-medium opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100"
        />
      </div>
      {/* FIX: gridDensity option - compact cards use tighter padding */}
      <div className={compact ? 'flex flex-1 flex-col p-2' : 'flex flex-1 flex-col p-3'}>
        <Link href={bestProductHref(base, product)} className="line-clamp-2 text-[13px] font-medium leading-5 hover:text-[var(--st-primary)]">
          {pName(product, locale)}
        </Link>
        <p className="mt-1 text-[10.5px] text-[var(--st-muted)]">
          {product.sku ? `SKU ${product.sku}` : t(locale, 'متوفر', 'In catalog')}
          {product.stock > 0 ? ` · ${t(locale, `متوفر ${product.stock}`, `${product.stock} in stock`)}` : ''}
        </p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
          <div className="tabular-nums">
            <span className="text-[15px] font-semibold">{money(current, store.currency, locale)}</span>
            {original ? <span className="ms-2 text-[11px] text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</span> : null}
          </div>
          {product.stock > 0 ? (
            <AddToCartButton
              slug={store.slug}
              productId={product.id}
              label={t(locale, 'أضف', 'Add')}
              className="h-8 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-3 text-[11.5px] font-medium text-[var(--st-primary-fg)] active:scale-95"
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }: ThemeGridSectionProps) {
  if (!products.length) return null;
  const opts = marketOptions(store);
  return (
    <section className="mx-auto max-w-7xl px-4 py-10" data-grid-density={opts.gridDensity}>
      <div className="mb-5 flex items-center justify-between border-b border-[var(--st-border)] pb-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {viewAllHref ? (
          <Link href={viewAllHref} className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--st-primary)] hover:underline">
            {t(locale, 'عرض الكل', 'View all')} <ChevronRight className="size-4 rtl:rotate-180" />
          </Link>
        ) : null}
      </div>
      {/* FIX: gridDensity option - compact tightens grid gaps */}
      <div className={cx('grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4', opts.gridDensity === 'compact' ? 'gap-2' : 'gap-3')}>
        {products.map((p) => (
          <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
        ))}
      </div>
    </section>
  );
}

export function Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }: ThemeHomeProps) {
  const slides = featured.slice(0, 3);
  const [slide, setSlide] = useState(0);
  const [tab, setTab] = useState<'featured' | 'new'>(sections.includes('featured') ? 'featured' : 'new');
  const opts = marketOptions(store);
  const compact = opts.gridDensity === 'compact';
  useEffect(() => {
    if (slides.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setSlide((s) => (s + 1) % slides.length), 6500);
    return () => window.clearInterval(id);
  }, [slides.length]);
  const deals = useMemo(() => {
    const seen = new Set<string>();
    return [...featured, ...latest]
      .filter((p) => p.salePrice && Number(p.salePrice) < Number(p.price))
      .filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
      .slice(0, 8);
  }, [featured, latest]);
  const active = tab === 'featured' ? featured : latest;
  const current = slides[slide] ?? slides[0];

  return (
    <div
      className={cx('mx-auto grid max-w-7xl gap-6 px-4 py-6', opts.showSidebar ? 'lg:grid-cols-[232px_1fr]' : 'lg:grid-cols-1')}
      data-testid="market-home"
      data-grid-density={opts.gridDensity}
      data-show-sidebar={String(opts.showSidebar)}
      data-show-discount-badge={String(opts.showDiscountBadge)}
    >
      {/* FIX: showSidebar option hides the departments sidebar */}
      {opts.showSidebar ? (
        <aside className="hidden lg:block" data-testid="market-sidebar">
          <div className="sticky top-[148px] rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)]">
            <p className="border-b border-[var(--st-border)] px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--st-muted)]">
              {t(locale, 'الأقسام', 'Departments')}
            </p>
            <nav className="flex flex-col p-2 text-[13px]">
              <Link href={`${base}/products`} className="rounded-[var(--st-radius)] px-2.5 py-2 font-medium hover:bg-[var(--st-bg)]">
                {t(locale, 'كل المنتجات', 'All products')}
              </Link>
              {categories.map((c) => (
                <div key={c.id}>
                  <Link href={`${base}/c/${c.slug}`} className="rounded-[var(--st-radius)] px-2.5 py-2 hover:bg-[var(--st-bg)]">
                    {locale === 'ar' ? c.nameAr : c.nameEn}
                  </Link>
                  {c.children.length > 0 ? (
                    <div className="ms-3 border-s border-[var(--st-border)] ps-2">
                      {c.children.map((child) => (
                        <Link key={child.id} href={`${base}/c/${child.slug}`} className="block rounded px-2 py-1.5 text-[12px] text-[var(--st-muted)] hover:bg-[var(--st-bg)] hover:text-[var(--st-fg)]">
                          {locale === 'ar' ? child.nameAr : child.nameEn}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </nav>
            <div className="border-t border-[var(--st-border)] p-4 text-[12px] text-[var(--st-muted)]">
              <p className="inline-flex items-center gap-1.5 font-medium text-[var(--st-fg)]">
                <ShieldCheck className="size-4 text-[var(--st-primary)]" /> {t(locale, 'شراء محمي', 'Protected purchase')}
              </p>
              <p className="mt-1.5 leading-5">{t(locale, 'إرجاع مجاني خلال 14 يومًا وضمان سنة على الأجهزة.', 'Free 14-day returns and a 1-year hardware warranty.')}</p>
            </div>
          </div>
        </aside>
      ) : null}

      <div className="min-w-0 space-y-10">
        <nav className="st-no-scrollbar -mt-2 flex gap-2 overflow-x-auto pb-1 lg:hidden">
          <Link href={`${base}/products`} className="shrink-0 rounded-full border border-[var(--st-primary)] bg-[var(--st-primary)] px-3 py-1.5 text-[12px] font-medium text-[var(--st-primary-fg)]">
            {t(locale, 'الكل', 'All')}
          </Link>
          {categories.map((c) => (
            <Link key={c.id} href={`${base}/c/${c.slug}`} className="shrink-0 rounded-full border border-[var(--st-border)] bg-[var(--st-card)] px-3 py-1.5 text-[12px] text-[var(--st-muted)]">
              {locale === 'ar' ? c.nameAr : c.nameEn}
            </Link>
          ))}
        </nav>
        {sections.includes('hero') ? (
          <section className="overflow-hidden rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)]" data-testid="hero">
            {current ? (
              <div className="relative">
                <Link href={bestProductHref(base, current)} className="group block">
                  <ThemedImage
                    src={current.images[0] ?? store.heroImageUrl}
                    alt={pName(current, locale)}
                    className="h-64 w-full md:h-80"
                    sizes="(max-width: 1024px) 100vw, 70vw"
                    priority
                    imgClassName="transition-transform duration-700 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#13201f]/75 via-[#13201f]/15 to-transparent" aria-hidden />
                  <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6 text-[#f4f8f7]">
                    <div>
                      <p className="mb-2 text-[10px] tracking-[0.28em] uppercase opacity-80">{t(locale, 'مختارات المتجر', 'Store picks')}</p>
                      <p className="max-w-md text-xl font-semibold leading-snug md:text-2xl">{pName(current, locale)}</p>
                      <p className="mt-2 text-sm opacity-90">{money(effectivePrice(current).current, store.currency, locale)}</p>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-4 py-2 text-xs font-medium text-[var(--st-primary-fg)]">
                      {t(locale, 'تسوق الآن', 'Shop now')} <ArrowRight className="size-4 rtl:rotate-180" />
                    </span>
                  </div>
                </Link>
                {slides.length > 1 ? (
                  <div className="absolute end-4 top-4 flex items-center">
                    {slides.map((s, i) => (
                      <ThemeButton bare
                        key={s.id}
                        type="button"
                        onClick={() => setSlide(i)}
                        aria-label={t(locale, `الشريحة ${i + 1}`, `Slide ${i + 1}`)}
                        className="flex h-6 w-6 items-center justify-center"
                      >
                        <span className={cx('block h-1.5 rounded-full transition-all', i === slide ? 'w-6 bg-white' : 'w-1.5 bg-white/50')} />
                      </ThemeButton>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            <div className="grid gap-px bg-[var(--st-border)] sm:grid-cols-2">
              <div className="bg-[var(--st-card)] p-4">
                <p className="text-[12px] font-semibold">{t(locale, 'شحن مجاني فوق 200$', 'Free shipping over $200')}</p>
                <p className="mt-1 text-[11.5px] text-[var(--st-muted)]">{t(locale, 'لكل الطلبات المحلية — بدون حد أدنى للقطعة.', 'On every domestic order — no per-item minimum.')}</p>
              </div>
              <div className="bg-[var(--st-card)] p-4">
                <p className="text-[12px] font-semibold text-[var(--st-fg)]">{t(locale, 'خصم 10% على الأدوات', '10% off all tools')}</p>
                <p className="mt-1 text-[11.5px] text-[var(--st-muted)]">{t(locale, 'كود TOOLS10 — يُطبق عند الدفع.', 'Code TOOLS10 — applied at checkout.')}</p>
              </div>
            </div>
          </section>
        ) : null}

        {sections.includes('featured') && deals.length > 0 ? (
          <section data-testid="market-deals">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{t(locale, 'عروض اليوم', "Today's deals")}</h2>
              <Link href={`${base}/products?sort=price_asc`} className="text-[12px] font-medium text-[var(--st-primary)] hover:underline">
                {t(locale, 'كل العروض', 'All deals')}
              </Link>
            </div>
            <div className={cx('st-no-scrollbar flex overflow-x-auto pb-2', compact ? 'gap-2' : 'gap-3')}>
              {deals.map((p) => (
                <Link key={p.id} href={bestProductHref(base, p)} className="w-44 shrink-0 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-2 hover:border-[var(--st-primary)]">
                  <ThemedImage src={p.images[0]} alt={pName(p, locale)} className="aspect-square w-full" sizes="176px" />
                  <p className="mt-2 line-clamp-2 text-[12px] font-medium leading-4">{pName(p, locale)}</p>
                  <p className="mt-1 text-[12px] font-semibold tabular-nums text-[var(--st-fg)]">
                    {money(effectivePrice(p).current, store.currency, locale)}
                    {p.price ? <span className="ms-1.5 text-[10px] font-normal text-[var(--st-muted)] line-through">{money(p.price, store.currency, locale)}</span> : null}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {sections.includes('featured') || sections.includes('newArrivals') ? (
          <section>
            <div className="mb-4 flex items-center justify-between border-b border-[var(--st-border)]">
              <div className="flex gap-6">
                {sections.includes('featured') ? (
                  <ThemeButton bare type="button" onClick={() => setTab('featured')} className={cx('border-b-2 pb-2.5 text-[13px] font-medium transition-colors', tab === 'featured' ? 'border-[var(--st-primary)] text-[var(--st-fg)]' : 'border-transparent text-[var(--st-muted)]')}>
                    {t(locale, 'الأكثر مبيعًا', 'Best sellers')}
                  </ThemeButton>
                ) : null}
                {sections.includes('newArrivals') ? (
                  <ThemeButton bare type="button" onClick={() => setTab('new')} className={cx('border-b-2 pb-2.5 text-[13px] font-medium transition-colors', tab === 'new' ? 'border-[var(--st-primary)] text-[var(--st-fg)]' : 'border-transparent text-[var(--st-muted)]')}>
                    {t(locale, 'وصل حديثًا', 'New arrivals')}
                  </ThemeButton>
                ) : null}
              </div>
              <Link href={viewAllHref} className="pb-2.5 text-[12px] font-medium text-[var(--st-primary)] hover:underline">
                {t(locale, 'عرض الكل', 'View all')}
              </Link>
            </div>
            <div className={cx('grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4', compact ? 'gap-2' : 'gap-3')}>
              {active.slice(0, 8).map((p) => (
                <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
              ))}
            </div>
          </section>
        ) : null}

        {sections.includes('categories') && categories.length > 0 ? (
          <section>
            <h2 className="mb-4 text-lg font-semibold">{t(locale, 'تسوق حسب القسم', 'Shop by department')}</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {categories.map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`} className="flex items-center gap-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3 hover:border-[var(--st-primary)]">
                  <ThemedImage src={c.imageUrl} alt={locale === 'ar' ? c.nameAr : c.nameEn} className="size-14 shrink-0" sizes="56px" />
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium">{locale === 'ar' ? c.nameAr : c.nameEn}</span>
                    <span className="mt-0.5 block text-[11px] text-[var(--st-muted)]">{t(locale, 'تصفح القسم', 'Browse section')}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <RecentlyViewed storeSlug={store.slug} base={base} locale={locale} currency={store.currency} className="rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-4" />
      </div>
    </div>
  );
}
