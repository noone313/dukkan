// FIX: food theme - layout (AnnouncementBar, warm Header, Footer)
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Menu, Search, User, X } from 'lucide-react';
import type { AnnouncementProps, ThemeFooterProps, ThemeHeaderProps } from '../types';
import { CartTrigger, LanguageSwitch, SearchBox, ThemedImage } from '../shared';
import { ThemeButton } from '../../primitives';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function AnnouncementBar({ store, locale }: AnnouncementProps) {
  const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
  if (!text) return null;
  return (
    <div className="bg-[var(--st-primary)] px-4 py-2 text-center text-[12px] font-bold text-[var(--st-primary-fg)]">
      {text}
    </div>
  );
}

export function Header({ store, locale, base, categories, pages }: ThemeHeaderProps) {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const links = [
    { href: `${base}/products`, label: t(locale, 'القائمة', 'Menu') },
    ...categories.slice(0, 3).map((c) => ({ href: `${base}/c/${c.slug}`, label: locale === 'ar' ? c.nameAr : c.nameEn })),
    ...pages.slice(0, 2).map((p) => ({ href: `${base}/page/${p.slug}`, label: p.title })),
  ];
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-bg)_92%,transparent)] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-6">
          <div className="flex items-center gap-2">
            <ThemeButton
              bare
              type="button"
              onClick={() => setMenu(true)}
              className="inline-flex size-10 items-center justify-center rounded-full border border-[var(--st-border)] bg-[var(--st-card)] text-[var(--st-fg)] md:hidden"
              aria-label={t(locale, 'القائمة', 'Menu')}
            >
              <Menu className="size-5" strokeWidth={2} />
            </ThemeButton>
            <Link href={base} className="inline-flex min-h-10 items-center">
              {store.logoUrl ? (
                <ThemedImage src={store.logoUrl} alt={store.name} className="h-9 w-24" sizes="96px" imgClassName="object-contain" />
              ) : (
                <span className="font-[family-name:var(--st-font-display)] text-xl font-extrabold tracking-tight text-[var(--st-primary)] md:text-2xl">
                  {store.name}
                </span>
              )}
            </Link>
          </div>
          <nav className="hidden items-center gap-1 lg:flex" aria-label={t(locale, 'التنقل', 'Navigation')}>
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="inline-flex min-h-10 items-center rounded-full px-3 text-[13px] font-semibold text-[var(--st-fg)] transition-colors hover:bg-[var(--st-band)] hover:text-[var(--st-primary)]"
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
              className="inline-flex size-10 items-center justify-center rounded-full text-[var(--st-fg)] hover:bg-[var(--st-band)]"
              aria-label={t(locale, 'بحث', 'Search')}
            >
              <Search className="size-5" strokeWidth={2} />
            </ThemeButton>
            <LanguageSwitch
              locale={locale}
              className="hidden min-h-10 items-center rounded-full px-2 text-[12px] font-semibold text-[var(--st-muted)] hover:text-[var(--st-fg)] sm:inline-flex"
            />
            <Link
              href={`${base}/account`}
              className="hidden size-10 items-center justify-center rounded-full text-[var(--st-fg)] hover:bg-[var(--st-band)] sm:inline-flex"
              aria-label={t(locale, 'حسابي', 'Account')}
            >
              <User className="size-5" strokeWidth={2} />
            </Link>
            <CartTrigger
              slug={store.slug}
              iconClassName="block size-5"
              className="size-10 justify-center rounded-full text-[var(--st-fg)] hover:bg-[var(--st-band)]"
            />
          </div>
        </div>
      </header>

      {menu ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--st-bg)]">
          <div className="mx-auto max-w-2xl px-5 py-6">
            <div className="flex items-center justify-between border-b border-[var(--st-border)] pb-4">
              <span className="font-[family-name:var(--st-font-display)] text-xl font-extrabold text-[var(--st-primary)]">{store.name}</span>
              <ThemeButton
                bare
                type="button"
                onClick={() => setMenu(false)}
                className="inline-flex size-11 items-center justify-center rounded-full border border-[var(--st-border)] bg-[var(--st-card)]"
                aria-label={t(locale, 'إغلاق', 'Close')}
              >
                <X className="size-5" strokeWidth={2} />
              </ThemeButton>
            </div>
            <nav className="flex flex-col py-4" aria-label={t(locale, 'التنقل', 'Navigation')}>
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenu(false)}
                  className="flex min-h-14 items-center justify-between border-b border-[var(--st-border)] py-3 font-[family-name:var(--st-font-display)] text-2xl font-extrabold leading-none text-[var(--st-fg)] hover:text-[var(--st-primary)]"
                >
                  {l.label}
                  <ArrowRight className="size-5 rtl:rotate-180" strokeWidth={2.2} />
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-6 text-[13px] font-semibold">
              <Link href={`${base}/account`} onClick={() => setMenu(false)} className="inline-flex min-h-9 items-center text-[var(--st-primary)]">
                {t(locale, 'حسابي', 'My account')}
              </Link>
              <LanguageSwitch locale={locale} className="inline-flex min-h-9 items-center text-[var(--st-muted)]" />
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
            className="absolute end-4 top-4 inline-flex size-11 items-center justify-center rounded-full border border-[var(--st-border)] bg-[var(--st-card)]"
            aria-label={t(locale, 'إغلاق', 'Close')}
          >
            <X className="size-5" strokeWidth={2} />
          </ThemeButton>
          <div className="mx-auto w-full max-w-xl">
            <p className="mb-5 font-[family-name:var(--st-font-display)] text-xl font-extrabold text-[var(--st-fg)]">
              {t(locale, 'ابحث في القائمة', 'Search the menu')}
            </p>
            <SearchBox
              slug={store.slug}
              base={base}
              locale={locale}
              currency={store.currency}
              inputClassName="rounded-full border border-[var(--st-border)] bg-[var(--st-card)] px-5 py-3 text-base"
              placeholder={t(locale, 'اسم الطبق…', 'Dish name…')}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}

