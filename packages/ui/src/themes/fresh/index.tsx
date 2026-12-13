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

const fresh: ThemeDefinition = {
  id: 'fresh',
  name: 'Fresh',
  tokens: {
    bg: '#fffcf5',
    fg: '#1f2937',
    muted: '#6b7280',
    card: '#ffffff',
    border: '#f1e8d8',
    primary: '#16a34a',
    primaryFg: '#ffffff',
    accent: '#f59e0b',
    radius: '1.5rem',
  },

  AnnouncementBar({ store, locale }) {
    const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
    if (!text) return null;
    return (
      <div className="bg-[var(--st-accent)] px-4 py-2 text-center text-xs font-semibold text-white">
        {text}
      </div>
    );
  },

  Header({ store, locale, base, categories }) {
    return (
      <header className="px-3 pt-3">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 rounded-full bg-[var(--st-card)] px-5 shadow-sm ring-1 ring-[var(--st-border)]">
          <div className="flex items-center gap-6">
            <Link href={base || '/'} className="flex items-center gap-2">
              {store.logoUrl ? (
                <ImageBox src={store.logoUrl} alt={store.name} className="size-9 overflow-hidden rounded-full" />
              ) : (
                <span className="flex size-9 items-center justify-center rounded-full bg-[var(--st-primary)] text-base font-black text-white">
                  {store.name.slice(0, 1)}
                </span>
              )}
              <span className="text-base font-extrabold tracking-tight">{store.name}</span>
            </Link>
            <nav className="hidden items-center gap-1 text-sm font-semibold md:flex">
              {categories.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  href={`${base}/c/${c.slug}`}
                  className="rounded-full px-3 py-1.5 transition-colors hover:bg-[var(--st-bg)] hover:text-[var(--st-primary)]"
                >
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-1">
            <form action={`${base}/search`} className="hidden items-center gap-2 rounded-full bg-[var(--st-bg)] px-3.5 py-2 md:flex">
              <Search className="size-4 text-[var(--st-muted)]" />
              <input name="q" placeholder={locale === 'ar' ? 'دوّر على شيء حلو…' : 'Find something nice…'} className="w-32 bg-transparent text-sm outline-none" />
            </form>
            <LanguageSwitch locale={locale} className="rounded-full px-2 py-1.5 text-xs font-bold text-[var(--st-muted)] hover:text-[var(--st-primary)]" />
            <Link href={`${base}/account`} className="rounded-full p-2 hover:bg-[var(--st-bg)]">
              <User className="size-5" />
            </Link>
            <Link href={`${base}/cart`} className="relative rounded-full p-2 hover:bg-[var(--st-bg)]">
              <ShoppingBag className="size-5" />
              <CartCount
                slug={store.slug}
                className="absolute -end-0.5 -top-0.5 flex size-4.5 items-center justify-center rounded-full bg-[var(--st-accent)] text-[10px] font-bold text-white"
              />
            </Link>
            <details className="relative md:hidden">
              <summary className="flex cursor-pointer list-none rounded-full p-2 hover:bg-[var(--st-bg)]">
                <Menu className="size-5" />
              </summary>
              <nav className="absolute end-0 top-10 z-20 flex w-52 flex-col gap-1 rounded-3xl bg-[var(--st-card)] p-3 text-sm font-semibold shadow-xl ring-1 ring-[var(--st-border)]">
                {categories.map((c) => (
                  <Link key={c.id} href={`${base}/c/${c.slug}`} className="rounded-2xl px-3 py-2 hover:bg-[var(--st-bg)]">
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
      <section className="mx-auto max-w-6xl px-4 pt-6">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-[linear-gradient(135deg,#fef3c7,#ecfccb)] px-6 py-12 md:px-12 md:py-16">
          <span className="absolute -start-10 -top-10 size-40 rounded-full bg-[var(--st-accent)]/25 blur-2xl" />
          <span className="absolute -end-6 bottom-0 size-52 rounded-full bg-[var(--st-primary)]/15 blur-2xl" />
          <div className="relative z-10 grid items-center gap-8 md:grid-cols-2">
            <div>
              <span className="mb-4 inline-block rounded-full bg-[var(--st-accent)]/15 px-4 py-1.5 text-xs font-bold text-[var(--st-accent)]">
                🌿 {locale === 'ar' ? 'جديد هذا الأسبوع' : 'New this week'}
              </span>
              <h1 className="text-4xl leading-tight font-black tracking-tight text-balance md:text-5xl">{title}</h1>
              {subtitle && <p className="mt-4 max-w-md text-sm leading-7 text-[var(--st-muted)]">{subtitle}</p>}
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href={`${base}/products`}
                  className="inline-flex h-12 items-center rounded-full bg-[var(--st-primary)] px-8 text-sm font-bold text-white shadow-lg shadow-[var(--st-primary)]/25 transition-transform hover:scale-105"
                >
                  {locale === 'ar' ? 'يلّا نتسوق' : "Let's shop"}
                </Link>
                <Link
                  href={`${base}/page/about`}
                  className="inline-flex h-12 items-center rounded-full bg-white/70 px-6 text-sm font-bold text-[var(--st-fg)] backdrop-blur"
                >
                  {locale === 'ar' ? 'قصتنا' : 'Our story'}
                </Link>
              </div>
            </div>
            <div className="relative">
              <div className="absolute inset-0 rotate-3 rounded-[2rem] bg-[var(--st-accent)]/30" />
              <ImageBox src={store.heroImageUrl} alt={store.name} className="relative aspect-square w-full overflow-hidden rounded-[2rem] shadow-xl" />
            </div>
          </div>
        </div>
      </section>
    );
  },

  CategoryStrip({ locale, base, categories }) {
    if (!categories.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex gap-3 overflow-x-auto pb-2">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`${base}/c/${c.slug}`}
              className="group flex shrink-0 flex-col items-center gap-2 rounded-3xl bg-[var(--st-card)] px-5 py-4 ring-1 ring-[var(--st-border)] transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <ImageBox src={c.imageUrl} alt={locale === 'ar' ? c.nameAr : c.nameEn} className="size-14 overflow-hidden rounded-full" />
              <span className="text-xs font-bold whitespace-nowrap">{locale === 'ar' ? c.nameAr : c.nameEn}</span>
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
      <div className="group rounded-[var(--st-radius)] bg-[var(--st-card)] p-3 ring-1 ring-[var(--st-border)] transition-all hover:-translate-y-1 hover:shadow-lg">
        <div className="relative">
          <Link href={bestProductHref(base, product)}>
            <ImageBox src={product.images[0]} alt={pName(product, locale)} className="aspect-square w-full overflow-hidden rounded-[calc(var(--st-radius)-0.4rem)]" />
          </Link>
          {discount > 0 && (
            <span className="absolute start-2 top-2 rounded-full bg-[var(--st-accent)] px-2 py-0.5 text-[10px] font-black text-white">
              -{discount}%
            </span>
          )}
        </div>
        <div className="mt-3 px-1">
          <Link href={bestProductHref(base, product)} className="line-clamp-1 text-sm font-bold hover:text-[var(--st-primary)]">
            {pName(product, locale)}
          </Link>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-sm font-black text-[var(--st-primary)]">{money(current, store.currency, locale)}</span>
            {original && <span className="text-[11px] text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</span>}
          </div>
          <AddToCartButton
            slug={store.slug}
            productId={product.id}
            disabled={product.stock <= 0}
            label={product.stock > 0 ? (locale === 'ar' ? '+ أضف' : '+ Add') : locale === 'ar' ? 'خلص' : 'Sold out'}
            className="mt-2.5 w-full rounded-full bg-[var(--st-bg)] py-2 text-xs font-bold text-[var(--st-primary)] ring-1 ring-[var(--st-border)] transition-colors hover:bg-[var(--st-primary)] hover:text-white disabled:opacity-40"
          />
        </div>
      </div>
    );
  },

  ProductGridSection({ store, locale, base, products, title, subtitle, viewAllHref }) {
    if (!products.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black tracking-tight">{title} <span className="text-[var(--st-accent)]">✦</span></h2>
            {subtitle && <p className="mt-1 text-sm text-[var(--st-muted)]">{subtitle}</p>}
          </div>
          {viewAllHref && (
            <Link href={viewAllHref} className="rounded-full bg-white px-4 py-2 text-xs font-bold shadow-sm ring-1 ring-[var(--st-border)] hover:text-[var(--st-primary)]">
              {locale === 'ar' ? 'شوف الكل' : 'See all'}
            </Link>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {products.map((p) => (
            <fresh.ProductCard key={p.id} store={store} locale={locale} base={base} categories={[]} product={p} />
          ))}
        </div>
      </section>
    );
  },

  Footer({ store, locale, base, pages }) {
    return (
      <footer className="mx-auto max-w-6xl px-4 pt-10 pb-8">
        <div className="rounded-[2.5rem] bg-[var(--st-card)] p-8 ring-1 ring-[var(--st-border)] md:p-12">
          <div className="grid gap-10 md:grid-cols-3">
            <div>
              <p className="text-lg font-black">{store.name} 🛍️</p>
              <p className="mt-2 text-sm text-[var(--st-muted)]">
                {locale === 'ar' ? 'منتجات تفرّح القلب، توصيل سريع.' : 'Joyful products, fast delivery.'}
              </p>
            </div>
            <div>
              <p className="mb-3 text-sm font-bold">{locale === 'ar' ? 'روابط سريعة' : 'Quick links'}</p>
              <ul className="space-y-2 text-sm text-[var(--st-muted)]">
                {pages.map((p) => (
                  <li key={p.slug}>
                    <Link href={`${base}/page/${p.slug}`} className="hover:text-[var(--st-primary)]">
                      {p.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:text-end">
              <p className="mb-3 text-sm font-bold">{locale === 'ar' ? 'تواصل معنا' : 'Get in touch'}</p>
              {store.contactPhone && <p className="text-sm text-[var(--st-muted)]" dir="ltr">{store.contactPhone}</p>}
              {store.contactEmail && <p className="text-sm text-[var(--st-muted)]">{store.contactEmail}</p>}
              <LanguageSwitch locale={locale} className="mt-4 inline-block rounded-full bg-[var(--st-bg)] px-3 py-1.5 text-xs font-bold hover:text-[var(--st-primary)]" />
            </div>
          </div>
          <p className="mt-10 border-t border-[var(--st-border)] pt-5 text-center text-xs text-[var(--st-muted)]">
            Powered by Dukkan · {new Date().getFullYear()}
          </p>
        </div>
      </footer>
    );
  },
};

export default fresh;
