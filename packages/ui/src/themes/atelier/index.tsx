'use client';

import Link from 'next/link';
import { Menu, User } from 'lucide-react';
import type { ThemeDefinition } from '../types';
import {
  AddToCartButton,
  CartTrigger,
  DeliveryInfo,
  LanguageSwitch,
  PurchasePanel,
  QuickViewButton,
  RecentlyViewed,
  Reveal,
  SearchBox,
  SectionHeading,
  StickyHeader,
  ThemedImage,
  bestProductHref,
  cx,
  discountPct,
  effectivePrice,
  money,
  pName,
  trackRecentlyViewed,
} from '../shared';
import { useEffect } from 'react';

const atelier: ThemeDefinition = {
  id: 'atelier',
  name: 'Atelier',
  tagline: {
    ar: 'بوتيك تحريري بدفء العاج وأخضر الغابة',
    en: 'An editorial boutique in warm ivory and forest green',
  },
  tokens: {
    bg: '#f5f1e8',
    card: '#fbf8f1',
    fg: '#26231d',
    muted: '#6f6858',
    border: '#e3dccd',
    primary: '#2f4f43',
    primaryFg: '#f8f5ec',
    accent: '#a67c52',
    accentFg: '#fbf7ee',
    radius: '2px',
    shadow: '0 24px 60px -32px rgba(47, 63, 51, 0.35)',
    band: '#ede7da',
  },
  fonts: {
    displayAr: 'var(--font-noto-naskh)',
    displayEn: 'var(--font-cormorant)',
    ar: ['notoNaskh', 'alexandria', 'readex', 'plex', 'cairo'],
    en: ['cormorant', 'inter', 'dmSans', 'manrope'],
  },
  palette: {
    primary: ['#2f4f43', '#3e3a32', '#5b4636', '#243b53'],
    accent: ['#a67c52', '#8a6d4b', '#b08968', '#7c6f5a'],
  },

  AnnouncementBar({ store, locale }) {
    const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
    if (!text) return null;
    return (
      <div className="border-b border-[var(--st-border)] bg-[var(--st-band)] px-4 py-2 text-center text-[10.5px] tracking-[0.22em] uppercase text-[var(--st-muted)]">
        {text}
      </div>
    );
  },

  Header({ store, locale, base, categories }) {
    const links = categories.slice(0, 4);
    return (
      <StickyHeader className="group border-b border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-bg)_92%,transparent)] backdrop-blur transition-all group-data-[scrolled=true]:bg-[color-mix(in_srgb,var(--st-bg)_97%,transparent)]">
        <div className="mx-auto grid h-20 max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 transition-all group-data-[scrolled=true]:h-16">
          <nav className="hidden items-center gap-7 text-[11px] tracking-[0.2em] uppercase md:flex">
            {links.slice(0, 2).map((c) => (
              <Link key={c.id} href={`${base}/c/${c.slug}`} className="st-navlink">
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
          </nav>
          <details className="md:hidden">
            <summary className="flex list-none items-center" aria-label="Menu">
              <Menu className="size-5" />
            </summary>
            <nav className="st-pop absolute inset-x-4 top-full z-50 flex flex-col gap-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-5 text-sm">
              {categories.map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`}>
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </Link>
              ))}
              <Link href={`${base}/account`}>{locale === 'ar' ? 'حسابي' : 'Account'}</Link>
              <LanguageSwitch locale={locale} className="text-[var(--st-muted)]" />
            </nav>
          </details>

          <Link href={base} className="flex flex-col items-center gap-1">
            {store.logoUrl ? (
              <ThemedImage src={store.logoUrl} alt={store.name} className="h-9 w-24" sizes="96px" imgClassName="object-contain" />
            ) : null}
            <span className="font-[family-name:var(--st-font-display)] text-xl tracking-[0.14em] uppercase md:text-2xl">
              {store.name}
            </span>
            <span className="hidden text-[9px] tracking-[0.35em] uppercase text-[var(--st-muted)] md:block">
              {locale === 'ar' ? 'بوتيك' : 'Boutique'}
            </span>
          </Link>

          <div className="flex items-center justify-end gap-4">
            <nav className="hidden items-center gap-7 text-[11px] tracking-[0.2em] uppercase md:flex">
              {links.slice(2, 4).map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`} className="st-navlink">
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </Link>
              ))}
            </nav>
            <Link href={`${base}/account`} aria-label="Account" className="hover:text-[var(--st-primary)]">
              <User className="size-[18px] stroke-[1.4]" />
            </Link>
            <CartTrigger slug={store.slug} iconClassName="block size-[18px]" />
          </div>
        </div>
      </StickyHeader>
    );
  },

  Hero({ store, locale, base }) {
    const title = locale === 'ar' ? store.heroTitleAr : store.heroTitleEn;
    const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
    return (
      <section className="overflow-hidden px-5 pt-10 pb-16 md:pt-16">
        <div className="mx-auto grid max-w-6xl items-center gap-8 md:grid-cols-12">
          <Reveal className="relative z-10 md:col-span-5 md:col-start-1 md:pe-10">
            <p className="mb-5 flex items-center gap-3 text-[10.5px] tracking-[0.32em] uppercase text-[var(--st-accent)]">
              <span className="h-px w-8 bg-[var(--st-accent)]" />
              {locale === 'ar' ? 'مجموعة مختارة' : 'The curated collection'}
            </p>
            <div className="border-y border-[var(--st-border)] py-8 md:bg-[color-mix(in_srgb,var(--st-bg)_86%,transparent)] md:py-10 md:ps-8">
              <h1 className="font-[family-name:var(--st-font-display)] text-4xl leading-[1.15] tracking-tight text-balance md:text-[3.4rem]">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-5 max-w-sm text-sm leading-8 text-[var(--st-muted)]">{subtitle}</p>
              ) : null}
              <Link
                href={`${base}/products`}
                className="st-underline mt-8 inline-flex items-center gap-3 text-[11px] tracking-[0.24em] uppercase text-[var(--st-fg)]"
              >
                {locale === 'ar' ? 'اكتشف المجموعة' : 'Discover the collection'}
                <span className="h-px w-10 bg-current transition-all group-hover:w-14" />
              </Link>
            </div>
          </Reveal>
          <Reveal delay={120} className="md:col-span-7 md:col-start-6">
            <div className="relative">
              <span className="absolute -inset-3 border border-[var(--st-border)]" aria-hidden />
              <ThemedImage
                src={store.heroImageUrl}
                alt={store.name}
                className="aspect-[4/5] w-full md:aspect-[5/6]"
                sizes="(max-width: 768px) 100vw, 55vw"
                priority
              />
              <p className="absolute -bottom-4 start-6 bg-[var(--st-band)] px-4 py-2 text-[10px] tracking-[0.3em] uppercase text-[var(--st-muted)]">
                {locale === 'ar' ? 'إصدار محدود' : 'Limited edition'}
              </p>
            </div>
          </Reveal>
        </div>
      </section>
    );
  },

  CategoryStrip({ locale, base, categories }) {
    if (!categories.length) return null;
    const items = categories.slice(0, 4);
    return (
      <section className="border-y border-[var(--st-border)] bg-[var(--st-band)] py-14">
        <div className="mx-auto max-w-6xl px-5">
          <SectionHeading
            kicker={locale === 'ar' ? 'تصفح الأقسام' : 'Browse the atelier'}
            title={locale === 'ar' ? 'أقسام بعناية' : 'Curated departments'}
          />
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">
            {items.map((c, i) => (
              <Reveal key={c.id} delay={i * 80}>
                <Link href={`${base}/c/${c.slug}`} className="group block">
                  <div className={cx('relative', i % 2 === 1 ? 'md:mt-10' : '')}>
                    <ThemedImage
                      src={c.imageUrl}
                      alt={locale === 'ar' ? c.nameAr : c.nameEn}
                      className="aspect-[3/4] w-full"
                      sizes="(max-width: 768px) 50vw, 25vw"
                    />
                    <span className="absolute -top-2 start-2 bg-[var(--st-bg)] px-2 py-1 text-[9px] tracking-[0.25em] text-[var(--st-muted)]">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <p className="mt-3 flex items-center justify-between text-[11px] tracking-[0.18em] uppercase">
                    <span className="group-hover:text-[var(--st-primary)]">{locale === 'ar' ? c.nameAr : c.nameEn}</span>
                    <span className="text-[var(--st-accent)]">→</span>
                  </p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    );
  },

  ProductCard({ store, locale, base, product, categories }) {
    const { current, original } = effectivePrice(product);
    const pct = discountPct(product);
    return (
      <article className="group relative">
        <div className="relative overflow-hidden">
          <Link href={bestProductHref(base, product)} className="block">
            <ThemedImage
              src={product.images[0]}
              hoverSrc={product.images[1]}
              alt={pName(product, locale)}
              className="aspect-[3/4] w-full"
              sizes="(max-width: 768px) 50vw, 25vw"
            />
          </Link>
          {pct ? (
            <span className="absolute start-3 top-3 bg-[var(--st-primary)] px-2 py-1 text-[10px] tracking-[0.15em] text-[var(--st-primary-fg)]">
              −{pct}%
            </span>
          ) : null}
          {product.stock <= 0 ? (
            <span className="absolute inset-x-3 bottom-3 bg-[var(--st-card)]/90 py-2 text-center text-[10px] tracking-[0.2em] uppercase text-[var(--st-muted)]">
              {locale === 'ar' ? 'نفد المخزون' : 'Sold out'}
            </span>
          ) : (
            <div className="absolute inset-x-3 bottom-3 flex translate-y-2 items-center justify-center gap-2 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 max-md:hidden">
              <QuickViewButton
                slug={store.slug}
                locale={locale}
                product={product}
                base={base}
                currency={store.currency}
                className="bg-[var(--st-card)]/95 px-3 py-2 text-[10px] tracking-[0.16em] uppercase shadow-sm hover:bg-[var(--st-card)]"
              />
              <AddToCartButton
                slug={store.slug}
                productId={product.id}
                label={locale === 'ar' ? 'أضف' : 'Add'}
                className="bg-[var(--st-primary)] px-4 py-2 text-[10px] tracking-[0.16em] uppercase text-[var(--st-primary-fg)]"
              />
            </div>
          )}
        </div>
        <Link href={bestProductHref(base, product)} className="mt-4 block space-y-1.5">
          <h3 className="font-[family-name:var(--st-font-display)] text-lg leading-snug transition-colors group-hover:text-[var(--st-primary)]">
            {pName(product, locale)}
          </h3>
          <p className="flex items-baseline gap-2 text-xs tracking-[0.12em] text-[var(--st-muted)]">
            <span className="text-[var(--st-fg)]">{money(current, store.currency, locale)}</span>
            {original ? <span className="line-through opacity-70">{money(original, store.currency, locale)}</span> : null}
          </p>
        </Link>
        {product.stock > 0 ? (
          <div className="mt-3 md:hidden">
            <AddToCartButton
              slug={store.slug}
              productId={product.id}
              label={locale === 'ar' ? 'أضف إلى السلة' : 'Add to cart'}
              className="h-9 w-full border border-[var(--st-border)] text-[10.5px] tracking-[0.16em] uppercase transition-colors hover:border-[var(--st-primary)] hover:text-[var(--st-primary)]"
            />
          </div>
        ) : null}
      </article>
    );
  },

  ProductGridSection({ store, locale, base, categories, products, title, subtitle, viewAllHref }) {
    if (!products.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-5 py-16 md:py-20">
        <SectionHeading
          kicker={locale === 'ar' ? 'مختارات المحرر' : 'Editor’s selection'}
          title={title}
          action={
            viewAllHref ? (
              <Link href={viewAllHref} className="st-underline text-[11px] tracking-[0.2em] uppercase text-[var(--st-muted)]">
                {locale === 'ar' ? 'عرض الكل' : 'View all'}
              </Link>
            ) : undefined
          }
        />
        {subtitle ? <p className="-mt-4 mb-8 max-w-xl text-sm text-[var(--st-muted)]">{subtitle}</p> : null}
        <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-4">
          {products.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 70} className={i === 0 || i === 3 || i === 6 ? 'md:col-span-2' : ''}>
              <atelier.ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
            </Reveal>
          ))}
        </div>
      </section>
    );
  },

  ProductPage({ store, locale, base, categories, product, variants, related, categoryName, categorySlug }) {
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
    return (
      <div className="mx-auto max-w-6xl px-5 pb-20">
        <nav className="flex flex-wrap items-center gap-2 py-6 text-[10.5px] tracking-[0.18em] uppercase text-[var(--st-muted)]">
          <Link href={base} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? 'الرئيسية' : 'Home'}</Link>
          <span>/</span>
          {categoryName && categorySlug ? (
            <>
              <Link href={`${base}/c/${categorySlug}`} className="hover:text-[var(--st-primary)]">{categoryName}</Link>
              <span>/</span>
            </>
          ) : null}
          <span className="text-[var(--st-fg)]">{name}</span>
        </nav>

        <div className="grid gap-10 md:grid-cols-12 md:gap-14">
          <div className="md:col-span-5 md:order-1">
            <div className="md:sticky md:top-28">
              <p className="mb-3 text-[10.5px] tracking-[0.3em] uppercase text-[var(--st-accent)]">
                {locale === 'ar' ? 'من المجموعة' : 'From the collection'}
              </p>
              <h1 className="font-[family-name:var(--st-font-display)] text-3xl leading-tight md:text-[2.6rem]">{name}</h1>
              {product.sku ? (
                <p className="mt-2 text-[10px] tracking-[0.22em] uppercase text-[var(--st-muted)]">SKU {product.sku}</p>
              ) : null}
              <div className="my-7 h-px bg-[var(--st-border)]" />
              <PurchasePanel
                slug={store.slug}
                base={base}
                locale={locale}
                currency={store.currency}
                product={product}
                variants={variants}
              />
              <DeliveryInfo locale={locale} className="mt-8" />
            </div>
          </div>

          <Reveal className="space-y-4 md:col-span-7 md:order-2">
            <ThemedImage
              src={product.images[0]}
              alt={name}
              className="group aspect-[4/5] w-full"
              sizes="(max-width: 768px) 100vw, 55vw"
              imgClassName="transition-transform duration-[1.2s] group-hover:scale-[1.06]"
              priority
            />
            <div className="grid grid-cols-2 gap-4">
              {product.images.slice(1, 3).map((src, i) => (
                <ThemedImage key={src + i} src={src} alt={`${name} ${i + 2}`} className="aspect-square w-full" sizes="30vw" />
              ))}
            </div>
          </Reveal>
        </div>

        {description ? (
          <Reveal className="mt-16 grid gap-8 border-t border-[var(--st-border)] pt-10 md:grid-cols-3">
            <h2 className="font-[family-name:var(--st-font-display)] text-2xl md:col-span-1">
              {locale === 'ar' ? 'عن القطعة' : 'About the piece'}
            </h2>
            <p className="whitespace-pre-line text-sm leading-8 text-[var(--st-muted)] md:col-span-2">{description}</p>
          </Reveal>
        ) : null}

        {related.length > 0 ? (
          <section className="mt-20">
            <SectionHeading
              kicker={locale === 'ar' ? 'قد يناسبك أيضاً' : 'You may also like'}
              title={locale === 'ar' ? 'قطع تكمّل اختيارك' : 'Pieces that complete it'}
            />
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
              {related.map((p) => (
                <atelier.ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
              ))}
            </div>
          </section>
        ) : null}

        <RecentlyViewed
          storeSlug={store.slug}
          base={base}
          locale={locale}
          currency={store.currency}
          className="mt-20 border-t border-[var(--st-border)] pt-10"
        />
      </div>
    );
  },

  Footer({ store, locale, base, categories, pages }) {
    return (
      <footer className="border-t border-[var(--st-border)] bg-[var(--st-band)]">
        <div className="mx-auto max-w-6xl px-5 pt-16 pb-10">
          <div className="grid gap-10 border-b border-[var(--st-border)] pb-12 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="font-[family-name:var(--st-font-display)] text-2xl tracking-[0.1em] uppercase">{store.name}</p>
              <p className="mt-4 max-w-xs text-sm leading-7 text-[var(--st-muted)]">
                {locale === 'ar'
                  ? 'قطع مختارة بعناية، صُنعت لتبقى. نسعد بخدمتك من بغداد إلى كل مكان.'
                  : 'Considered pieces, made to last. Serving you from Baghdad, everywhere.'}
              </p>
              <p className="mt-6 text-[10.5px] tracking-[0.22em] uppercase text-[var(--st-muted)]">
                {locale === 'ar' ? 'النشرة' : 'The letter'}
              </p>
              <form className="mt-3 flex max-w-sm items-center gap-3 border-b border-[var(--st-fg)]/40 pb-2">
                <input
                  type="email"
                  required
                  placeholder={locale === 'ar' ? 'بريدك الإلكتروني' : 'Your email'}
                  className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--st-muted)]"
                />
                <button type="submit" className="text-[10.5px] tracking-[0.2em] uppercase text-[var(--st-primary)]">
                  {locale === 'ar' ? 'اشترك' : 'Join'}
                </button>
              </form>
            </div>
            <div className="md:col-span-2">
              <p className="mb-4 text-[10px] tracking-[0.25em] uppercase text-[var(--st-muted)]">
                {locale === 'ar' ? 'الأقسام' : 'Departments'}
              </p>
              <ul className="space-y-2.5 text-sm">
                {categories.slice(0, 5).map((c) => (
                  <li key={c.id}>
                    <Link href={`${base}/c/${c.slug}`} className="st-footlink">
                      {locale === 'ar' ? c.nameAr : c.nameEn}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:col-span-2">
              <p className="mb-4 text-[10px] tracking-[0.25em] uppercase text-[var(--st-muted)]">
                {locale === 'ar' ? 'الخدمة' : 'Service'}
              </p>
              <ul className="space-y-2.5 text-sm">
                {pages.map((p) => (
                  <li key={p.slug}>
                    <Link href={`${base}/page/${p.slug}`} className="st-footlink">{p.title}</Link>
                  </li>
                ))}
                <li>
                  <Link href={`${base}/account`} className="st-footlink">{locale === 'ar' ? 'حسابي' : 'My account'}</Link>
                </li>
              </ul>
            </div>
            <div className="md:col-span-3 md:text-end">
              <p className="mb-4 text-[10px] tracking-[0.25em] uppercase text-[var(--st-muted)]">
                {locale === 'ar' ? 'تواصل' : 'Contact'}
              </p>
              {store.contactPhone ? <p className="text-sm">{store.contactPhone}</p> : null}
              {store.contactEmail ? <p className="mt-1 text-sm">{store.contactEmail}</p> : null}
              <LanguageSwitch locale={locale} className="mt-6 inline-block text-[10.5px] tracking-[0.2em] uppercase text-[var(--st-muted)] hover:text-[var(--st-primary)]" />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-6 text-[10px] tracking-[0.18em] uppercase text-[var(--st-muted)]">
            <span>© {new Date().getFullYear()} {store.name}</span>
            <span>{locale === 'ar' ? 'صُنع بواسطة دكان' : 'Crafted on Dukkan'}</span>
          </div>
        </div>
      </footer>
    );
  },
};

export default atelier;
