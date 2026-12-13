'use client';
import Link from 'next/link';
import { Menu, Search, ShoppingBag, User } from 'lucide-react';
import type { ThemeDefinition } from '../types';
import {
  AddToCartButton,
  CartCount,
  ImageBox,
  LanguageSwitch,
  bestProductHref,
  effectivePrice,
  money,
  pName,
} from '../shared';

const modern: ThemeDefinition = {
  id: 'modern',
  name: 'Modern',
  tokens: {
    bg: '#faf9f6',
    fg: '#18181b',
    muted: '#71717a',
    card: '#ffffff',
    border: '#e4e4e7',
    primary: '#7c3aed',
    primaryFg: '#ffffff',
    accent: '#ec4899',
    radius: '1.25rem',
  },

  AnnouncementBar({ store, locale }) {
    const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
    if (!text) return null;
    return (
      <div className="bg-[linear-gradient(90deg,var(--st-primary),var(--st-accent))] px-4 py-2.5 text-center text-xs font-semibold text-white">
        {text}
      </div>
    );
  },

  Header({ store, locale, base, categories }) {
    return (
      <header className="sticky top-0 z-30 border-b border-[var(--st-border)] bg-[var(--st-bg)]/85 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-6">
            <Link href={base || '/'} className="flex items-center gap-2">
              {store.logoUrl ? (
                <ImageBox src={store.logoUrl} alt={store.name} className="size-9 overflow-hidden rounded-xl" />
              ) : (
                <span className="flex size-9 items-center justify-center rounded-xl bg-[linear-gradient(135deg,var(--st-primary),var(--st-accent))] text-sm font-black text-white">
                  {store.name.slice(0, 1)}
                </span>
              )}
              <span className="text-lg font-black tracking-tight">{store.name}</span>
            </Link>
            <nav className="hidden items-center gap-1 text-sm font-medium md:flex">
              {categories.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  href={`${base}/c/${c.slug}`}
                  className="rounded-full px-3 py-1.5 transition-colors hover:bg-[var(--st-card)] hover:text-[var(--st-primary)]"
                >
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-1.5">
            <form action={`${base}/search`} className="hidden items-center gap-2 rounded-full border border-[var(--st-border)] bg-[var(--st-card)] px-3 py-1.5 md:flex">
              <Search className="size-4 text-[var(--st-muted)]" />
              <input name="q" placeholder={locale === 'ar' ? 'ابحث…' : 'Search…'} className="w-36 bg-transparent text-sm outline-none" />
            </form>
            <LanguageSwitch
              locale={locale}
              className="rounded-full px-2 py-1.5 text-xs font-semibold text-[var(--st-muted)] transition-colors hover:text-[var(--st-primary)]"
            />
            <Link href={`${base}/account`} className="rounded-full p-2 transition-colors hover:bg-[var(--st-card)]">
              <User className="size-5" />
            </Link>
            <Link href={`${base}/cart`} className="relative rounded-full p-2 transition-colors hover:bg-[var(--st-card)]">
              <ShoppingBag className="size-5" />
              <CartCount
                slug={store.slug}
                className="absolute -end-0.5 -top-0.5 flex size-4.5 items-center justify-center rounded-full bg-[var(--st-accent)] text-[10px] font-bold text-white"
              />
            </Link>
            <details className="relative md:hidden">
              <summary className="flex cursor-pointer list-none rounded-full p-2 hover:bg-[var(--st-card)]">
                <Menu className="size-5" />
              </summary>
              <nav className="absolute end-0 top-10 z-20 flex w-52 flex-col gap-1 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card)] p-2 text-sm shadow-xl">
                {categories.map((c) => (
                  <Link key={c.id} href={`${base}/c/${c.slug}`} className="rounded-xl px-3 py-2 hover:bg-[var(--st-bg)]">
                    {locale === 'ar' ? c.nameAr : c.nameEn}
                  </Link>
                ))}
              </nav>
            </details>
          </div>
        </div>
      </header>
    );
  },

  Hero({ store, locale, base }) {
    const title = locale === 'ar' ? store.heroTitleAr : store.heroTitleEn;
    const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
    return (
      <section className="mx-auto max-w-7xl px-4 pt-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-[linear-gradient(120deg,var(--st-fg)_0%,#312e81_55%,var(--st-primary)_100%)] px-6 py-14 text-white md:px-14 md:py-20">
          <div className="pointer-events-none absolute -top-24 -end-24 size-80 rounded-full bg-[var(--st-accent)]/40 blur-3xl" />
          <div className="relative z-10 grid items-center gap-10 md:grid-cols-2">
            <div>
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur">
                ✦ {store.name}
              </span>
              <h1 className="max-w-xl text-4xl leading-tight font-black tracking-tight text-balance md:text-6xl">{title}</h1>
              {subtitle && <p className="mt-5 max-w-md text-sm leading-7 text-white/75 md:text-base">{subtitle}</p>}
              <Link
                href={`${base}/products`}
                className="mt-8 inline-flex h-12 items-center rounded-full bg-white px-8 text-sm font-bold text-[var(--st-fg)] transition-transform hover:scale-105"
              >
                {locale === 'ar' ? 'ابدأ التسوق' : 'Start shopping'} →
              </Link>
            </div>
            <ImageBox
              src={store.heroImageUrl}
              alt={store.name}
              className="aspect-[5/4] w-full overflow-hidden rounded-[1.5rem] shadow-2xl ring-4 ring-white/10"
            />
          </div>
        </div>
      </section>
    );
  },

  CategoryStrip({ locale, base, categories }) {
    if (!categories.length) return null;
    return (
      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.slice(0, 4).map((c) => (
            <Link
              key={c.id}
              href={`${base}/c/${c.slug}`}
              className="group relative overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-card)] ring-1 ring-[var(--st-border)] transition-shadow hover:shadow-lg"
            >
              <ImageBox
                src={c.imageUrl}
                alt={locale === 'ar' ? c.nameAr : c.nameEn}
                className="aspect-[4/3] w-full transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute inset-x-3 bottom-3 rounded-full bg-[var(--st-bg)]/90 px-4 py-2 text-center text-sm font-bold backdrop-blur">
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </span>
            </Link>
          ))}
        </div>
      </section>
    );
  },

  ProductCard({ store, locale, base, product }) {
    const { current, original } = effectivePrice(product);
    const discount = original ? Math.round((1 - current / original) * 100) : 0;
    return (
      <div className="group overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-card)] ring-1 ring-[var(--st-border)] transition-all hover:-translate-y-1 hover:shadow-xl">
        <div className="relative">
          <Link href={bestProductHref(base, product)}>
            <ImageBox src={product.images[0]} alt={pName(product, locale)} className="aspect-square w-full overflow-hidden" />
          </Link>
          {discount > 0 && (
            <span className="absolute start-3 top-3 rounded-full bg-[var(--st-accent)] px-2.5 py-1 text-[11px] font-bold text-white">
              -{discount}%
            </span>
          )}
          {product.stock <= 0 && (
            <span className="absolute inset-0 flex items-center justify-center bg-[var(--st-bg)]/60 text-sm font-bold backdrop-blur-[2px]">
              {locale === 'ar' ? 'نفد المخزون' : 'Sold out'}
            </span>
          )}
        </div>
        <div className="p-4">
          <Link href={bestProductHref(base, product)} className="line-clamp-1 text-sm font-bold transition-colors hover:text-[var(--st-primary)]">
            {pName(product, locale)}
          </Link>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-base font-black text-[var(--st-primary)]">{money(current, store.currency, locale)}</span>
            {original && <span className="text-xs text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</span>}
          </div>
          <AddToCartButton
            slug={store.slug}
            productId={product.id}
            disabled={product.stock <= 0}
            label={product.stock > 0 ? (locale === 'ar' ? 'أضف للسلة' : 'Add to cart') : locale === 'ar' ? 'نفد المخزون' : 'Sold out'}
            className="mt-3 w-full rounded-full bg-[var(--st-fg)] py-2.5 text-xs font-bold text-white transition-all hover:bg-[var(--st-primary)] disabled:opacity-40"
          />
        </div>
      </div>
    );
  },

  ProductGridSection({ locale, base, products, title, subtitle, viewAllHref, store }) {
    if (!products.length) return null;
    return (
      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black tracking-tight md:text-3xl">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-[var(--st-muted)]">{subtitle}</p>}
          </div>
          {viewAllHref && (
            <Link href={viewAllHref} className="rounded-full border border-[var(--st-border)] px-4 py-2 text-xs font-bold transition-colors hover:border-[var(--st-primary)] hover:text-[var(--st-primary)]">
              {locale === 'ar' ? 'عرض الكل' : 'View all'}
            </Link>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {products.map((p) => (
            <modern.ProductCard key={p.id} store={store} locale={locale} base={base} categories={[]} product={p} />
          ))}
        </div>
      </section>
    );
  },

  Footer({ store, locale, base, pages, categories }) {
    return (
      <footer className="mt-16 bg-[var(--st-fg)] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="text-xl font-black">{store.name}</p>
            <p className="mt-3 max-w-xs text-sm text-white/60">
              {locale === 'ar' ? 'تسوق بثقة، توصيل سريع ودفع آمن.' : 'Shop with confidence. Fast delivery, secure payments.'}
            </p>
            {store.contactPhone && <p className="mt-4 text-sm text-white/70" dir="ltr">{store.contactPhone}</p>}
            {store.contactEmail && <p className="text-sm text-white/70">{store.contactEmail}</p>}
          </div>
          <div>
            <p className="mb-3 text-xs font-bold tracking-wider text-white/40 uppercase">{locale === 'ar' ? 'تسوق' : 'Shop'}</p>
            <ul className="space-y-2 text-sm text-white/75">
              {categories.slice(0, 4).map((c) => (
                <li key={c.id}>
                  <Link href={`${base}/c/${c.slug}`} className="hover:text-white">
                    {locale === 'ar' ? c.nameAr : c.nameEn}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-3 text-xs font-bold tracking-wider text-white/40 uppercase">{locale === 'ar' ? 'صفحات' : 'Pages'}</p>
            <ul className="space-y-2 text-sm text-white/75">
              {pages.map((p) => (
                <li key={p.slug}>
                  <Link href={`${base}/page/${p.slug}`} className="hover:text-white">
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
            <LanguageSwitch locale={locale} className="mt-6 inline-block text-xs text-white/60 hover:text-white" />
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-white/40">
          Powered by Dukkan · {new Date().getFullYear()}
        </div>
      </footer>
    );
  },
};

export default modern;