export function Footer({ store, locale, base, categories, pages }: ThemeFooterProps) {
  return (
    <footer className="mt-auto bg-[var(--st-primary)] text-[var(--st-primary-fg)]">
      <div className="mx-auto max-w-6xl px-4 py-12 md:px-6">
        <div className="grid gap-10 md:grid-cols-[1.2fr_0.8fr_0.8fr]">
          <div>
            <p className="font-[family-name:var(--st-font-display)] text-3xl font-extrabold leading-tight tracking-tight md:text-4xl">
              {store.name}
            </p>
            <p className="mt-4 max-w-xs text-sm font-medium leading-7 opacity-85">
              {t(locale, 'مكونات طازجة ووصفات دافئة تصلك ساخنة.', 'Fresh ingredients and warm recipes delivered hot.')}
            </p>
            {store.contactEmail ? <p dir="ltr" className="mt-3 text-start text-[13px] opacity-80">{store.contactEmail}</p> : null}
          </div>
          <nav className="flex flex-col" aria-label={t(locale, 'الأقسام', 'Categories')}>
            <p className="mb-2 text-[13px] font-extrabold opacity-90">{t(locale, 'القائمة', 'Menu')}</p>
            <Link href={`${base}/products`} className="inline-flex min-h-8 items-center text-sm font-semibold opacity-90 hover:opacity-100">
              {t(locale, 'كل المنتجات', 'All products')}
            </Link>
            {categories.slice(0, 5).map((c) => (
              <Link key={c.id} href={`${base}/c/${c.slug}`} className="inline-flex min-h-8 items-center text-sm font-semibold opacity-90 hover:opacity-100">
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col">
            <p className="mb-2 text-[13px] font-extrabold opacity-90">{t(locale, 'المتجر', 'Store')}</p>
            {pages.slice(0, 4).map((p) => (
              <Link key={p.slug} href={`${base}/page/${p.slug}`} className="inline-flex min-h-8 items-center text-sm font-semibold opacity-90 hover:opacity-100">
                {p.title}
              </Link>
            ))}
            <Link href={`${base}/account`} className="inline-flex min-h-8 items-center text-sm font-semibold opacity-90 hover:opacity-100">
              {t(locale, 'حسابي', 'My account')}
            </Link>
            <LanguageSwitch locale={locale} className="inline-flex min-h-8 items-center text-sm font-semibold opacity-90 hover:opacity-100" />
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-[color-mix(in_srgb,var(--st-primary-fg)_25%,transparent)] pt-5 text-[12px] font-medium opacity-85 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {store.name} — {t(locale, 'جميع الحقوق محفوظة', 'All rights reserved')}</span>
          {store.contactPhone ? <span dir="ltr">{store.contactPhone}</span> : null}
        </div>
      </div>
    </footer>
  );
}
