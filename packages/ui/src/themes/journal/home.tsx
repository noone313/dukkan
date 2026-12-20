// FIX: journal modular architecture - extracted home sections (Hero, CategoryStrip, ProductCard, ProductGridSection, Home)
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type {
  StoreView,
  ThemeBaseProps,
  ThemeGridSectionProps,
  ThemeHomeProps,
  ThemeProductCardProps,
} from '../types';
import {
  Reveal,
  ThemedImage,
  bestProductHref,
  cx,
  effectivePrice,
  money,
  pName,
} from '../shared';
import { ThemeButton, ThemeInput } from '../../primitives';
import { journalAppearanceSchema } from './schema';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

// FIX: read journal themeOptions (layoutStyle, showAuthorByline, featuredHero) with safe defaults
export function journalOptions(store: StoreView) {
  const parsed = journalAppearanceSchema.safeParse(store.themeOptions?.journal ?? {});
  return parsed.success ? parsed.data : journalAppearanceSchema.parse({});
}

export function Hero({ store, locale, base }: ThemeBaseProps) {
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
}

export function CategoryStrip({ locale, base, categories }: ThemeBaseProps) {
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
}

export function ProductCard({ store, locale, base, product }: ThemeProductCardProps) {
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
}

export function ProductGridSection({ store, locale, base, categories, products, title, viewAllHref }: ThemeGridSectionProps) {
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
            <ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function Home({ store, locale, base, categories, sections, featured, latest, viewAllHref }: ThemeHomeProps) {
  const [subscribed, setSubscribed] = useState(false);
  const picks = featured.length > 0 ? featured : latest;
  const more = latest.length > 0 ? latest : featured;
  const chapters = categories.slice(0, 2);
  const opts = journalOptions(store);
  return (
    <div className="pb-20" data-testid="journal-home" data-featured-hero={opts.featuredHero}>
      {sections.includes('hero') ? <Hero store={store} locale={locale} base={base} categories={categories} /> : null}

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
        opts.featuredHero === 'off' ? (
          /* FIX: featuredHero option - plain grid instead of the large editorial lead pick */
          <section className="mx-auto max-w-6xl px-4 py-16" data-testid="journal-featured-grid">
            <div className="mb-10 flex items-end justify-between gap-6">
              <div>
                <p className="mb-3 text-[10px] tracking-[0.32em] uppercase text-[var(--st-muted)]">{t(locale, 'من دفتر المحرر', "Editor's picks")}</p>
                <h2 className="font-[family-name:var(--st-font-display)] text-4xl md:text-5xl">{t(locale, 'مختارات هذا العدد', 'Picks from this issue')}</h2>
              </div>
              <Link href={viewAllHref} className="st-underline text-[10.5px] tracking-[0.24em] uppercase text-[var(--st-muted)]">{t(locale, 'الكل', 'All')}</Link>
            </div>
            <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2">
              {picks.slice(0, 4).map((p, i) => (
                <Reveal key={p.id} delay={(i % 2) * 100} className={i % 2 === 1 ? 'sm:mt-14' : ''}>
                  <ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
                </Reveal>
              ))}
            </div>
          </section>
        ) : (
          <section className="mx-auto max-w-6xl px-4 py-16" data-testid="journal-featured-lead">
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
        )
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
                <ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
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
              <ThemeInput bare required type="email" placeholder={t(locale, 'بريدك الإلكتروني', 'Your email address')} className="w-full bg-transparent py-2 text-sm outline-none placeholder:opacity-50" dir="ltr" />
              <ThemeButton bare type="submit" className="shrink-0 text-[10.5px] tracking-[0.24em] uppercase text-[var(--st-fg)] hover:text-[var(--st-accent)]">
                {t(locale, 'اشترك', 'Subscribe')}
              </ThemeButton>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
