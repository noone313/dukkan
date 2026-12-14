'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Grid2X2,
  List,
  Menu,
  Phone,
  ShieldCheck,
  Star,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import type { ThemeDefinition } from '../types';
import {
  AddToCartButton,
  CartTrigger,
  DeliveryInfo,
  LanguageSwitch,
  PurchasePanel,
  QuickViewButton,
  RecentlyViewed,
  SearchBox,
  ThemedImage,
  bestProductHref,
  cx,
  discountPct,
  effectivePrice,
  money,
  pName,
  trackRecentlyViewed,
} from '../shared';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

const market: ThemeDefinition = {
  id: 'market',
  name: 'Market',
  tagline: {
    ar: 'كتالوج كثيف وبحث أولاً لكل المتاجر الكبيرة',
    en: 'A dense, search-first catalogue for large inventories',
  },
  tokens: {
    bg: '#f3f5f6',
    card: '#ffffff',
    fg: '#1f272b',
    muted: '#5c6a70',
    border: '#dbe1e4',
    primary: '#1f4f4a',
    primaryFg: '#f4f8f7',
    accent: '#8a5d28',
    accentFg: '#fbf6ee',
    radius: '4px',
    shadow: '0 14px 34px -26px rgba(31, 39, 43, 0.55)',
    band: '#e9eef0',
  },
  fonts: {
    displayAr: 'var(--font-plex)',
    displayEn: 'var(--font-manrope)',
    ar: ['plex', 'tajawal', 'alexandria'],
    en: ['manrope', 'inter', 'dmSans'],
  },
  palette: {
    primary: ['#1f4f4a', '#173b37', '#2a5f59', '#263238'],
    accent: ['#8a5d28', '#855a26', '#6e4a20', '#5f7066'],
  },

  AnnouncementBar({ store, locale }) {
    const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
    if (!text) return null;
    return (
      <div className="border-b border-[var(--st-border)] bg-[var(--st-band)] px-4 py-1.5 text-center text-[11.5px] font-medium text-[var(--st-fg)]">
        {text}
      </div>
    );
  },

  Header({ store, locale, base, categories }) {
    return (
      <div className="st-header sticky top-0 z-40">
        <div className="border-b border-[var(--st-border)] bg-[var(--st-card)]">
          <div className="mx-auto flex h-8 max-w-7xl items-center justify-between gap-4 px-4 text-[11px] text-[var(--st-muted)]">
            <div className="flex items-center gap-4">
              {store.contactPhone ? (
                <span className="inline-flex items-center gap-1.5" dir="ltr">
                  <Phone className="size-3" /> {store.contactPhone}
                </span>
              ) : null}
              <span className="hidden items-center gap-1.5 sm:inline-flex">
                <Truck className="size-3" />
                {t(locale, 'توصيل خلال 2–5 أيام عمل', 'Delivery in 2–5 business days')}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <Link href={`${base}/account`} className="hover:text-[var(--st-primary)]">
                {t(locale, 'تتبع طلبي', 'Track order')}
              </Link>
              <LanguageSwitch locale={locale} className="hover:text-[var(--st-primary)]" />
            </div>
          </div>
        </div>

        <div className="border-b border-[var(--st-border)] bg-[var(--st-card)]">
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
            <details className="relative xl:hidden">
              <summary className="flex list-none items-center" aria-label={t(locale, 'الأقسام', 'Departments')}>
                <Menu className="size-5" />
              </summary>
              <nav className="st-pop absolute start-0 top-full z-50 flex w-64 flex-col gap-1 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3 text-sm shadow-[var(--st-shadow)]">
                <Link href={`${base}/products`} className="rounded px-2 py-2 hover:bg-[var(--st-bg)]">
                  {t(locale, 'كل الأقسام', 'All departments')}
                </Link>
                {categories.map((c) => (
                  <Link key={c.id} href={`${base}/c/${c.slug}`} className="rounded px-2 py-2 hover:bg-[var(--st-bg)]">
                    {locale === 'ar' ? c.nameAr : c.nameEn}
                  </Link>
                ))}
              </nav>
            </details>

            <Link href={base} className="flex shrink-0 items-center gap-2">
              <span className="grid size-8 place-items-center rounded-[var(--st-radius)] bg-[var(--st-primary)] text-sm font-semibold text-[var(--st-primary-fg)]">
                {store.name.slice(0, 1)}
              </span>
              <span className="hidden text-[15px] font-semibold tracking-tight md:block">{store.name}</span>
            </Link>

            <div className="hidden flex-1 items-center rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-bg)] px-3 py-2 md:flex">
              <div className="w-full">
                <SearchBox
                  slug={store.slug}
                  base={base}
                  locale={locale}
                  currency={store.currency}
                  inputClassName="text-sm"
                  placeholder={t(locale, 'ابحث بالاسم أو الرمز SKU…', 'Search by name or SKU…')}
                />
              </div>
            </div>

            <div className="ms-auto flex items-center gap-5 text-[12px]">
              <Link href={`${base}/products`} className="hidden items-center gap-1.5 text-[var(--st-muted)] hover:text-[var(--st-primary)] sm:flex">
                <Tag className="size-4" /> {t(locale, 'العروض', 'Deals')}
              </Link>
              <CartTrigger slug={store.slug} iconClassName="block size-[19px]" />
            </div>
          </div>

          <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 pb-3 md:hidden">
            <div className="flex-1 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-bg)] px-3 py-2">
              <SearchBox
                slug={store.slug}
                base={base}
                locale={locale}
                currency={store.currency}
                inputClassName="text-sm"
                placeholder={t(locale, 'ابحث…', 'Search…')}
              />
            </div>
          </div>

          <div className="hidden border-t border-[var(--st-border)] xl:block">
            <nav className="mx-auto flex h-10 max-w-7xl items-center gap-7 px-4 text-[12px] font-medium text-[var(--st-muted)]">
              <Link href={`${base}/products`} className="text-[var(--st-fg)] hover:text-[var(--st-primary)]">
                {t(locale, 'كل المنتجات', 'All products')}
              </Link>
              {categories.slice(0, 6).map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`} className="hover:text-[var(--st-primary)]">
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </Link>
              ))}
              <span className="ms-auto inline-flex items-center gap-1.5 text-[11px] text-[var(--st-accent)]">
                <ShieldCheck className="size-3.5" /> {t(locale, 'ضمان سنة على الإلكترونيات', '1-year electronics warranty')}
              </span>
            </nav>
          </div>
        </div>
      </div>
    );
  },

  Hero({ store, locale, base }) {
    return (
      <section className="border-b border-[var(--st-border)] bg-[var(--st-card)]">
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
  },

  CategoryStrip({ locale, base, categories }) {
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
  },

  ProductCard({ store, locale, base, product }) {
    const { current, original } = effectivePrice(product);
    const pct = discountPct(product);
    return (
      <article className="group flex h-full flex-col rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] transition-shadow hover:shadow-[var(--st-shadow)]">
        <div className="relative">
          <Link href={bestProductHref(base, product)} className="block overflow-hidden border-b border-[var(--st-border)] bg-[var(--st-bg)]">
            <ThemedImage src={product.images[0]} alt={pName(product, locale)} className="aspect-square w-full" sizes="(max-width: 768px) 50vw, 25vw" />
          </Link>
          <div className="absolute start-2 top-2 flex flex-col items-start gap-1">
            {pct ? (
              <span className="rounded-[2px] bg-[var(--st-accent)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--st-accent-fg)]">−{pct}%</span>
            ) : null}
            {product.stock === 0 ? (
              <span className="rounded-[2px] bg-[var(--st-fg)] px-1.5 py-0.5 text-[10px] text-[var(--st-bg)]">{t(locale, 'نفد', 'Out')}</span>
            ) : product.stock <= 5 ? (
              <span className="rounded-[2px] bg-[var(--st-band)] px-1.5 py-0.5 text-[10px] text-[var(--st-accent)]">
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
        <div className="flex flex-1 flex-col p-3">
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
  },

  ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }) {
    if (!products.length) return null;
    return (
      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-5 flex items-center justify-between border-b border-[var(--st-border)] pb-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          {viewAllHref ? (
            <Link href={viewAllHref} className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--st-primary)] hover:underline">
              {t(locale, 'عرض الكل', 'View all')} <ChevronRight className="size-4 rtl:rotate-180" />
            </Link>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => (
            <market.ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
          ))}
        </div>
      </section>
    );
  },

  Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }) {
    const slides = featured.slice(0, 3);
    const [slide, setSlide] = useState(0);
    const [tab, setTab] = useState<'featured' | 'new'>(sections.includes('featured') ? 'featured' : 'new');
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
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[232px_1fr]">
        <aside className="hidden lg:block">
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
            <section className="overflow-hidden rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)]">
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
                        <p className="mb-2 text-[10px] tracking-[0.28em] uppercase opacity-80">{t(locale, 'عرض الأسبوع', 'Deal of the week')}</p>
                        <p className="max-w-md text-xl font-semibold leading-snug md:text-2xl">{pName(current, locale)}</p>
                        <p className="mt-2 text-sm opacity-90">{money(effectivePrice(current).current, store.currency, locale)}</p>
                      </div>
                      <span className="inline-flex items-center gap-2 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-4 py-2 text-xs font-medium text-[var(--st-primary-fg)]">
                        {t(locale, 'تسوق الآن', 'Shop now')} <ArrowRight className="size-4 rtl:rotate-180" />
                      </span>
                    </div>
                  </Link>
                  {slides.length > 1 ? (
                    <div className="absolute end-4 top-4 flex gap-1.5">
                      {slides.map((s, i) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSlide(i)}
                          aria-label={t(locale, `الشريحة ${i + 1}`, `Slide ${i + 1}`)}
                          className={cx('h-1.5 rounded-full transition-all', i === slide ? 'w-6 bg-white' : 'w-1.5 bg-white/50')}
                        />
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
                  <p className="text-[12px] font-semibold text-[var(--st-accent)]">{t(locale, 'خصم 10% على الأدوات', '10% off all tools')}</p>
                  <p className="mt-1 text-[11.5px] text-[var(--st-muted)]">{t(locale, 'كود TOOLS10 — يُطبق عند الدفع.', 'Code TOOLS10 — applied at checkout.')}</p>
                </div>
              </div>
            </section>
          ) : null}

          {sections.includes('featured') && deals.length > 0 ? (
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold">{t(locale, 'عروض اليوم', "Today's deals")}</h2>
                <Link href={`${base}/products?sort=price_asc`} className="text-[12px] font-medium text-[var(--st-primary)] hover:underline">
                  {t(locale, 'كل العروض', 'All deals')}
                </Link>
              </div>
              <div className="st-no-scrollbar flex gap-3 overflow-x-auto pb-2">
                {deals.map((p) => (
                  <Link key={p.id} href={bestProductHref(base, p)} className="w-44 shrink-0 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-2 hover:border-[var(--st-primary)]">
                    <ThemedImage src={p.images[0]} alt={pName(p, locale)} className="aspect-square w-full" sizes="176px" />
                    <p className="mt-2 line-clamp-2 text-[12px] font-medium leading-4">{pName(p, locale)}</p>
                    <p className="mt-1 text-[12px] font-semibold tabular-nums text-[var(--st-accent)]">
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
                    <button type="button" onClick={() => setTab('featured')} className={cx('border-b-2 pb-2.5 text-[13px] font-medium transition-colors', tab === 'featured' ? 'border-[var(--st-primary)] text-[var(--st-fg)]' : 'border-transparent text-[var(--st-muted)]')}>
                      {t(locale, 'الأكثر مبيعًا', 'Best sellers')}
                    </button>
                  ) : null}
                  {sections.includes('newArrivals') ? (
                    <button type="button" onClick={() => setTab('new')} className={cx('border-b-2 pb-2.5 text-[13px] font-medium transition-colors', tab === 'new' ? 'border-[var(--st-primary)] text-[var(--st-fg)]' : 'border-transparent text-[var(--st-muted)]')}>
                      {t(locale, 'وصل حديثًا', 'New arrivals')}
                    </button>
                  ) : null}
                </div>
                <Link href={viewAllHref} className="pb-2.5 text-[12px] font-medium text-[var(--st-primary)] hover:underline">
                  {t(locale, 'عرض الكل', 'View all')}
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {active.slice(0, 8).map((p) => (
                  <market.ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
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
  },

  Listing({ store, locale, base, categories, products, meta, facets, path, query, title, subtitle }) {
    const [view, setView] = useState<'grid' | 'list'>('grid');
    const [filters, setFilters] = useState(false);
    const countFor = (id: string | null) => (id === null ? meta.total : facets?.find((f) => f.categoryId === id)?.count ?? 0);
    const href = (next: { sort?: string; category?: string | null; page?: number }) => {
      const p = new URLSearchParams();
      if (query.q) p.set('q', query.q);
      if (next.sort ?? query.sort) p.set('sort', (next.sort ?? query.sort)!);
      const category = next.category === undefined ? query.category : next.category;
      if (category) p.set('category', category);
      if ((next.page ?? 1) > 1) p.set('page', String(next.page));
      const qs = p.toString();
      return qs ? `${path}?${qs}` : path;
    };
    const sortOptions = [
      { value: 'newest', label: t(locale, 'الأحدث', 'Newest') },
      { value: 'price_asc', label: t(locale, 'السعر تصاعدي', 'Price ascending') },
      { value: 'price_desc', label: t(locale, 'السعر تنازلي', 'Price descending') },
    ];
    const filterBody = (
      <>
        <div className="flex items-center justify-between border-b border-[var(--st-border)] pb-3">
          <p className="text-[12px] font-semibold">{t(locale, 'القسم', 'Department')}</p>
          <Link href={href({ category: null })} className="text-[11px] text-[var(--st-primary)] hover:underline">{t(locale, 'الكل', 'All')}</Link>
        </div>
        <nav className="flex flex-col py-2 text-[13px]">
          {categories.map((c) => (
            <Link key={c.id} href={href({ category: c.slug })} className={cx('flex items-center justify-between rounded px-1.5 py-1.5 hover:bg-[var(--st-bg)]', query.category === c.slug && 'font-medium text-[var(--st-primary)]')}>
              <span>{locale === 'ar' ? c.nameAr : c.nameEn}</span>
              <span className="text-[11px] tabular-nums text-[var(--st-muted)]">{countFor(c.id)}</span>
            </Link>
          ))}
        </nav>
        <div className="border-t border-[var(--st-border)] pt-3">
          <p className="mb-2 text-[12px] font-semibold">{t(locale, 'الترتيب', 'Sort')}</p>
          <div className="flex flex-col gap-1.5 text-[12.5px]">
            {sortOptions.map((s) => (
              <Link key={s.value} href={href({ sort: s.value })} className={cx('rounded px-1.5 py-1 hover:bg-[var(--st-bg)]', (query.sort ?? 'newest') === s.value && 'font-medium text-[var(--st-primary)]')}>
                {s.label}
              </Link>
            ))}
          </div>
        </div>
      </>
    );
    return (
      <div className="mx-auto max-w-7xl px-4 py-6">
        <nav className="mb-4 flex items-center gap-2 text-[11.5px] text-[var(--st-muted)]">
          <Link href={base} className="hover:text-[var(--st-primary)]">{t(locale, 'الرئيسية', 'Home')}</Link>
          <ChevronRight className="size-3 rtl:rotate-180" />
          <span className="text-[var(--st-fg)]">{title}</span>
        </nav>
        <div className="grid gap-6 lg:grid-cols-[232px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-[148px] rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-4">{filterBody}</div>
          </aside>
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-4 py-3">
              <h1 className="text-lg font-semibold">{title}</h1>
              <span className="text-[11.5px] text-[var(--st-muted)]">{t(locale, `${meta.total} منتج`, `${meta.total} products`)}</span>
              {subtitle ? <span className="hidden text-[11.5px] text-[var(--st-muted)] md:block">· {subtitle}</span> : null}
              <div className="ms-auto flex items-center gap-2">
                <button type="button" onClick={() => setFilters(true)} className="inline-flex h-9 items-center rounded-[var(--st-radius)] border border-[var(--st-border)] px-3 text-[12px] lg:hidden">
                  {t(locale, 'تصفية', 'Filter')}
                </button>
                <label className="flex items-center gap-2 text-[12px] text-[var(--st-muted)]">
                  <span className="hidden sm:inline">{t(locale, 'ترتيب', 'Sort')}</span>
                  <select
                    value={query.sort ?? 'newest'}
                    onChange={(e) => {
                      window.location.href = href({ sort: e.target.value });
                    }}
                    className="h-9 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-2 text-[12px] text-[var(--st-fg)]"
                  >
                    {sortOptions.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </label>
                <div className="hidden items-center rounded-[var(--st-radius)] border border-[var(--st-border)] sm:flex">
                  <button type="button" onClick={() => setView('grid')} aria-label={t(locale, 'شبكة', 'Grid')} className={cx('grid size-9 place-items-center', view === 'grid' && 'bg-[var(--st-band)] text-[var(--st-primary)]')}>
                    <Grid2X2 className="size-4" />
                  </button>
                  <button type="button" onClick={() => setView('list')} aria-label={t(locale, 'قائمة', 'List')} className={cx('grid size-9 place-items-center', view === 'list' && 'bg-[var(--st-band)] text-[var(--st-primary)]')}>
                    <List className="size-4" />
                  </button>
                </div>
              </div>
            </div>

            {products.length === 0 ? (
              <div className="rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-6 py-16 text-center text-sm text-[var(--st-muted)]">
                {t(locale, 'لا توجد منتجات مطابقة.', 'No products match this view.')}
              </div>
            ) : view === 'grid' ? (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {products.map((p) => (
                  <market.ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {products.map((p) => {
                  const { current, original } = effectivePrice(p);
                  const pct = discountPct(p);
                  return (
                    <article key={p.id} className="flex gap-4 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3">
                      <Link href={bestProductHref(base, p)} className="w-28 shrink-0 overflow-hidden border border-[var(--st-border)] bg-[var(--st-bg)]">
                        <ThemedImage src={p.images[0]} alt={pName(p, locale)} className="aspect-square w-full" sizes="112px" />
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <Link href={bestProductHref(base, p)} className="text-[14px] font-medium hover:text-[var(--st-primary)]">{pName(p, locale)}</Link>
                        <p className="mt-0.5 text-[11px] text-[var(--st-muted)]">
                          {p.sku ? `SKU ${p.sku}` : t(locale, 'منتج', 'Product')} · {p.stock > 0 ? t(locale, `متوفر ${p.stock}`, `${p.stock} in stock`) : t(locale, 'نفد', 'Out of stock')}
                        </p>
                        <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
                          <span className="text-[15px] font-semibold tabular-nums">{money(current, store.currency, locale)}</span>
                          {original ? <span className="text-[11.5px] text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</span> : null}
                          {pct ? <span className="rounded-[2px] bg-[var(--st-accent)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--st-accent-fg)]">−{pct}%</span> : null}
                          <div className="ms-auto flex items-center gap-2">
                            <QuickViewButton slug={store.slug} locale={locale} product={p} base={base} currency={store.currency} className="h-8 rounded-[var(--st-radius)] border border-[var(--st-border)] px-3 text-[11.5px]" />
                            {p.stock > 0 ? (
                              <AddToCartButton slug={store.slug} productId={p.id} label={t(locale, 'أضف للسلة', 'Add to cart')} className="h-8 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-3 text-[11.5px] font-medium text-[var(--st-primary-fg)]" />
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {meta.totalPages > 1 ? (
              <div className="mt-8 flex items-center justify-center gap-2 text-[12px]">
                {meta.hasPrev ? (
                  <Link href={href({ page: meta.page - 1 })} className="grid h-9 min-w-9 place-items-center rounded-[var(--st-radius)] border border-[var(--st-border)] px-2 hover:border-[var(--st-primary)]">
                    {t(locale, 'السابق', 'Prev')}
                  </Link>
                ) : null}
                {Array.from({ length: Math.min(5, meta.totalPages) }, (_, i) => {
                  const page = Math.max(1, Math.min(meta.totalPages - 4, meta.page - 2)) + i;
                  if (page > meta.totalPages) return null;
                  return (
                    <Link key={page} href={href({ page })} className={cx('grid size-9 place-items-center rounded-[var(--st-radius)] border', page === meta.page ? 'border-[var(--st-primary)] bg-[var(--st-primary)] text-[var(--st-primary-fg)]' : 'border-[var(--st-border)] hover:border-[var(--st-primary)]')}>
                      {page}
                    </Link>
                  );
                })}
                {meta.hasNext ? (
                  <Link href={href({ page: meta.page + 1 })} className="grid h-9 min-w-9 place-items-center rounded-[var(--st-radius)] border border-[var(--st-border)] px-2 hover:border-[var(--st-primary)]">
                    {t(locale, 'التالي', 'Next')}
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {filters ? (
          <div className="fixed inset-0 z-50 flex items-end lg:hidden">
            <button type="button" aria-label={t(locale, 'إغلاق', 'Close')} onClick={() => setFilters(false)} className="absolute inset-0 bg-black/35" />
            <div className="st-pop relative max-h-[82vh] w-full overflow-y-auto rounded-t-[12px] border border-[var(--st-border)] bg-[var(--st-card)] p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">{t(locale, 'تصفية النتائج', 'Filter results')}</h2>
                <button type="button" onClick={() => setFilters(false)} className="grid size-8 place-items-center rounded-full border border-[var(--st-border)]" aria-label={t(locale, 'إغلاق', 'Close')}>
                  <X className="size-4" />
                </button>
              </div>
              {filterBody}
            </div>
          </div>
        ) : null}
      </div>
    );
  },

  ProductPage({ store, locale, base, categories, product, variants, related, categoryName, categorySlug }) {
    const [image, setImage] = useState(0);
    const [tab, setTab] = useState<'overview' | 'specs' | 'shipping' | 'reviews'>('overview');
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
    const gallery = product.images.length > 0 ? product.images : [''];
    return (
      <div className="mx-auto max-w-7xl px-4 pb-16">
        <nav className="flex flex-wrap items-center gap-1.5 py-4 text-[11.5px] text-[var(--st-muted)]">
          <Link href={base} className="hover:text-[var(--st-primary)]">{t(locale, 'الرئيسية', 'Home')}</Link>
          <ChevronRight className="size-3 rtl:rotate-180" />
          {categoryName && categorySlug ? (
            <>
              <Link href={`${base}/c/${categorySlug}`} className="hover:text-[var(--st-primary)]">{categoryName}</Link>
              <ChevronRight className="size-3 rtl:rotate-180" />
            </>
          ) : null}
          <span className="text-[var(--st-fg)]">{name}</span>
        </nav>

        <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
          <div className="rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3">
            <div className="overflow-hidden border border-[var(--st-border)] bg-[var(--st-bg)]">
              <ThemedImage src={gallery[image]} alt={name} className="aspect-[4/3] w-full" sizes="(max-width: 1024px) 100vw, 55vw" priority />
            </div>
            {gallery.length > 1 ? (
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {gallery.map((src, i) => (
                  <button key={src + i} type="button" onClick={() => setImage(i)} aria-pressed={i === image} className={cx('w-20 shrink-0 overflow-hidden border', i === image ? 'border-[var(--st-primary)]' : 'border-[var(--st-border)]')}>
                    <ThemedImage src={src} alt={`${name} ${i + 1}`} className="aspect-square w-full" sizes="80px" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="space-y-4 lg:sticky lg:top-[152px] lg:self-start">
            <div className="rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-5">
              <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-medium">
                <span className="rounded-[2px] bg-[color-mix(in_srgb,var(--st-primary)_10%,transparent)] px-1.5 py-0.5 text-[var(--st-primary)]">
                  {t(locale, 'ضمان سنة', '1-year warranty')}
                </span>
                <span className={cx('rounded-[2px] px-1.5 py-0.5', product.stock > 0 ? 'bg-[color-mix(in_srgb,#2f7d4f_12%,transparent)] text-[#2f7d4f]' : 'bg-[var(--st-band)] text-[var(--st-muted)]')}>
                  {product.stock > 0 ? t(locale, `متوفر · ${product.stock} بالمخزون`, `In stock · ${product.stock}`) : t(locale, 'نفد المخزون', 'Out of stock')}
                </span>
                {product.sku ? <span className="text-[var(--st-muted)]">SKU {product.sku}</span> : null}
              </div>
              <h1 className="mt-3 text-2xl font-semibold leading-snug">{name}</h1>
              <div className="mt-4">
                <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} />
              </div>
              <ul className="mt-5 space-y-2 border-t border-[var(--st-border)] pt-4 text-[12px] text-[var(--st-muted)]">
                <li className="flex items-center gap-2"><Truck className="size-4 text-[var(--st-primary)]" /> {t(locale, 'توصيل خلال 2–5 أيام عمل', 'Delivery in 2–5 business days')}</li>
                <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-[var(--st-primary)]" /> {t(locale, 'ضمان سنة على الأجهزة والأدوات', '1-year warranty on devices and tools')}</li>
              </ul>
            </div>
          </div>
        </div>

        <section className="mt-6 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)]">
          <div className="flex overflow-x-auto border-b border-[var(--st-border)] px-4">
            {([
              ['overview', t(locale, 'نظرة عامة', 'Overview')],
              ['specs', t(locale, 'المواصفات', 'Specifications')],
              ['shipping', t(locale, 'الشحن والإرجاع', 'Shipping & returns')],
              ['reviews', t(locale, 'التقييمات', 'Reviews')],
            ] as const).map(([key, label]) => (
              <button key={key} type="button" onClick={() => setTab(key)} className={cx('whitespace-nowrap border-b-2 px-4 py-3 text-[12.5px] font-medium', tab === key ? 'border-[var(--st-primary)] text-[var(--st-fg)]' : 'border-transparent text-[var(--st-muted)]')}>
                {label}
              </button>
            ))}
          </div>
          <div className="p-5 text-sm leading-7 text-[var(--st-muted)]">
            {tab === 'overview' ? (
              <p className="whitespace-pre-line">{description ?? t(locale, 'منتج مختار بعناية من تشكيلة المتجر.', 'A considered pick from the store catalogue.')}</p>
            ) : null}
            {tab === 'specs' ? (
              <table className="w-full max-w-xl text-[13px]">
                <tbody className="divide-y divide-[var(--st-border)]">
                  {[
                    [t(locale, 'رمز المنتج', 'SKU'), product.sku ?? '—'],
                    [t(locale, 'التوفر', 'Availability'), product.stock > 0 ? t(locale, `${product.stock} قطعة`, `${product.stock} units`) : t(locale, 'نفد', 'Out of stock')],
                    [t(locale, 'القسم', 'Department'), categoryName ?? '—'],
                    [t(locale, 'الخيارات', 'Options'), variants.length > 0 ? variants.map((v) => (locale === 'ar' ? v.nameAr : v.nameEn)).join(' · ') : t(locale, 'قياسي', 'Standard')],
                  ].map(([k, v]) => (
                    <tr key={k}>
                      <th className="w-40 py-2.5 text-start font-medium text-[var(--st-fg)]">{k}</th>
                      <td className="py-2.5">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
            {tab === 'shipping' ? <DeliveryInfo locale={locale} /> : null}
            {tab === 'reviews' ? (
              <div className="flex flex-col items-start gap-2 py-6">
                <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--st-fg)]">
                  <Star className="size-4 text-[var(--st-accent)]" /> {t(locale, 'لا تقييمات بعد', 'No reviews yet')}
                </p>
                <p className="text-[12.5px]">{t(locale, 'كن أول من يشارك تجربته بعد استلام الطلب.', 'Be the first to share your experience after delivery.')}</p>
              </div>
            ) : null}
          </div>
        </section>

        {related.length > 0 ? (
          <section className="mt-10">
            <h2 className="mb-4 text-lg font-semibold">{t(locale, 'قارن مع منتجات مشابهة', 'Compare with similar')}</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {related.slice(0, 3).map((p) => (
                <Link key={p.id} href={bestProductHref(base, p)} className="flex items-center gap-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3 hover:border-[var(--st-primary)]">
                  <ThemedImage src={p.images[0]} alt={pName(p, locale)} className="size-16 shrink-0 border border-[var(--st-border)]" sizes="64px" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{pName(p, locale)}</span>
                    <span className="mt-0.5 block text-[12px] tabular-nums text-[var(--st-muted)]">{money(effectivePrice(p).current, store.currency, locale)}</span>
                    <span className={cx('mt-1 inline-block rounded-[2px] px-1.5 py-0.5 text-[10px]', p.stock > 0 ? 'bg-[color-mix(in_srgb,#2f7d4f_12%,transparent)] text-[#2f7d4f]' : 'bg-[var(--st-band)] text-[var(--st-muted)]')}>
                      {p.stock > 0 ? t(locale, 'متوفر', 'In stock') : t(locale, 'نفد', 'Out')}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {related.length > 0 ? (
          <section className="mt-10">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--st-border)] pb-3">
              <h2 className="text-lg font-semibold">{t(locale, 'منتجات ذات صلة', 'Related products')}</h2>
              <Link href={`${base}/products`} className="text-[12px] font-medium text-[var(--st-primary)] hover:underline">{t(locale, 'عرض الكل', 'View all')}</Link>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {related.map((p) => (
                <market.ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    );
  },

  Footer({ store, locale, base, categories, pages }) {
    return (
      <footer className="mt-10 border-t border-[var(--st-border)] bg-[var(--st-card)]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-[12.5px] md:grid-cols-4">
          <div>
            <p className="text-[15px] font-semibold">{store.name}</p>
            <p className="mt-2 leading-6 text-[var(--st-muted)]">
              {t(locale, 'كل ما تحتاجه للمنزل والعمل، بأسعار واضحة وتوصيل موثوق.', 'Everything for home and work, with clear pricing and dependable delivery.')}
            </p>
            <div className="mt-4 flex items-center gap-2 text-[10px] font-semibold text-[var(--st-muted)]">
              {['VISA', 'MC', 'COD'].map((tag) => (
                <span key={tag} className="rounded-[2px] border border-[var(--st-border)] px-1.5 py-1">{tag}</span>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--st-muted)]">{t(locale, 'الأقسام', 'Departments')}</p>
            <ul className="space-y-2">
              <li><Link href={`${base}/products`} className="hover:text-[var(--st-primary)]">{t(locale, 'كل المنتجات', 'All products')}</Link></li>
              {categories.slice(0, 3).map((c) => (
                <li key={c.id}><Link href={`${base}/c/${c.slug}`} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? c.nameAr : c.nameEn}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--st-muted)]">{t(locale, 'المساعدة', 'Support')}</p>
            <ul className="space-y-2">
              {pages.map((p) => (
                <li key={p.slug}><Link href={`${base}/page/${p.slug}`} className="hover:text-[var(--st-primary)]">{p.title}</Link></li>
              ))}
              <li><Link href={`${base}/account`} className="hover:text-[var(--st-primary)]">{t(locale, 'تتبع طلبي', 'Track my order')}</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--st-muted)]">{t(locale, 'تواصل', 'Contact')}</p>
            <ul className="space-y-2 text-[var(--st-muted)]">
              {store.contactPhone ? <li dir="ltr" className="text-start">{store.contactPhone}</li> : null}
              {store.contactEmail ? <li dir="ltr" className="text-start">{store.contactEmail}</li> : null}
            </ul>
            <LanguageSwitch locale={locale} className="mt-4 inline-block text-[var(--st-muted)] hover:text-[var(--st-primary)]" />
          </div>
        </div>
        <div className="border-t border-[var(--st-border)] py-3 text-center text-[11px] text-[var(--st-muted)]">
          © {new Date().getFullYear()} {store.name} · {t(locale, 'جميع الحقوق محفوظة', 'All rights reserved')}
        </div>
      </footer>
    );
  },
};

export default market;
