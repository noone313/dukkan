'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { Heart, Home, Menu, Search, ShoppingBag, Sparkles, User } from 'lucide-react';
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
  effectivePrice,
  money,
  pName,
  trackRecentlyViewed,
} from '../shared';

const linen: ThemeDefinition = {
  id: 'linen',
  name: 'Linen',
  tagline: {
    ar: 'حياة دافئة بألوان الكتان والزيتون المطفأ',
    en: 'A warm lifestyle in oat, sage, and terracotta',
  },
  tokens: {
    bg: '#f3efe6',
    card: '#faf7f0',
    fg: '#2e2c26',
    muted: '#6d675b',
    border: '#e1d9c8',
    primary: '#5c6d59',
    primaryFg: '#fbf9f3',
    accent: '#a05a40',
    accentFg: '#fdf7f1',
    radius: '20px',
    shadow: '0 20px 50px -30px rgba(110, 96, 70, 0.45)',
    band: '#ece6d8',
  },
  fonts: {
    displayAr: 'var(--font-alexandria)',
    displayEn: 'var(--font-nunito)',
    ar: ['alexandria', 'readex', 'tajawal', 'cairo'],
    en: ['nunito', 'dmSans', 'inter', 'manrope'],
  },
  palette: {
    primary: ['#5c6d59', '#5e705c', '#7d8c78', '#4f5f4d'],
    accent: ['#a05a40', '#a35f46', '#c07a5e', '#8f5a43'],
  },

  AnnouncementBar({ store, locale }) {
    const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
    if (!text) return null;
    return (
      <div className="overflow-hidden bg-[var(--st-primary)] py-2 text-[var(--st-primary-fg)]">
        <div className="st-marquee flex w-max gap-16 pe-16 text-[11px] tracking-[0.18em] uppercase">
          {Array.from({ length: 4 }).map((_, i) => (
            <span key={i} className="flex items-center gap-3">
              <Sparkles className="size-3" /> {text}
            </span>
          ))}
        </div>
      </div>
    );
  },

  Header({ store, locale, base, categories }) {
    return (
      <StickyHeader className="group bg-[color-mix(in_srgb,var(--st-bg)_88%,transparent)] backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <details className="relative lg:hidden">
                <summary className="flex size-9 list-none items-center justify-center rounded-full bg-[var(--st-card)]" aria-label="Menu">
                  <Menu className="size-5" />
                </summary>
                <nav className="st-pop absolute start-0 top-full z-50 mt-2 flex w-60 flex-col gap-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-5 text-sm shadow-[var(--st-shadow)]">
                  {categories.map((c) => (
                    <Link key={c.id} href={`${base}/c/${c.slug}`}>{locale === 'ar' ? c.nameAr : c.nameEn}</Link>
                  ))}
                  <LanguageSwitch locale={locale} className="text-[var(--st-muted)]" />
                </nav>
              </details>
              <Link href={base} className="flex items-center gap-2">
                {store.logoUrl ? (
                  <ThemedImage src={store.logoUrl} alt={store.name} className="size-9 rounded-full" sizes="36px" imgClassName="object-contain" />
                ) : (
                  <span className="grid size-9 place-items-center rounded-full bg-[var(--st-primary)] text-sm font-bold text-[var(--st-primary-fg)]">
                    {store.name.slice(0, 1)}
                  </span>
                )}
                <span className="font-[family-name:var(--st-font-display)] text-lg font-bold tracking-tight">{store.name}</span>
              </Link>
            </div>

            <div className="hidden max-w-md flex-1 items-center gap-2 rounded-full border border-[var(--st-border)] bg-[var(--st-card)] px-4 py-2 lg:flex">
              <Search className="size-4 text-[var(--st-muted)]" />
              <div className="flex-1">
                <SearchBox
                  slug={store.slug}
                  base={base}
                  locale={locale}
                  currency={store.currency}
                  inputClassName="text-sm"
                  placeholder={locale === 'ar' ? 'ابحث عن شيء تحبه…' : 'Search for something you’ll love…'}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link href={`${base}/account`} aria-label="Account" className="hidden size-9 place-items-center rounded-full bg-[var(--st-card)] text-[var(--st-fg)] sm:flex">
                <User className="size-[18px] stroke-[1.6]" />
              </Link>
              <CartTrigger
                slug={store.slug}
                className="size-9 justify-center rounded-full bg-[var(--st-primary)] text-[var(--st-primary-fg)]"
                iconClassName="block size-[18px]"
              />
            </div>
          </div>

          <div className="st-no-scrollbar hidden gap-2 overflow-x-auto pb-3 lg:flex">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`${base}/c/${c.slug}`}
                className="shrink-0 rounded-full border border-[var(--st-border)] bg-[var(--st-card)] px-4 py-1.5 text-[12.5px] transition-colors hover:border-[var(--st-primary)] hover:text-[var(--st-primary)]"
              >
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
            <Link href={`${base}/products`} className="shrink-0 rounded-full bg-[var(--st-band)] px-4 py-1.5 text-[12.5px] font-medium">
              {locale === 'ar' ? 'الكل' : 'All'}
            </Link>
          </div>
        </div>
      </StickyHeader>
    );
  },

  Hero({ store, locale, base }) {
    const title = locale === 'ar' ? store.heroTitleAr : store.heroTitleEn;
    const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
    return (
      <section className="mx-auto max-w-6xl px-4 pt-6 pb-12">
        <div className="relative overflow-hidden rounded-[calc(var(--st-radius)*1.6)] bg-[var(--st-band)] px-5 py-12 md:px-14 md:py-16">
          <div className="pointer-events-none absolute -end-10 top-8 hidden rotate-6 overflow-hidden rounded-[calc(var(--st-radius)*1.2)] shadow-[var(--st-shadow)] md:block md:w-56">
            <ThemedImage src={store.heroImageUrl} alt="" className="aspect-[3/4]" sizes="224px" />
          </div>
          <div className="pointer-events-none absolute -start-6 bottom-6 hidden h-40 w-52 -rotate-3 overflow-hidden rounded-[calc(var(--st-radius)*1.1)] opacity-80 shadow-[var(--st-shadow)] lg:block">
            <ThemedImage src={store.heroImageUrl} alt="" className="size-full" sizes="208px" imgClassName="object-cover" />
          </div>
          <Reveal className="relative mx-auto max-w-xl text-center">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-[var(--st-card)] px-3 py-1 text-[11px] font-medium text-[var(--st-accent)]">
              <Sparkles className="size-3.5" /> {locale === 'ar' ? 'جديد هذا الأسبوع' : 'New this week'}
            </p>
            <h1 className="font-[family-name:var(--st-font-display)] text-3xl font-extrabold leading-tight text-balance md:text-[2.9rem]">
              {title}
            </h1>
            {subtitle ? <p className="mx-auto mt-4 max-w-md text-[15px] leading-7 text-[var(--st-muted)]">{subtitle}</p> : null}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href={`${base}/products`}
                className="inline-flex h-11 items-center rounded-full bg-[var(--st-primary)] px-7 text-sm font-semibold text-[var(--st-primary-fg)] shadow-[var(--st-shadow)] transition-transform hover:-translate-y-0.5 active:translate-y-0"
              >
                {locale === 'ar' ? 'تسوق المجموعة' : 'Shop the collection'}
              </Link>
              <Link
                href={`${base}/page/about`}
                className="inline-flex h-11 items-center rounded-full border border-[var(--st-border)] bg-[var(--st-card)] px-6 text-sm font-semibold hover:border-[var(--st-primary)]"
              >
                {locale === 'ar' ? 'قصتنا' : 'Our story'}
              </Link>
            </div>
          </Reveal>
        </div>
        <div className="st-no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {store.slug ? (
            <>
              <Link href={`${base}/products`} className="shrink-0 rounded-full bg-[var(--st-card)] px-4 py-2 text-xs font-medium">
                {locale === 'ar' ? 'الكل' : 'All'}
              </Link>
              {[
                ['featured', locale === 'ar' ? 'مميز' : 'Featured'],
                ['newArrivals', locale === 'ar' ? 'جديد' : 'New'],
              ].map(([key, label]) => (
                <Link key={key} href={`${base}/products?sort=newest`} className="shrink-0 rounded-full bg-[var(--st-card)] px-4 py-2 text-xs">
                  {label}
                </Link>
              ))}
            </>
          ) : null}
        </div>
      </section>
    );
  },

  CategoryStrip({ locale, base, categories }) {
    if (!categories.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-4 pb-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-[family-name:var(--st-font-display)] text-lg font-bold">
            {locale === 'ar' ? 'تصفح حسب المزاج' : 'Shop by mood'}
          </h2>
          <Link href={`${base}/products`} className="text-xs font-medium text-[var(--st-accent)]">
            {locale === 'ar' ? 'الكل' : 'See all'}
          </Link>
        </div>
        <div className="st-no-scrollbar flex gap-3 overflow-x-auto pb-3">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`${base}/c/${c.slug}`}
              className="group relative shrink-0 overflow-hidden rounded-[calc(var(--st-radius)*1.2)]"
            >
              <ThemedImage
                src={c.imageUrl}
                alt={locale === 'ar' ? c.nameAr : c.nameEn}
                className="h-36 w-44 md:h-44 md:w-56"
                sizes="224px"
                imgClassName="transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" aria-hidden />
              <span className="absolute inset-x-3 bottom-3 text-sm font-semibold text-white">{locale === 'ar' ? c.nameAr : c.nameEn}</span>
            </Link>
          ))}
        </div>
      </section>
    );
  },

  ProductCard({ store, locale, base, product }) {
    const { current, original } = effectivePrice(product);
    return (
      <article className="group flex h-full flex-col rounded-[calc(var(--st-radius)*1.2)] bg-[var(--st-card)] p-2.5 shadow-[0_10px_30px_-24px_rgba(80,70,50,0.5)] transition-transform hover:-translate-y-1">
        <div className="relative overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-band)]">
          <Link href={bestProductHref(base, product)}>
            <ThemedImage
              src={product.images[0]}
              alt={pName(product, locale)}
              className="aspect-square w-full"
              sizes="(max-width: 768px) 50vw, 25vw"
              imgClassName="transition-transform duration-700 group-hover:scale-105"
            />
          </Link>
          <QuickViewButton
            slug={store.slug}
            locale={locale}
            product={product}
            base={base}
            currency={store.currency}
            className="absolute end-2 top-2 grid size-8 place-items-center rounded-full bg-[var(--st-card)]/90 text-[var(--st-fg)] shadow-sm opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100"
            label={locale === 'ar' ? 'نظرة' : 'Peek'}
          />
          <button
            type="button"
            aria-label={locale === 'ar' ? 'حفظ' : 'Save'}
            className="absolute start-2 top-2 grid size-8 place-items-center rounded-full bg-[var(--st-card)]/90 text-[var(--st-accent)] opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100"
          >
            <Heart className="size-4" />
          </button>
        </div>
        <div className="flex flex-1 flex-col px-1 pt-3">
          <Link href={bestProductHref(base, product)} className="line-clamp-2 text-sm font-semibold leading-5 hover:text-[var(--st-primary)]">
            {pName(product, locale)}
          </Link>
          <p className="mt-0.5 text-[11.5px] text-[var(--st-muted)]">
            {product.stock > 0
              ? locale === 'ar'
                ? 'متوفر للتوصيل'
                : 'Ready to ship'
              : locale === 'ar'
                ? 'غير متوفر'
                : 'Sold out'}
          </p>
          <div className="mt-auto flex items-center justify-between gap-2 pt-3">
            <div>
              <p className="text-sm font-bold">{money(current, store.currency, locale)}</p>
              {original ? <p className="text-[11px] text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</p> : null}
            </div>
            {product.stock > 0 ? (
              <AddToCartButton
                slug={store.slug}
                productId={product.id}
                label={locale === 'ar' ? 'أضف' : 'Add'}
                className="h-8 rounded-full bg-[var(--st-primary)] px-3.5 text-xs font-semibold text-[var(--st-primary-fg)] transition-transform active:scale-95"
              />
            ) : null}
          </div>
        </div>
      </article>
    );
  },

  ProductGridSection({ store, locale, base, categories, products, title, subtitle, viewAllHref }) {
    if (!products.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <SectionHeading
          kicker={locale === 'ar' ? 'بكل حب' : 'Made with care'}
          title={title}
          action={
            viewAllHref ? (
              <Link href={viewAllHref} className="rounded-full bg-[var(--st-card)] px-4 py-1.5 text-xs font-semibold text-[var(--st-accent)]">
                {locale === 'ar' ? 'عرض الكل' : 'View all'}
              </Link>
            ) : undefined
          }
        />
        {subtitle ? <p className="-mt-4 mb-6 text-sm text-[var(--st-muted)]">{subtitle}</p> : null}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {products.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 60} className="h-full">
              <linen.ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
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
      <div className="mx-auto max-w-6xl px-4 pb-24">
        <nav className="flex flex-wrap items-center gap-2 py-4 text-xs text-[var(--st-muted)]">
          <Link href={base} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? 'الرئيسية' : 'Home'}</Link>
          <span>·</span>
          {categoryName && categorySlug ? (
            <>
              <Link href={`${base}/c/${categorySlug}`} className="hover:text-[var(--st-primary)]">{categoryName}</Link>
              <span>·</span>
            </>
          ) : null}
          <span className="text-[var(--st-fg)]">{name}</span>
        </nav>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <ThemedImage
              src={product.images[0]}
              alt={name}
              className="group aspect-square w-full rounded-[calc(var(--st-radius)*1.5)] bg-[var(--st-band)]"
              sizes="(max-width: 768px) 100vw, 50vw"
              imgClassName="transition-transform duration-700 group-hover:scale-105"
              priority
            />
            {product.images.length > 1 ? (
              <div className="st-no-scrollbar flex gap-3 overflow-x-auto">
                {product.images.slice(1, 5).map((src, i) => (
                  <ThemedImage
                    key={src + i}
                    src={src}
                    alt={`${name} ${i + 2}`}
                    className="size-20 shrink-0 rounded-[calc(var(--st-radius)*0.8)]"
                    sizes="80px"
                  />
                ))}
              </div>
            ) : null}
          </div>

          <div className="rounded-[calc(var(--st-radius)*1.4)] bg-[var(--st-card)] p-5 md:p-8">
            <h1 className="font-[family-name:var(--st-font-display)] text-2xl font-extrabold leading-tight md:text-3xl">{name}</h1>
            {product.sku ? <p className="mt-1 text-[11px] text-[var(--st-muted)]">SKU {product.sku}</p> : null}
            <div className="my-6 h-px bg-[var(--st-border)]" />
            <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} />
            <DeliveryInfo locale={locale} className="mt-8" />
          </div>
        </div>

        {description ? (
          <section className="mt-8 rounded-[calc(var(--st-radius)*1.4)] bg-[var(--st-card)] p-5 md:p-8">
            <h2 className="font-[family-name:var(--st-font-display)] text-lg font-bold">
              {locale === 'ar' ? 'كل التفاصيل' : 'The details'}
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-8 text-[var(--st-muted)]">{description}</p>
          </section>
        ) : null}

        {related.length > 0 ? (
          <section className="mt-12">
            <SectionHeading
              kicker={locale === 'ar' ? 'يكمل إطلالتك' : 'Completes the look'}
              title={locale === 'ar' ? 'قد يعجبك أيضاً' : 'You might also like'}
            />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
              {related.map((p) => (
                <linen.ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
              ))}
            </div>
          </section>
        ) : null}

        <RecentlyViewed
          storeSlug={store.slug}
          base={base}
          locale={locale}
          currency={store.currency}
          className="mt-12 rounded-[calc(var(--st-radius)*1.4)] bg-[var(--st-card)] p-5 md:p-8"
        />
        <div className="h-16 md:hidden" aria-hidden />
      </div>
    );
  },

  Footer({ store, locale, base, categories, pages }) {
    return (
      <footer className="mt-8 rounded-t-[calc(var(--st-radius)*1.6)] bg-[var(--st-band)] pb-20 md:pb-0">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-[family-name:var(--st-font-display)] text-xl font-extrabold">{store.name}</p>
            <p className="mt-3 max-w-xs text-sm leading-6 text-[var(--st-muted)]">
              {locale === 'ar'
                ? 'أشياء جميلة للحياة اليومية، مختارة بعناية من ورش صغيرة نحبها.'
                : 'Beautiful things for everyday life, chosen from small studios we love.'}
            </p>
            <div className="mt-5 flex gap-2">
              <input
                type="email"
                placeholder={locale === 'ar' ? 'بريدك' : 'Your email'}
                className="h-10 flex-1 rounded-full border border-[var(--st-border)] bg-[var(--st-card)] px-4 text-sm outline-none"
              />
              <button type="button" className="h-10 rounded-full bg-[var(--st-primary)] px-5 text-sm font-semibold text-[var(--st-primary-fg)]">
                {locale === 'ar' ? 'اشترك' : 'Join'}
              </button>
            </div>
          </div>
          <div className="md:col-span-3">
            <p className="mb-3 text-[12px] font-bold">{locale === 'ar' ? 'تسوق' : 'Shop'}</p>
            <ul className="space-y-2 text-sm text-[var(--st-muted)]">
              {categories.slice(0, 4).map((c) => (
                <li key={c.id}><Link href={`${base}/c/${c.slug}`} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? c.nameAr : c.nameEn}</Link></li>
              ))}
            </ul>
          </div>
          <div className="md:col-span-2">
            <p className="mb-3 text-[12px] font-bold">{locale === 'ar' ? 'مساعدة' : 'Help'}</p>
            <ul className="space-y-2 text-sm text-[var(--st-muted)]">
              {pages.map((p) => (
                <li key={p.slug}><Link href={`${base}/page/${p.slug}`} className="hover:text-[var(--st-primary)]">{p.title}</Link></li>
              ))}
            </ul>
          </div>
          <div className="md:col-span-2">
            <p className="mb-3 text-[12px] font-bold">{locale === 'ar' ? 'تواصل' : 'Say hello'}</p>
            {store.contactPhone ? <p className="text-sm text-[var(--st-muted)]" dir="ltr">{store.contactPhone}</p> : null}
            {store.contactEmail ? <p className="mt-1 text-sm text-[var(--st-muted)]" dir="ltr">{store.contactEmail}</p> : null}
            <LanguageSwitch locale={locale} className="mt-4 inline-block text-sm text-[var(--st-accent)] font-semibold" />
          </div>
        </div>
        <div className="border-t border-[var(--st-border)] py-4 text-center text-[11px] text-[var(--st-muted)]">
          © {new Date().getFullYear()} {store.name} · {locale === 'ar' ? 'بكل حب' : 'With love'}
        </div>
      </footer>
    );
  },

  MobileNav({ locale, base, store }) {
    const pathname = usePathname() || '';
    const items = [
      { href: base, label: locale === 'ar' ? 'الرئيسية' : 'Home', icon: Home },
      { href: `${base}/products`, label: locale === 'ar' ? 'تسوق' : 'Shop', icon: Search },
      { href: `${base}/cart`, label: locale === 'ar' ? 'السلة' : 'Cart', icon: ShoppingBag },
      { href: `${base}/account`, label: locale === 'ar' ? 'حسابي' : 'Me', icon: User },
    ];
    return (
      <nav className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-full border border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-card)_94%,transparent)] px-2 py-1.5 shadow-[var(--st-shadow)] backdrop-blur md:hidden">
        {items.map((item) => {
          const active = item.href === base ? pathname === base : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cx(
                'flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[9.5px]',
                active ? 'bg-[var(--st-primary)] text-[var(--st-primary-fg)]' : 'text-[var(--st-muted)]',
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  },
};

export default linen;
