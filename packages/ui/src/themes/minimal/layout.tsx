// FIX: minimal theme - layout (quiet AnnouncementBar, text-first Header center/split, Footer)
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { X } from 'lucide-react';
import type { AnnouncementProps, ThemeFooterProps, ThemeHeaderProps } from '../types';
import { CartTrigger, LanguageSwitch, SearchBox, ThemedImage } from '../shared';
import { ThemeButton } from '../../primitives';
import { minimalOptions } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function AnnouncementBar({ store, locale }: AnnouncementProps) {
  const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
  if (!text) return null;
  return (
    <div className="border-b border-[var(--st-border)] bg-[var(--st-bg)] px-4 py-2 text-center text-[11px] tracking-[0.06em] text-[var(--st-muted)]">
      {text}
    </div>
  );
}

export function Header({ store, locale, base, categories, pages }: ThemeHeaderProps) {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const opts = minimalOptions(store);
  const links = [
    { href: `${base}/products`, label: t(locale, 'المنتجات', 'Shop') },
    ...categories.slice(0, 3).map((c) => ({ href: `${base}/c/${c.slug}`, label: locale === 'ar' ? c.nameAr : c.nameEn })),
    ...pages.slice(0, 2).map((p) => ({ href: `${base}/page/${p.slug}`, label: p.title })),
  ];
  const logo = store.logoUrl ? (
    <ThemedImage src={store.logoUrl} alt={store.name} className="h-7 w-20" sizes="80px" imgClassName="object-contain" />
  ) : (
    <span className="font-[family-name:var(--st-font-display)] text-[13px] font-semibold uppercase tracking-[0.24em]">{store.name}</span>
  );
  const menuButton = (
    <ThemeButton
      bare
      type="button"
      onClick={() => setMenu(true)}
      className="min-h-8 text-[12px] text-[var(--st-fg)] underline-offset-4 hover:underline md:hidden"
    >
      {t(locale, 'القائمة', 'Menu')}
    </ThemeButton>
  );
  const searchButton = (
    <ThemeButton
      bare
      type="button"
      onClick={() => setSearch(true)}
      className="hidden min-h-8 text-[12px] text-[var(--st-muted)] underline-offset-4 hover:text-[var(--st-fg)] hover:underline md:inline-flex"
    >
      {t(locale, 'بحث', 'Search')}
    </ThemeButton>
  );
  const icons = (
    <>
      <LanguageSwitch locale={locale} className="min-h-8 text-[12px] text-[var(--st-muted)] underline-offset-4 hover:text-[var(--st-fg)] hover:underline" />
      <Link href={`${base}/account`} className="hidden min-h-8 text-[12px] text-[var(--st-muted)] underline-offset-4 hover:text-[var(--st-fg)] hover:underline sm:inline-flex sm:items-center">
        {t(locale, 'حسابي', 'Account')}
      </Link>
      <CartTrigger slug={store.slug} iconClassName="block size-[17px]" className="min-h-8 min-w-8 justify-center text-[var(--st-fg)] hover:text-[var(--st-muted)]" />
    </>
  );

  return (
    <>
      <header
        className="sticky top-0 z-40 border-b border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-bg)_94%,transparent)] backdrop-blur-sm"
        data-testid="minimal-header"
        data-header-style={opts.headerStyle}
      >
        {opts.headerStyle === 'center' ? (
          <div className="mx-auto max-w-6xl px-5">
            <div className="grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div className="flex items-center gap-4">
                {menuButton}
                {searchButton}
              </div>
              <Link href={base} className="inline-flex min-h-8 items-center justify-center">{logo}</Link>
              <div className="flex items-center justify-end gap-4">{icons}</div>
            </div>
            <nav className="hidden items-center justify-center gap-7 pb-4 text-[12px] text-[var(--st-muted)] md:flex" aria-label={t(locale, 'التنقل', 'Navigation')}>
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="inline-flex min-h-6 items-center underline-offset-4 transition-colors hover:text-[var(--st-fg)] hover:underline">
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        ) : (
          <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-5 py-3">
            {menuButton}
            <Link href={base} className="inline-flex min-h-8 items-center">{logo}</Link>
            <nav className="hidden flex-1 items-center gap-7 text-[12px] text-[var(--st-muted)] md:flex" aria-label={t(locale, 'التنقل', 'Navigation')}>
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="inline-flex min-h-6 items-center underline-offset-4 transition-colors hover:text-[var(--st-fg)] hover:underline">
                  {l.label}
                </Link>
              ))}
            </nav>
            <div className="ms-auto flex items-center gap-4">
              {searchButton}
              {icons}
            </div>
          </div>
        )}
      </header>

      {menu ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--st-bg)]">
          <div className="mx-auto max-w-2xl px-5 py-6">
            <div className="flex items-center justify-between border-b border-[var(--st-border)] pb-4">
              <span className="font-[family-name:var(--st-font-display)] text-[12px] font-semibold uppercase tracking-[0.24em]">{store.name}</span>
              <ThemeButton bare type="button" onClick={() => setMenu(false)} className="inline-flex min-h-9 items-center gap-1 text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]" aria-label={t(locale, 'إغلاق', 'Close')}>
                <X className="size-4" strokeWidth={1.4} />
                {t(locale, 'إغلاق', 'Close')}
              </ThemeButton>
            </div>
            <nav className="flex flex-col py-4">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenu(false)}
                  className="flex min-h-12 items-center border-b border-[var(--st-border)] py-3 text-[15px] text-[var(--st-fg)] hover:text-[var(--st-muted)]"
                >
                  {l.label}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-6 text-[12px] text-[var(--st-muted)]">
              <Link href={`${base}/account`} onClick={() => setMenu(false)} className="inline-flex min-h-8 items-center underline-offset-4 hover:underline">
                {t(locale, 'حسابي', 'My account')}
              </Link>
              <LanguageSwitch locale={locale} className="inline-flex min-h-8 items-center underline-offset-4 hover:underline" />
            </div>
          </div>
        </div>
      ) : null}

      {search ? (
        <div className="fixed inset-0 z-50 bg-[var(--st-bg)] px-5 pt-24">
          <ThemeButton bare type="button" onClick={() => setSearch(false)} className="absolute end-5 top-5 inline-flex min-h-9 items-center gap-1 text-[12px] text-[var(--st-muted)]" aria-label={t(locale, 'إغلاق', 'Close')}>
            <X className="size-4" strokeWidth={1.4} />
            {t(locale, 'إغلاق', 'Close')}
          </ThemeButton>
          <div className="mx-auto w-full max-w-xl">
            <p className="mb-5 text-[11px] tracking-[0.14em] text-[var(--st-muted)] uppercase">{t(locale, 'ابحث في المتجر', 'Search the store')}</p>
            <SearchBox
              slug={store.slug}
              base={base}
              locale={locale}
              currency={store.currency}
              inputClassName="border-b border-[var(--st-border)] bg-transparent px-0 py-3 text-lg"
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
    <footer className="border-t border-[var(--st-border)] bg-[var(--st-bg)]">
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-[1.4fr_0.8fr_0.8fr]">
          <div>
            <p className="font-[family-name:var(--st-font-display)] text-[13px] font-semibold uppercase tracking-[0.24em]">{store.name}</p>
            <p className="mt-3 max-w-xs text-[12px] leading-6 text-[var(--st-muted)]">
              {t(locale, 'أساسيات يومية بتصميم نظيف وخامات مختارة.', 'Everyday essentials with clean design and considered materials.')}
            </p>
            {store.contactEmail ? <p dir="ltr" className="mt-3 text-start text-[12px] text-[var(--st-muted)]">{store.contactEmail}</p> : null}
          </div>
          <nav className="flex flex-col" aria-label={t(locale, 'الأقسام', 'Categories')}>
            <p className="mb-2 text-[11px] text-[var(--st-fg)]">{t(locale, 'تسوق', 'Shop')}</p>
            <Link href={`${base}/products`} className="inline-flex min-h-7 items-center text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]">
              {t(locale, 'كل المنتجات', 'All products')}
            </Link>
            {categories.slice(0, 5).map((c) => (
              <Link key={c.id} href={`${base}/c/${c.slug}`} className="inline-flex min-h-7 items-center text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]">
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col">
            <p className="mb-2 text-[11px] text-[var(--st-fg)]">{t(locale, 'المتجر', 'Store')}</p>
            {pages.slice(0, 4).map((p) => (
              <Link key={p.slug} href={`${base}/page/${p.slug}`} className="inline-flex min-h-7 items-center text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]">
                {p.title}
              </Link>
            ))}
            <Link href={`${base}/account`} className="inline-flex min-h-7 items-center text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]">
              {t(locale, 'حسابي', 'My account')}
            </Link>
            <LanguageSwitch locale={locale} className="inline-flex min-h-7 items-center text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]" />
          </div>
        </div>
        <div className="mt-12 border-t border-[var(--st-border)] pt-5 text-[11px] text-[var(--st-muted)]">
          © {new Date().getFullYear()} {store.name} — {t(locale, 'جميع الحقوق محفوظة', 'All rights reserved')}
        </div>
      </div>
    </footer>
  );
}
