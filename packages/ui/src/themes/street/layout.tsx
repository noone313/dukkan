// FIX: street theme - layout (AnnouncementBar marquee, Header, Footer)
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Menu, Search, User, X } from 'lucide-react';
import type { AnnouncementProps, ThemeFooterProps, ThemeHeaderProps } from '../types';
import { CartTrigger, LanguageSwitch, SearchBox, ThemedImage } from '../shared';
import { ThemeButton } from '../../primitives';
import { streetOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function AnnouncementBar({ store, locale }: AnnouncementProps) {
  const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
  const opts = streetOptions(store);
  if (!text) return null;
  if (!opts.marquee) {
    return (
      <div
        data-testid="street-marquee"
        data-marquee="off"
        className="border-b-2 border-[var(--st-primary)] bg-[var(--st-accent)] px-4 py-2 text-center text-[11px] font-extrabold uppercase text-[var(--st-accent-fg)]"
      >
        {text}
      </div>
    );
  }
  return (
    <div
      data-testid="street-marquee"
      data-marquee="on"
      className="overflow-hidden border-b-2 border-[var(--st-primary)] bg-[var(--st-accent)] py-2 text-[var(--st-accent-fg)]"
    >
      <span className="sr-only">{text}</span>
      <div className="st-marquee flex w-max" dir="ltr" aria-hidden>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className="flex items-center whitespace-nowrap px-5 text-[11px] font-extrabold uppercase">
                {text}
                <span className="ms-10 inline-block size-2 bg-[var(--st-accent-fg)]" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Header({ store, locale, base, categories, pages }: ThemeHeaderProps) {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const links = [
    { href: `${base}/products`, label: t(locale, 'المنتجات', 'Shop') },
    ...categories.slice(0, 3).map((c) => ({ href: `${base}/c/${c.slug}`, label: locale === 'ar' ? c.nameAr : c.nameEn })),
    ...pages.slice(0, 2).map((p) => ({ href: `${base}/page/${p.slug}`, label: p.title })),
  ];
  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-[var(--st-primary)] bg-[var(--st-bg)] text-[var(--st-fg)]">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-3 px-4 md:px-8">
          <div className="flex items-center gap-2">
            <ThemeButton
              bare
              type="button"
              onClick={() => setMenu(true)}
              className="inline-flex size-10 items-center justify-center border-2 border-[var(--st-primary)] md:hidden"
              aria-label={t(locale, 'القائمة', 'Menu')}
            >
              <Menu className="size-5" strokeWidth={2.4} />
            </ThemeButton>
            <Link href={base} className="inline-flex min-h-10 items-center">
              {store.logoUrl ? (
                <ThemedImage src={store.logoUrl} alt={store.name} className="h-9 w-24" sizes="96px" imgClassName="object-contain" />
              ) : (
                <span className="font-[family-name:var(--st-font-display)] text-2xl font-black uppercase leading-none tracking-[-0.03em] md:text-[1.75rem]">
                  {store.name}
                </span>
              )}
            </Link>
          </div>
          <nav className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="inline-flex min-h-10 items-center border-2 border-transparent px-3 text-[12px] font-extrabold uppercase transition-colors hover:border-[var(--st-primary)] hover:bg-[var(--st-primary)] hover:text-[var(--st-primary-fg)]"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <ThemeButton
              bare
              type="button"
              onClick={() => setSearch(true)}
              className="inline-flex size-10 items-center justify-center border-2 border-transparent hover:border-[var(--st-primary)]"
              aria-label={t(locale, 'بحث', 'Search')}
            >
              <Search className="size-5" strokeWidth={2.2} />
            </ThemeButton>
            <LanguageSwitch
              locale={locale}
              className="hidden min-h-10 items-center px-2 text-[11px] font-extrabold uppercase underline-offset-4 hover:underline sm:inline-flex"
            />
            <Link
              href={`${base}/account`}
              className="hidden size-10 items-center justify-center border-2 border-transparent hover:border-[var(--st-primary)] sm:inline-flex"
              aria-label={t(locale, 'حسابي', 'Account')}
            >
              <User className="size-5" strokeWidth={2.2} />
            </Link>
            <CartTrigger
              slug={store.slug}
              iconClassName="block size-5"
              className="size-10 justify-center border-2 border-transparent hover:border-[var(--st-primary)]"
            />
          </div>
        </div>
      </header>

      {menu ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--st-primary)] text-[var(--st-primary-fg)]">
          <div className="mx-auto max-w-4xl px-5 py-6">
            <div className="flex items-center justify-between border-b-2 border-current pb-4">
              <span className="font-[family-name:var(--st-font-display)] text-2xl font-black uppercase">{store.name}</span>
              <ThemeButton
                bare
                type="button"
                onClick={() => setMenu(false)}
                className="inline-flex size-11 items-center justify-center border-2 border-current"
                aria-label={t(locale, 'إغلاق', 'Close')}
              >
                <X className="size-5" strokeWidth={2.4} />
              </ThemeButton>
            </div>
            <nav className="flex flex-col py-6">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenu(false)}
                  className="flex min-h-14 items-center justify-between border-b-2 border-[color-mix(in_srgb,var(--st-primary-fg)_25%,transparent)] py-3 font-[family-name:var(--st-font-display)] text-4xl font-black uppercase leading-none hover:text-[var(--st-accent)]"
                >
                  {l.label}
                  <ArrowRight className="size-6 rtl:rotate-180" strokeWidth={2.4} />
                </Link>
              ))}
            </nav>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm font-extrabold uppercase">
              <Link href={`${base}/account`} onClick={() => setMenu(false)} className="hover:text-[var(--st-accent)]">
                {t(locale, 'حسابي', 'My account')}
              </Link>
              <LanguageSwitch locale={locale} className="hover:text-[var(--st-accent)]" />
            </div>
          </div>
        </div>
      ) : null}

      {search ? (
        <div className="fixed inset-0 z-50 bg-[var(--st-bg)] px-4 pt-24">
          <ThemeButton
            bare
            type="button"
            onClick={() => setSearch(false)}
            className="absolute end-4 top-4 inline-flex size-11 items-center justify-center border-2 border-[var(--st-primary)]"
            aria-label={t(locale, 'إغلاق', 'Close')}
          >
            <X className="size-5" strokeWidth={2.4} />
          </ThemeButton>
          <div className="mx-auto w-full max-w-2xl">
            <p className="mb-6 text-[12px] font-extrabold uppercase text-[var(--st-muted)]">
              {t(locale, 'ابحث في المتجر', 'Search the store')}
            </p>
            <SearchBox
              slug={store.slug}
              base={base}
              locale={locale}
              currency={store.currency}
              inputClassName="border-2 border-[var(--st-primary)] bg-[var(--st-card)] px-4 py-3 font-[family-name:var(--st-font-display)] text-2xl font-black"
              placeholder={t(locale, 'اسم المنتج…', 'Product name…')}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}

export function Footer({ store, locale, base, categories, pages }: ThemeFooterProps) {
  return (
    <footer className="border-t-2 border-[var(--st-primary)] bg-[var(--st-primary)] text-[var(--st-primary-fg)]">
      <div className="mx-auto max-w-[1400px] px-4 py-14 md:px-8">
        <div className="grid gap-10 md:grid-cols-[1.2fr_0.8fr_0.8fr]">
          <div>
            <p className="font-[family-name:var(--st-font-display)] text-5xl font-black uppercase leading-[0.9] tracking-[-0.04em] md:text-7xl">
              {store.name}
            </p>
            <p className="mt-5 max-w-sm text-sm font-semibold leading-7 opacity-80">
              {t(locale, 'ملابس شارع محدودة الإصدار. تُشحن بسرعة، وتوصل بستايل.', 'Limited-run streetwear. Shipped fast, worn loud.')}
            </p>
          </div>
          <nav className="flex flex-col gap-1" aria-label={t(locale, 'الأقسام', 'Categories')}>
            <p className="mb-2 text-[11px] font-extrabold uppercase text-[var(--st-accent)]">{t(locale, 'تسوق', 'Shop')}</p>
            <Link href={`${base}/products`} className="inline-flex min-h-8 items-center text-sm font-bold uppercase hover:text-[var(--st-accent)]">
              {t(locale, 'كل المنتجات', 'All products')}
            </Link>
            {categories.slice(0, 5).map((c) => (
              <Link
                key={c.id}
                href={`${base}/c/${c.slug}`}
                className="inline-flex min-h-8 items-center text-sm font-bold uppercase hover:text-[var(--st-accent)]"
              >
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col gap-1">
            <p className="mb-2 text-[11px] font-extrabold uppercase text-[var(--st-accent)]">{t(locale, 'المتجر', 'Store')}</p>
            {pages.slice(0, 4).map((p) => (
              <Link key={p.slug} href={`${base}/page/${p.slug}`} className="inline-flex min-h-8 items-center text-sm font-bold hover:text-[var(--st-accent)]">
                {p.title}
              </Link>
            ))}
            <Link href={`${base}/account`} className="inline-flex min-h-8 items-center text-sm font-bold uppercase hover:text-[var(--st-accent)]">
              {t(locale, 'حسابي', 'My account')}
            </Link>
            <LanguageSwitch locale={locale} className="inline-flex min-h-8 items-center text-sm font-bold uppercase hover:text-[var(--st-accent)]" />
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t-2 border-[color-mix(in_srgb,var(--st-primary-fg)_25%,transparent)] pt-5 text-[11px] font-bold uppercase sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {store.name} — {t(locale, 'جميع الحقوق محفوظة', 'All rights reserved')}</span>
          {store.contactEmail ? <span dir="ltr">{store.contactEmail}</span> : null}
        </div>
      </div>
    </footer>
  );
}
