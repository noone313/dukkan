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

const gold = 'text-[var(--st-primary)]';

const luxury: ThemeDefinition = {
  id: 'luxury',
  name: 'Luxury',
  tokens: {
    bg: '#121210',
    fg: '#f4efe6',
    muted: '#a39a8a',
    card: '#1c1a17',
    border: '#3a352c',
    primary: '#c9a227',
    primaryFg: '#121210',
    accent: '#8a6d1f',
    radius: '0px',
  },

  AnnouncementBar({ store, locale }) {
    const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
    if (!text) return null;
    return (
      <div className="border-b border-[var(--st-border)] bg-[var(--st-card)] px-4 py-2 text-center text-[10px] tracking-[0.35em] uppercase">
        <span className={gold}>✦</span> <span className="text-[var(--st-muted)]">{text}</span> <span className={gold}>✦</span>
      </div>
    );
  },

  Header({ store, locale, base, categories }) {
    return (
      <header className="border-b border-[var(--st-border)] bg-[var(--st-bg)]">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex h-20 items-center justify-between gap-6">
            <div className="flex items-center gap-10">
              <Link href={base || '/'} className="flex items-center gap-3">
                {store.logoUrl && <ImageBox src={store.logoUrl} alt={store.name} className="size-10 overflow-hidden" />}
                <span className="font-serif text-xl tracking-[0.3em] uppercase">{store.name}</span>
              </Link>
            </div>
            <div className="flex items-center gap-5 text-[var(--st-muted)]">
              <LanguageSwitch locale={locale} className="text-[11px] tracking-widest uppercase hover:text-[var(--st-primary)]" />
              <Link href={`${base}/account`} className="hover:text-[var(--st-primary)]">
                <User className="size-4" />
              </Link>
              <Link href={`${base}/cart`} className="relative hover:text-[var(--st-primary)]">
                <ShoppingBag className="size-4" />
                <CartCount
                  slug={store.slug}
                  className="absolute -end-2 -top-2 flex size-4 items-center justify-center rounded-full bg-[var(--st-primary)] text-[9px] font-bold text-[var(--st-primary-fg)]"
                />
              </Link>
              <details className="relative lg:hidden">
                <summary className="flex cursor-pointer list-none">
                  <Menu className="size-5" />
                </summary>
                <nav className="absolute end-0 top-8 z-20 flex w-52 flex-col gap-3 border border-[var(--st-border)] bg-[var(--st-card)] p-5 text-sm">
                  {categories.map((c) => (
                    <Link key={c.id} href={`${base}/c/${c.slug}`} className="text-[var(--st-fg)] hover:text-[var(--st-primary)]">
                      {locale === 'ar' ? c.nameAr : c.nameEn}
                    </Link>
                  ))}
                </nav>
              </details>
            </div>
          </div>
          <nav className="hidden items-center justify-center gap-10 border-t border-[var(--st-border)]/60 py-3 text-[11px] tracking-[0.25em] uppercase lg:flex">
            {categories.slice(0, 6).map((c) => (
              <Link key={c.id} href={`${base}/c/${c.slug}`} className="text-[var(--st-muted)] transition-colors hover:text-[var(--st-primary)]">
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
            <form action={`${base}/search`} className="flex items-center gap-2">
              <Search className="size-3 text-[var(--st-muted)]" />
              <input name="q" placeholder={locale === 'ar' ? 'ابحث…' : 'Search…'} className="w-24 border-b border-transparent bg-transparent text-[10px] tracking-wider outline-none focus:border-[var(--st-primary)]" />
            </form>
          </nav>
        </div>
      </header>
    );
  },

  Hero({ store, locale, base }) {
    const title = locale === 'ar' ? store.heroTitleAr : store.heroTitleEn;
    const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
    return (
      <section className="relative">
        <ImageBox src={store.heroImageUrl} alt={store.name} className="h-[520px] w-full overflow-hidden" imgClassName="opacity-50" />
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-[var(--st-bg)] via-transparent to-[var(--st-bg)]/60 px-6 text-center">
          <p className="mb-6 text-[10px] tracking-[0.5em] text-[var(--st-primary)] uppercase">{store.name}</p>
          <h1 className="max-w-3xl font-serif text-4xl leading-tight text-balance md:text-6xl">{title}</h1>
          <div className="my-6 h-px w-16 bg-[var(--st-primary)]/60" />
          {subtitle && <p className="max-w-xl text-sm leading-7 text-[var(--st-muted)]">{subtitle}</p>}
          <Link
            href={`${base}/products`}
            className="mt-8 inline-flex h-12 items-center border border-[var(--st-primary)] px-10 text-[11px] tracking-[0.3em] uppercase transition-colors hover:bg-[var(--st-primary)] hover:text-[var(--st-primary-fg)]"
          >
            {locale === 'ar' ? 'اكتشف المجموعة' : 'Discover the collection'}
          </Link>
        </div>
      </section>
    );
  },

  CategoryStrip({ locale, base, categories }) {
    if (!categories.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-4 py-16">
        <p className="mb-8 text-center text-[10px] tracking-[0.4em] text-[var(--st-muted)] uppercase">
          {locale === 'ar' ? 'المجموعات' : 'Collections'}
        </p>
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {categories.slice(0, 4).map((c) => (
            <Link key={c.id} href={`${base}/c/${c.slug}`} className="group">
              <div className="border border-[var(--st-border)] p-2 transition-colors group-hover:border-[var(--st-primary)]/70">
                <ImageBox src={c.imageUrl} alt={locale === 'ar' ? c.nameAr : c.nameEn} className="aspect-square w-full overflow-hidden" imgClassName="opacity-85 transition-opacity group-hover:opacity-100" />
              </div>
              <p className="mt-4 text-center text-[11px] tracking-[0.25em] uppercase group-hover:text-[var(--st-primary)]">
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </p>
            </Link>
          ))}
        </div>
      </section>
    );
  },

  ProductCard({ store, locale, base, product }) {
    const { current, original } = effectivePrice(product);
    return (
      <div className="group">
        <div className="border border-[var(--st-border)] p-2 transition-colors group-hover:border-[var(--st-primary)]/60">
          <Link href={bestProductHref(base, product)}>
            <ImageBox src={product.images[0]} alt={pName(product, locale)} className="aspect-square w-full overflow-hidden" imgClassName="opacity-90 transition-opacity group-hover:opacity-100" />
          </Link>
        </div>
        <div className="mt-4 text-center">
          <Link href={bestProductHref(base, product)} className="font-serif text-base transition-colors hover:text-[var(--st-primary)]">
            {pName(product, locale)}
          </Link>
          <div className="mt-1.5 flex items-baseline justify-center gap-2 text-sm">
            <span className={gold}>{money(current, store.currency, locale)}</span>
            {original && <span className="text-xs text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</span>}
          </div>
          <AddToCartButton
            slug={store.slug}
            productId={product.id}
            disabled={product.stock <= 0}
            label={product.stock > 0 ? (locale === 'ar' ? 'أضف للسلة' : 'Add to cart') : locale === 'ar' ? 'نفد المخزون' : 'Sold out'}
            className="mt-3 w-full border border-[var(--st-border)] py-2 text-[10px] tracking-[0.25em] uppercase transition-colors hover:border-[var(--st-primary)] hover:text-[var(--st-primary)] disabled:opacity-40"
          />
        </div>
      </div>
    );
  },

  ProductGridSection({ store, locale, base, products, title, subtitle, viewAllHref }) {
    if (!products.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-10 text-center">
          <h2 className="font-serif text-3xl">{title}</h2>
          <div className="mx-auto mt-4 h-px w-12 bg-[var(--st-primary)]/60" />
          {subtitle && <p className="mt-3 text-xs tracking-widest text-[var(--st-muted)]">{subtitle}</p>}
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-4">
          {products.map((p) => (
            <luxury.ProductCard key={p.id} store={store} locale={locale} base={base} categories={[]} product={p} />
          ))}
        </div>
        {viewAllHref && (
          <div className="mt-12 text-center">
            <Link href={viewAllHref} className="text-[10px] tracking-[0.35em] text-[var(--st-muted)] uppercase hover:text-[var(--st-primary)]">
              {locale === 'ar' ? 'عرض المجموعة كاملة' : 'View full collection'}
            </Link>
          </div>
        )}
      </section>
    );
  },

  Footer({ store, locale, base, pages }) {
    return (
      <footer className="border-t border-[var(--st-border)] bg-[var(--st-card)]">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 text-center md:grid-cols-3 md:text-start">
          <div>
            <p className="font-serif text-lg tracking-[0.3em] uppercase">{store.name}</p>
            <p className="mt-4 text-xs leading-6 text-[var(--st-muted)]">
              {locale === 'ar' ? 'قطع مختارة بعناية، بكميات محدودة.' : 'Curated pieces in limited quantities.'}
            </p>
          </div>
          <div className="md:text-center">
            <p className="mb-4 text-[10px] tracking-[0.3em] text-[var(--st-muted)] uppercase">{locale === 'ar' ? 'روابط' : 'Links'}</p>
            <ul className="space-y-2.5 text-xs">
              {pages.map((p) => (
                <li key={p.slug}>
                  <Link href={`${base}/page/${p.slug}`} className="text-[var(--st-fg)]/80 hover:text-[var(--st-primary)]">
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="md:text-end">
            <p className="mb-4 text-[10px] tracking-[0.3em] text-[var(--st-muted)] uppercase">{locale === 'ar' ? 'تواصل' : 'Contact'}</p>
            {store.contactPhone && <p className="text-xs text-[var(--st-fg)]/80" dir="ltr">{store.contactPhone}</p>}
            {store.contactEmail && <p className="text-xs text-[var(--st-fg)]/80">{store.contactEmail}</p>}
            <LanguageSwitch locale={locale} className="mt-6 inline-block text-[10px] tracking-widest text-[var(--st-muted)] uppercase hover:text-[var(--st-primary)]" />
          </div>
        </div>
        <div className="border-t border-[var(--st-border)] py-5 text-center text-[10px] tracking-[0.2em] text-[var(--st-muted)] uppercase">
          Powered by Dukkan · {new Date().getFullYear()}
        </div>
      </footer>
    );
  },
};

export default luxury;
