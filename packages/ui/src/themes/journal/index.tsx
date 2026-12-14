'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import type { ThemeDefinition } from '../types';
import {
  AddToCartButton,
  CartTrigger,
  DeliveryInfo,
  LanguageSwitch,
  PurchasePanel,
  Reveal,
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

const journal: ThemeDefinition = {
  id: 'journal',
  name: 'Journal',
  tagline: {
    ar: 'متجر يُروى كقصة، بتايبوغرافيا تحريرية',
    en: 'A story-led storefront with editorial typography',
  },
  tokens: {
    bg: '#f6f2e9',
    card: '#fbf8f1',
    fg: '#26251f',
    muted: '#6b665a',
    border: '#e0d9cb',
    primary: '#343d33',
    primaryFg: '#f6f2e9',
    accent: '#7c4034',
    accentFg: '#fbf4ef',
    radius: '10px',
    shadow: '0 26px 60px -40px rgba(38, 37, 31, 0.45)',
    band: '#efe9dc',
  },
  fonts: {
    displayAr: 'var(--font-readex)',
    displayEn: 'var(--font-playfair)',
    ar: ['readex', 'alexandria', 'notoNaskh', 'amiri'],
    en: ['inter', 'manrope', 'dmSans'],
  },
  palette: {
    primary: ['#343d33', '#283025', '#49543f', '#5e5a4c'],
    accent: ['#7c4034', '#8c4a3c', '#633027', '#5e6a4f'],
  },

  AnnouncementBar({ store, locale }) {
    const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
    if (!text) return null;
    return (
      <div className="border-b border-[var(--st-border)] bg-[var(--st-bg)] px-4 py-2 text-center font-[family-name:var(--st-font-display)] text-[12.5px] italic text-[var(--st-muted)]">
        {text}
      </div>
    );
  },

  Header({ store, locale, base, categories, pages }) {
    const [menu, setMenu] = useState(false);
    return (
      <>
        <header className="border-b border-[var(--st-border)] bg-[var(--st-bg)]">
          <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-5">
            <button type="button" onClick={() => setMenu(true)} className="inline-flex w-fit items-center gap-2 text-[11px] tracking-[0.22em] uppercase text-[var(--st-fg)]" aria-label={t(locale, 'القائمة', 'Menu')}>
              <Menu className="size-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">{t(locale, 'القائمة', 'Menu')}</span>
            </button>
            <Link href={base} className="text-center">
              <span className="block font-[family-name:var(--st-font-display)] text-2xl leading-none tracking-tight md:text-3xl">
                {store.name}
              </span>
              <span className="mt-1 block text-[8.5px] tracking-[0.42em] uppercase text-[var(--st-muted)]">
                {t(locale, 'دفتر الدار', 'The house journal')}
              </span>
            </Link>
            <div className="flex items-center justify-end gap-5">
              <LanguageSwitch locale={locale} className="hidden text-[10px] tracking-[0.2em] uppercase text-[var(--st-muted)] hover:text-[var(--st-fg)] sm:block" />
              <CartTrigger slug={store.slug} iconClassName="block size-[18px]" />
            </div>
          </div>
        </header>

        {menu ? (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--st-bg)]">
            <div className="mx-auto max-w-5xl px-6 py-8">
              <div className="flex items-center justify-between border-b border-[var(--st-border)] pb-5">
                <span className="font-[family-name:var(--st-font-display)] text-xl">{store.name}</span>
                <button type="button" onClick={() => setMenu(false)} className="grid size-10 place-items-center rounded-full border border-[var(--st-border)]" aria-label={t(locale, 'إغلاق', 'Close')}>
                  <X className="size-4" strokeWidth={1.5} />
                </button>
              </div>
              <div className="grid gap-12 py-10 md:grid-cols-[1.4fr_1fr]">
                <nav className="flex flex-col">
                  <Link href={`${base}/products`} onClick={() => setMenu(false)} className="group border-b border-[var(--st-border)] py-4 font-[family-name:var(--st-font-display)] text-4xl leading-tight transition-colors hover:text-[var(--st-accent)] md:text-5xl">
                    {t(locale, 'كل المختارات', 'All picks')}
                  </Link>
                  {categories.map((c) => (
                    <Link key={c.id} href={`${base}/c/${c.slug}`} onClick={() => setMenu(false)} className="border-b border-[var(--st-border)] py-4 font-[family-name:var(--st-font-display)] text-4xl leading-tight transition-colors hover:text-[var(--st-accent)] md:text-5xl">
                      {locale === 'ar' ? c.nameAr : c.nameEn}
                    </Link>
                  ))}
                </nav>
                <div className="space-y-8">
                  <SearchBox
                    slug={store.slug}
                    base={base}
                    locale={locale}
                    currency={store.currency}
                    inputClassName="text-lg"
                    placeholder={t(locale, 'ابحث في الدفتر…', 'Search the journal…')}
                  />
                  <div className="space-y-2 text-[13px] text-[var(--st-muted)]">
                    <Link href={`${base}/account`} onClick={() => setMenu(false)} className="block hover:text-[var(--st-fg)]">{t(locale, 'حسابي', 'My account')}</Link>
                    {pages.slice(0, 3).map((p) => (
                      <Link key={p.slug} href={`${base}/page/${p.slug}`} onClick={() => setMenu(false)} className="block hover:text-[var(--st-fg)]">{p.title}</Link>
                    ))}
                    <LanguageSwitch locale={locale} className="inline-block pt-3 hover:text-[var(--st-fg)]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </>
    );
  },

  Hero({ store, locale, base }) {
    return (
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-16 md:grid-cols-[1.3fr_0.7fr] md:pb-24 md:pt-24">
        <Reveal>
          <p className="mb-6 text-[10px] tracking-[0.34em] uppercase text-[var(--st-muted)]">
            {t(locale, 'العدد الأول — حكاية الدار', 'Issue one — the house story')}
          </p>
          <h1 className="font-[family-name:var(--st-font-display)] text-5xl leading-[1.08] text-balance md:text-7xl">
            {locale === 'ar' ? store.heroTitleAr : store.heroTitleEn}
          </h1>
          <p className="mt-7 max-w-lg text-[15.5px] leading-8 text-[var(--st-muted)]">
            {locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn}
          </p>
          <Link href={`${base}/products`} className="st-underline mt-9 inline-flex items-center gap-2 text-[11px] tracking-[0.26em] uppercase">
            {t(locale, 'اقرأ واختر', 'Read & choose')}
            <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={1.4} />
          </Link>
        </Reveal>
        <Reveal delay={140} className="relative">
          <div className="absolute -inset-3 border border-[var(--st-border)]" aria-hidden />
          <ThemedImage src={store.heroImageUrl} alt={store.name} className="aspect-[3/4] w-full" sizes="(max-width: 768px) 100vw, 30vw" priority />
          <p className="mt-4 text-center text-[10px] tracking-[0.24em] uppercase text-[var(--st-muted)]">
            {t(locale, 'من أرشيف الدار', 'From the house archive')}
          </p>
        </Reveal>
      </section>
    );
  },

  CategoryStrip({ locale, base, categories }) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-wrap justify-center gap-x-10 gap-y-4 border-y border-[var(--st-border)] py-6">
          {categories.map((c) => (
            <Link key={c.id} href={`${base}/c/${c.slug}`} className="text-[11px] tracking-[0.26em] uppercase text-[var(--st-muted)] hover:text-[var(--st-fg)]">
              {locale === 'ar' ? c.nameAr : c.nameEn}
            </Link>
          ))}
        </div>
      </section>
    );
  },

  ProductCard({ store, locale, base, product }) {
    return (
      <article className="group">
        <Link href={bestProductHref(base, product)} className="block overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-band)]">
          <ThemedImage src={product.images[0]} alt={pName(product, locale)} className="aspect-[4/5] w-full" sizes="(max-width: 768px) 100vw, 33vw" imgClassName="transition-transform duration-[1100ms] group-hover:scale-[1.025]" />
        </Link>
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <Link href={bestProductHref(base, product)} className="font-[family-name:var(--st-font-display)] text-xl leading-snug hover:text-[var(--st-accent)]">
            {pName(product, locale)}
          </Link>
          <span className="shrink-0 text-[12.5px] tabular-nums text-[var(--st-muted)]">{money(effectivePrice(product).current, store.currency, locale)}</span>
        </div>
      </article>
    );
  },

  ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }) {
    if (!products.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-10 flex items-end justify-between gap-6 border-b border-[var(--st-border)] pb-6">
          <h2 className="font-[family-name:var(--st-font-display)] text-3xl md:text-4xl">{title}</h2>
          {viewAllHref ? (
            <Link href={viewAllHref} className="st-underline text-[10.5px] tracking-[0.24em] uppercase text-[var(--st-muted)]">{t(locale, 'الأرشيف', 'The archive')}</Link>
          ) : null}
        </div>
        <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2">
          {products.slice(0, 4).map((p, i) => (
            <Reveal key={p.id} delay={(i % 2) * 100} className={i % 2 === 1 ? 'sm:mt-14' : ''}>
              <journal.ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
            </Reveal>
          ))}
        </div>
      </section>
    );
  },

  Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }) {
    const [subscribed, setSubscribed] = useState(false);
    const picks = featured.length > 0 ? featured : latest;
    const more = latest.length > 0 ? latest : featured;
    const chapters = categories.slice(0, 2);
    return (
      <div className="pb-20">
        {sections.includes('hero') ? <journal.Hero store={store} locale={locale} base={base} categories={categories} /> : null}

        {sections.includes('categories') ? (
          <div className="mx-auto max-w-6xl px-4">
            {chapters.map((c, i) => (
              <section key={c.id} className="grid items-center gap-8 border-t border-[var(--st-border)] py-14 md:grid-cols-2 md:gap-14">
                <Reveal className={cx('overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-band)]', i % 2 === 1 && 'md:order-2')}>
                  <ThemedImage
                    src={c.imageUrl ?? store.heroImageUrl}
                    alt={locale === 'ar' ? c.nameAr : c.nameEn}
                    className="aspect-[4/3] w-full"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                </Reveal>
                <Reveal delay={120} className="max-w-lg">
                  <p className="mb-4 text-[10px] tracking-[0.32em] uppercase text-[var(--st-muted)]">
                    {t(locale, `الفصل ${i + 1} — ${i === 0 ? 'الحكاية' : 'الصناعة'}`, `Chapter ${i + 1} — ${i === 0 ? 'The story' : 'The making'}`)}
                  </p>
                  <h2 className="font-[family-name:var(--st-font-display)] text-4xl leading-tight">{locale === 'ar' ? c.nameAr : c.nameEn}</h2>
                  <p className="mt-5 text-[15px] leading-8 text-[var(--st-muted)]">
                    {i === 0
                      ? t(locale, 'بدأت الدار في مطبخ صغير، بوصفات عائلية وشغف بالتفاصيل. كل قطعة تُصنع على دفعات صغيرة لتصل إليك كما تركت الورشة.', 'The house began in a small kitchen, with family recipes and an obsession with detail. Everything is made in small batches and reaches you exactly as it left the studio.')
                      : t(locale, 'نختار المواد الخام بأنفسنا، ونعيد تعبئة كل شيء قابل لإعادة الاستخدام. العملية أبطأ، لكنها الطريقة الوحيدة التي نعرفها.', 'We source the raw materials ourselves and refill everything that can be reused. The process is slower — it is also the only way we know.')}
                  </p>
                  <Link href={`${base}/c/${c.slug}`} className="st-underline mt-7 inline-flex items-center gap-2 text-[10.5px] tracking-[0.26em] uppercase">
                    {t(locale, 'تصفح الباب', 'Browse the chapter')}
                    <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={1.4} />
                  </Link>
                </Reveal>
              </section>
            ))}
            <blockquote className="border-y border-[var(--st-border)] py-16 text-center">
              <p className="mx-auto max-w-2xl font-[family-name:var(--st-font-display)] text-2xl leading-relaxed italic md:text-3xl">
                {t(locale, '«رائحة تُذكّرني ببيت جدتي في الصباح — لم أجد مثلها في أي مكان.»', '“A scent that takes me back to my grandmother’s house in the morning — I haven’t found its like anywhere else.”')}
              </p>
              <footer className="mt-6 text-[10px] tracking-[0.28em] uppercase text-[var(--st-muted)]">
                {t(locale, 'سارة م. — بغداد', 'Sara M. — Baghdad')}
              </footer>
            </blockquote>
          </div>
        ) : null}

        {sections.includes('featured') && picks.length > 0 ? (
          <section className="mx-auto max-w-6xl px-4 py-16">
            <div className="mb-10 flex items-end justify-between gap-6">
              <div>
                <p className="mb-3 text-[10px] tracking-[0.32em] uppercase text-[var(--st-muted)]">{t(locale, 'من دفتر المحرر', "Editor's picks")}</p>
                <h2 className="font-[family-name:var(--st-font-display)] text-4xl md:text-5xl">{t(locale, 'مختارات هذا العدد', 'Picks from this issue')}</h2>
              </div>
              <Link href={viewAllHref} className="st-underline text-[10.5px] tracking-[0.24em] uppercase text-[var(--st-muted)]">{t(locale, 'الكل', 'All')}</Link>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Link href={bestProductHref(base, picks[0]!)} className="group md:row-span-2">
                <div className="overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-band)]">
                  <ThemedImage src={picks[0]!.images[0]} alt={pName(picks[0]!, locale)} className="aspect-[4/5] w-full" sizes="(max-width: 768px) 100vw, 50vw" imgClassName="transition-transform duration-[1200ms] group-hover:scale-[1.02]" />
                </div>
                <div className="mt-4">
                  <p className="text-[10px] tracking-[0.26em] uppercase text-[var(--st-muted)]">{t(locale, 'الاختيار الأول', 'The first pick')}</p>
                  <p className="mt-2 font-[family-name:var(--st-font-display)] text-2xl">{pName(picks[0]!, locale)}</p>
                  <p className="mt-1 text-[13px] text-[var(--st-muted)]">{money(effectivePrice(picks[0]!).current, store.currency, locale)}</p>
                </div>
              </Link>
              {picks.slice(1, 5).map((p) => (
                <Link key={p.id} href={bestProductHref(base, p)} className="group">
                  <div className="overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-band)]">
                    <ThemedImage src={p.images[0]} alt={pName(p, locale)} className="aspect-[16/10] w-full" sizes="(max-width: 768px) 100vw, 50vw" imgClassName="transition-transform duration-[1100ms] group-hover:scale-[1.02]" />
                  </div>
                  <div className="mt-3 flex items-baseline justify-between gap-4">
                    <span className="font-[family-name:var(--st-font-display)] text-lg">{pName(p, locale)}</span>
                    <span className="text-[12px] tabular-nums text-[var(--st-muted)]">{money(effectivePrice(p).current, store.currency, locale)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {sections.includes('newArrivals') && more.length > 0 ? (
          <section className="mx-auto max-w-6xl px-4 pb-4">
            <div className="mb-8 flex items-end justify-between gap-6 border-t border-[var(--st-border)] pt-10">
              <h2 className="font-[family-name:var(--st-font-display)] text-3xl md:text-4xl">{t(locale, 'وصل إلى الرفوف', 'Newly shelved')}</h2>
              <Link href={viewAllHref} className="st-underline text-[10.5px] tracking-[0.24em] uppercase text-[var(--st-muted)]">{t(locale, 'الأرشيف', 'The archive')}</Link>
            </div>
            <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2">
              {more.slice(0, 2).map((p, i) => (
                <Reveal key={p.id} delay={i * 100} className={i % 2 === 1 ? 'sm:mt-16' : ''}>
                  <journal.ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
                </Reveal>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mx-auto mt-16 max-w-6xl px-4">
          <div className="rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-band)] px-6 py-14 text-center md:px-16">
            <p className="text-[10px] tracking-[0.32em] uppercase text-[var(--st-muted)]">{t(locale, 'رسائل الدار', 'Letters from the house')}</p>
            <h2 className="mx-auto mt-4 max-w-xl font-[family-name:var(--st-font-display)] text-3xl leading-tight md:text-4xl">
              {t(locale, 'فصل جديد كل شهر — قصص، وصفات، وإصدارات محدودة.', 'A new chapter each month — stories, recipes, limited releases.')}
            </h2>
            {subscribed ? (
              <p className="mt-8 text-[14px] text-[var(--st-accent)]">{t(locale, 'شكرًا لك — وصلت رسالتك إلى الدفتر.', 'Thank you — your letter reached the journal.')}</p>
            ) : (
              <form
                className="mx-auto mt-8 flex max-w-md items-center gap-3 border-b border-[var(--st-fg)] pb-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setSubscribed(true);
                }}
              >
                <input required type="email" placeholder={t(locale, 'بريدك الإلكتروني', 'Your email address')} className="w-full bg-transparent py-2 text-sm outline-none placeholder:opacity-50" dir="ltr" />
                <button type="submit" className="shrink-0 text-[10.5px] tracking-[0.24em] uppercase text-[var(--st-fg)] hover:text-[var(--st-accent)]">
                  {t(locale, 'اشترك', 'Subscribe')}
                </button>
              </form>
            )}
          </div>
        </section>
      </div>
    );
  },

  Listing({ store, locale, base, categories, products, meta, path, query, title, subtitle }) {
    const sortOptions = [
      { value: 'newest', label: t(locale, 'الأحدث', 'Latest') },
      { value: 'price_asc', label: t(locale, 'السعر تصاعدي', 'Price ↑') },
      { value: 'price_desc', label: t(locale, 'السعر تنازلي', 'Price ↓') },
    ];
    const href = (page: number) => {
      const p = new URLSearchParams();
      if (query.q) p.set('q', query.q);
      if (query.sort) p.set('sort', query.sort);
      if (query.category) p.set('category', query.category);
      if (page > 1) p.set('page', String(page));
      const qs = p.toString();
      return qs ? `${path}?${qs}` : path;
    };
    const sortHref = (sort: string) => {
      const p = new URLSearchParams();
      if (query.q) p.set('q', query.q);
      if (query.category) p.set('category', query.category);
      p.set('sort', sort);
      return `${path}?${p.toString()}`;
    };
    return (
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-12">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[10px] tracking-[0.32em] uppercase text-[var(--st-muted)]">
            {t(locale, `${meta.total} قطعة في الأرشيف`, `${meta.total} pieces in the archive`)}
          </p>
          <h1 className="mt-4 font-[family-name:var(--st-font-display)] text-4xl leading-tight md:text-5xl">{title}</h1>
          <p className="mt-5 text-[15px] leading-8 text-[var(--st-muted)]">
            {t(locale, 'كل قطعة هنا مختارة لسبب: مادة، وصفة، أو حكاية تستحق أن تُروى. خذ وقتك في هذا الفصل.', 'Everything here is chosen for a reason — a material, a recipe, or a story worth telling. Take your time with this chapter.')}
          </p>
          <div className="mt-7 flex items-center justify-center gap-5 text-[10.5px] tracking-[0.22em] uppercase text-[var(--st-muted)]">
            {sortOptions.map((s) => (
              <Link key={s.value} href={sortHref(s.value)} className={cx('hover:text-[var(--st-fg)]', (query.sort ?? 'newest') === s.value && 'text-[var(--st-fg)] underline underline-offset-4')}>
                {s.label}
              </Link>
            ))}
          </div>
        </div>

        {products.length === 0 ? (
          <p className="py-24 text-center text-[15px] text-[var(--st-muted)]">{t(locale, 'لا قطع في هذا الفصل بعد.', 'No pieces in this chapter yet.')}</p>
        ) : (
          <div className="mt-14">
            {products[0] ? (
              <Link href={bestProductHref(base, products[0])} className="group block border-b border-[var(--st-border)] pb-12">
                <div className="overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-band)]">
                  <ThemedImage src={products[0].images[0]} alt={pName(products[0], locale)} className="aspect-[16/9] w-full" sizes="100vw" imgClassName="transition-transform duration-[1400ms] group-hover:scale-[1.015]" />
                </div>
                <div className="mt-6 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
                  <div>
                    <p className="text-[10px] tracking-[0.28em] uppercase text-[var(--st-muted)]">{t(locale, 'القطعة الأولى', 'The opening piece')}</p>
                    <h2 className="mt-2 font-[family-name:var(--st-font-display)] text-4xl leading-tight md:text-5xl">{pName(products[0], locale)}</h2>
                  </div>
                  <p className="text-[14px] tabular-nums text-[var(--st-muted)]">{money(effectivePrice(products[0]).current, store.currency, locale)}</p>
                </div>
              </Link>
            ) : null}
            <div className="grid grid-cols-1 gap-x-6 gap-y-14 pt-12 sm:grid-cols-2">
              {products.slice(1).map((p, i) => (
                <Reveal key={p.id} delay={(i % 2) * 90} className={i % 2 === 1 ? 'sm:mt-14' : ''}>
                  <journal.ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
                </Reveal>
              ))}
            </div>
          </div>
        )}

        {meta.totalPages > 1 ? (
          <div className="mt-16 flex items-center justify-center gap-10 text-[10.5px] tracking-[0.24em] uppercase">
            {meta.hasPrev ? <Link href={href(meta.page - 1)} className="st-underline">{t(locale, 'أعداد سابقة', 'Earlier issues')}</Link> : <span className="opacity-30">{t(locale, 'أعداد سابقة', 'Earlier issues')}</span>}
            <span className="text-[var(--st-muted)]">{meta.page} / {meta.totalPages}</span>
            {meta.hasNext ? <Link href={href(meta.page + 1)} className="st-underline">{t(locale, 'أعداد لاحقة', 'Later issues')}</Link> : <span className="opacity-30">{t(locale, 'أعداد لاحقة', 'Later issues')}</span>}
          </div>
        ) : null}
      </div>
    );
  },

  ProductPage({ store, locale, base, categories, product, variants, related, categoryName }) {
    const [progress, setProgress] = useState(0);
    useEffect(() => {
      trackRecentlyViewed(store.slug, {
        slug: product.slug,
        nameAr: product.nameAr,
        nameEn: product.nameEn,
        price: product.price,
        salePrice: product.salePrice,
        image: product.images[0] ?? null,
      });
      const onScroll = () => {
        const el = document.documentElement;
        const max = el.scrollHeight - el.clientHeight;
        setProgress(max > 0 ? Math.min(1, el.scrollTop / max) : 0);
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => window.removeEventListener('scroll', onScroll);
    }, [store.slug, product]);
    const name = pName(product, locale);
    const description = locale === 'ar' ? product.descriptionAr : product.descriptionEn;
    const faqs = locale === 'ar'
      ? [
          ['كيف أستخدمه؟', 'استخدم كمية صغيرة صباحًا ومساءً، ودلّك بلطف حتى الامتصاص.'],
          ['هل يناسب البشرة الحساسة؟', 'نعم، التركيبة خالية من العطور الاصطناعية والكحول.'],
          ['كم يستغرق التوصيل؟', 'من 2 إلى 5 أيام عمل، مع تغليف هدايا اختياري.'],
          ['هل يمكن الإرجاع؟', 'خلال 14 يومًا إذا كان المنتج مغلقًا وغير مستخدم.'],
        ]
      : [
          ['How do I use it?', 'Use a small amount morning and evening; massage gently until absorbed.'],
          ['Is it suitable for sensitive skin?', 'Yes — the formula is free of synthetic fragrance and alcohol.'],
          ['How long does delivery take?', '2–5 business days, with optional gift wrapping.'],
          ['Can I return it?', 'Within 14 days if the product is sealed and unused.'],
        ];
    return (
      <>
        <div className="fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent" aria-hidden>
          <div className="h-full origin-left bg-[var(--st-accent)] transition-transform duration-150 rtl:origin-right" style={{ transform: `scaleX(${progress})` }} />
        </div>
        <article className="mx-auto max-w-4xl px-4 pb-24 pt-10">
          <nav className="flex flex-wrap items-center justify-center gap-2 text-[10px] tracking-[0.2em] uppercase text-[var(--st-muted)]">
            <Link href={base} className="hover:text-[var(--st-fg)]">{t(locale, 'الرئيسية', 'Home')}</Link>
            <span className="opacity-40">·</span>
            {categoryName ? <span>{categoryName}</span> : null}
            <span className="opacity-40">·</span>
            <span>{t(locale, 'العدد الحالي', 'This issue')}</span>
          </nav>
          <header className="mx-auto mt-8 max-w-2xl text-center">
            <p className="text-[10px] tracking-[0.3em] uppercase text-[var(--st-muted)]">
              {product.sku ? `No. ${product.sku}` : t(locale, 'قطعة من الدفتر', 'From the journal')}
            </p>
            <h1 className="mt-4 font-[family-name:var(--st-font-display)] text-4xl leading-[1.1] text-balance md:text-6xl">{name}</h1>
            {discountPct(product) ? (
              <p className="mt-4 text-[11px] tracking-[0.22em] uppercase text-[var(--st-accent)]">
                {t(locale, 'إصدار محدود', 'Limited release')} · −{discountPct(product)}%
              </p>
            ) : null}
          </header>

          <div className="mt-12 overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-band)]">
            <ThemedImage src={product.images[0]} alt={name} className="aspect-[16/10] w-full" sizes="(max-width: 896px) 100vw, 896px" priority />
          </div>
          <p className="mt-4 text-center text-[10px] tracking-[0.22em] uppercase text-[var(--st-muted)]">
            {t(locale, 'من الاستوديو — بغداد', 'From the studio — Baghdad')}
          </p>

          <div className="mx-auto mt-14 max-w-2xl text-center">
            <p className="font-[family-name:var(--st-font-display)] text-2xl leading-relaxed md:text-[1.7rem]">
              {description ?? t(locale, 'قطعة تُصنع على دفعات صغيرة، بوصفة تحفظها الدار جيلًا بعد جيل.', 'A piece made in small batches, from a recipe the house has kept for generations.')}
            </p>
          </div>

          <div className="mx-auto mt-12 max-w-xl rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-6">
            <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} stickyBar={false} />
          </div>

          <section className="mx-auto mt-16 max-w-2xl">
            <h2 className="text-[11px] tracking-[0.3em] uppercase text-[var(--st-muted)]">{t(locale, 'التفاصيل', 'The details')}</h2>
            <div className="mt-4 whitespace-pre-line text-[15px] leading-8 text-[var(--st-muted)]">
              {description ?? t(locale, 'مواد طبيعية، تعبئة قابلة لإعادة الاستخدام، وتواريخ إنتاج واضحة على كل عبوة.', 'Natural materials, refillable packaging, and clear production dates on every bottle.')}
            </div>
          </section>

          {product.images.length > 1 ? (
            <div className="mx-auto mt-12 grid max-w-2xl grid-cols-2 gap-4">
              {product.images.slice(1, 3).map((src, i) => (
                <ThemedImage key={src + i} src={src} alt={`${name} ${i + 2}`} className="aspect-[3/4] w-full rounded-[var(--st-radius)]" sizes="45vw" />
              ))}
            </div>
          ) : null}

          <section className="mx-auto mt-16 max-w-2xl">
            <h2 className="text-[11px] tracking-[0.3em] uppercase text-[var(--st-muted)]">{t(locale, 'طريقة الاستخدام', 'How to use')}</h2>
            <ol className="mt-4 list-inside list-decimal space-y-2 text-[15px] leading-8 text-[var(--st-muted)]">
              <li>{t(locale, 'ابدأ بكمية صغيرة على بشرة نظيفة.', 'Begin with a small amount on clean skin.')}</li>
              <li>{t(locale, 'دلّك بحركات دائرية لطيفة حتى الامتصاص.', 'Massage in gentle circles until absorbed.')}</li>
              <li>{t(locale, 'أعد الكرّ صباحًا ومساءً.', 'Repeat morning and evening.')}</li>
            </ol>
          </section>

          <section className="mx-auto mt-14 max-w-2xl">
            <DeliveryInfo locale={locale} />
          </section>

          <section className="mx-auto mt-14 max-w-2xl">
            <h2 className="text-[11px] tracking-[0.3em] uppercase text-[var(--st-muted)]">{t(locale, 'أسئلة متكررة', 'Questions')}</h2>
            <div className="mt-3 divide-y divide-[var(--st-border)] border-y border-[var(--st-border)]">
              {faqs.map(([q, a]) => (
                <details key={q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14.5px] font-medium">
                    {q}
                    <span className="text-lg leading-none text-[var(--st-muted)] transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-[13.5px] leading-7 text-[var(--st-muted)]">{a}</p>
                </details>
              ))}
            </div>
          </section>

          {related.length > 0 ? (
            <section className="mt-20">
              <h2 className="border-t border-[var(--st-border)] pt-10 text-center font-[family-name:var(--st-font-display)] text-3xl">
                {t(locale, 'من العدد نفسه', 'From the same issue')}
              </h2>
              <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2">
                {related.slice(0, 2).map((p, i) => (
                  <div key={p.id} className={i % 2 === 1 ? 'sm:mt-14' : ''}>
                    <journal.ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </article>

        <div className="st-sticky-buy fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-bg)_94%,transparent)] px-4 py-3 backdrop-blur md:inset-x-auto md:bottom-6 md:end-6 md:w-[360px] md:rounded-[var(--st-radius)] md:border md:shadow-[var(--st-shadow)]">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--st-muted)]">{t(locale, 'الطلب الآن', 'Order now')}</p>
            <p className="mt-0.5 truncate text-sm font-medium">{money(effectivePrice(product).current, store.currency, locale)}</p>
          </div>
          {product.stock > 0 ? (
            <AddToCartButton
              slug={store.slug}
              productId={product.id}
              label={t(locale, 'أضف إلى السلة', 'Add to cart')}
              className="h-11 shrink-0 rounded-full bg-[var(--st-primary)] px-6 text-[12.5px] font-medium text-[var(--st-primary-fg)]"
            />
          ) : (
            <span className="text-[11px] uppercase tracking-wide text-[var(--st-muted)]">{t(locale, 'نفد', 'Sold out')}</span>
          )}
        </div>
      </>
    );
  },

  Footer({ store, locale, base, categories, pages }) {
    return (
      <footer className="border-t border-[var(--st-border)] bg-[var(--st-bg)]">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="font-[family-name:var(--st-font-display)] text-4xl leading-tight">{store.name}</p>
            <p className="mt-4 max-w-sm text-[14px] leading-7 text-[var(--st-muted)]">
              {t(locale, 'دفتر دار صغيرة: قصص، وصفات، وقطع تُصنع ببطء.', 'The journal of a small house: stories, recipes, and pieces made slowly.')}
            </p>
            <LanguageSwitch locale={locale} className="mt-6 inline-block text-[10px] tracking-[0.24em] uppercase text-[var(--st-muted)] hover:text-[var(--st-fg)]" />
          </div>
          <div>
            <p className="mb-3 text-[10px] tracking-[0.28em] uppercase text-[var(--st-muted)]">{t(locale, 'الفصول', 'Chapters')}</p>
            <ul className="space-y-2 text-[13px] text-[var(--st-muted)]">
              {categories.map((c) => (
                <li key={c.id}><Link href={`${base}/c/${c.slug}`} className="hover:text-[var(--st-fg)]">{locale === 'ar' ? c.nameAr : c.nameEn}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-3 text-[10px] tracking-[0.28em] uppercase text-[var(--st-muted)]">{t(locale, 'الدار', 'The house')}</p>
            <ul className="space-y-2 text-[13px] text-[var(--st-muted)]">
              {pages.map((p) => (
                <li key={p.slug}><Link href={`${base}/page/${p.slug}`} className="hover:text-[var(--st-fg)]">{p.title}</Link></li>
              ))}
              <li><Link href={`${base}/account`} className="hover:text-[var(--st-fg)]">{t(locale, 'حسابي', 'My account')}</Link></li>
              {store.contactEmail ? <li dir="ltr" className="text-start">{store.contactEmail}</li> : null}
            </ul>
          </div>
        </div>
        <div className="border-t border-[var(--st-border)] py-4 text-center text-[10px] tracking-[0.24em] uppercase text-[var(--st-muted)]">
          © {new Date().getFullYear()} {store.name} — {t(locale, 'طُبع بعناية', 'Printed with care')}
        </div>
      </footer>
    );
  },
};

export default journal;
