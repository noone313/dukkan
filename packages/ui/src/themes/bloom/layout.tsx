// bloom theme - chrome: floating pill header, soft announcement, airy footer
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import type { AnnouncementProps, ThemeFooterProps, ThemeHeaderProps } from '../types';
import { CartTrigger, LanguageSwitch, SearchBox, ThemedImage } from '../shared';
import { ThemeButton } from '../../primitives';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function AnnouncementBar({ store, locale }: AnnouncementProps) {
  const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
  if (!text) return null;
  return (
    <div className="bg-[linear-gradient(90deg,color-mix(in_srgb,var(--st-primary)_16%,var(--st-bg)),color-mix(in_srgb,var(--st-accent)_12%,var(--st-bg)))] px-4 py-2 text-center text-[11px] font-medium text-[var(--st-fg)]">
      {text}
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
  const logo = store.logoUrl ? (
    <ThemedImage src={store.logoUrl} alt={store.name} className="h-8 w-24" sizes="96px" imgClassName="object-contain" />
  ) : (
    <span className="flex items-center gap-2 font-[family-name:var(--st-font-display)] text-[17px] font-semibold tracking-tight">
      <span aria-hidden className="grid size-7 place-items-center rounded-full bg-[var(--st-primary)] text-[13px] text-[var(--st-primary-fg)]">
        {(store.name || 'B').slice(0, 1)}
      </span>
      {store.name}
    </span>
  );

  return (
    <>
      <header className="sticky top-0 z-40 px-3 pt-3 md:px-4" data-testid="bloom-header">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 rounded-full border border-[var(--st-border)] bg-[var(--st-card)] px-3 shadow-[var(--st-shadow)] md:px-5">
          <ThemeButton bare type="button" onClick={() => setMenu(true)} className="grid size-11 place-items-center rounded-full hover:bg-[var(--st-band)] md:hidden" aria-label={t(locale, 'القائمة', 'Menu')}>
            <Menu className="size-5" aria-hidden />
          </ThemeButton>
          <Link href={base} className="inline-flex min-h-10 items-center">{logo}</Link>
          <nav className="hidden flex-1 items-center justify-center gap-1 md:flex" aria-label={t(locale, 'التنقل', 'Navigation')}>
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="inline-flex min-h-10 items-center rounded-full px-3.5 text-[13px] text-[var(--st-muted)] transition-colors hover:bg-[var(--st-band)] hover:text-[var(--st-fg)]">
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-1">
            <ThemeButton bare type="button" onClick={() => setSearch((value) => !value)} className="grid size-11 place-items-center rounded-full hover:bg-[var(--st-band)]" aria-label={t(locale, 'بحث', 'Search')} aria-expanded={search}>
              <Search className="size-5" aria-hidden />
            </ThemeButton>
            <Link href={`${base}/account`} className="hidden size-11 place-items-center rounded-full hover:bg-[var(--st-band)] md:grid" aria-label={t(locale, 'حسابي', 'Account')}>
              <User className="size-5" aria-hidden />
            </Link>
            <CartTrigger slug={store.slug} label={t(locale, 'السلة', 'Cart')} className="min-h-11 min-w-11 justify-center rounded-full hover:bg-[var(--st-band)]" iconClassName="block size-5" />
            <Link href={`${base}/products`} className="hidden min-h-11 items-center gap-2 rounded-full bg-[var(--st-primary)] px-5 text-[13px] font-medium text-[var(--st-primary-fg)] transition-opacity hover:opacity-90 sm:inline-flex">
              <ShoppingBag className="size-4" aria-hidden />
              {t(locale, 'تسوّق', 'Shop')}
            </Link>
          </div>
        </div>
        {search ? (
          <div className="mx-auto mt-2 max-w-7xl rounded-[18px] border border-[var(--st-border)] bg-[var(--st-card)] px-4 py-3 shadow-[var(--st-shadow)]">
            <SearchBox slug={store.slug} base={base} locale={locale} currency={store.currency} inputClassName="h-11 text-[14px]" />
          </div>
        ) : null}
      </header>

      {menu ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--st-bg)] md:hidden">
          <div className="px-4 py-4">
            <div className="flex items-center justify-between rounded-full border border-[var(--st-border)] bg-[var(--st-card)] px-4 py-2">
              <span className="font-[family-name:var(--st-font-display)] text-[15px] font-semibold">{store.name}</span>
              <ThemeButton bare type="button" onClick={() => setMenu(false)} className="grid size-11 place-items-center rounded-full hover:bg-[var(--st-band)]" aria-label={t(locale, 'إغلاق', 'Close')}>
                <X className="size-5" aria-hidden />
              </ThemeButton>
            </div>
            <nav className="mt-4 flex flex-col gap-2" aria-label={t(locale, 'الأقسام', 'Categories')}>
              <Link href={`${base}/products`} onClick={() => setMenu(false)} className="flex min-h-12 items-center rounded-[16px] bg-[var(--st-card)] px-4 text-[14px] shadow-[var(--st-shadow)]">
                {t(locale, 'كل المنتجات', 'All products')}
              </Link>
              {categories.map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`} onClick={() => setMenu(false)} className="flex min-h-12 items-center rounded-[16px] bg-[var(--st-card)] px-4 text-[14px] shadow-[var(--st-shadow)]">
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </Link>
              ))}
              {pages.map((p) => (
                <Link key={p.slug} href={`${base}/page/${p.slug}`} onClick={() => setMenu(false)} className="flex min-h-12 items-center rounded-[16px] px-4 text-[14px] text-[var(--st-muted)]">
                  {p.title}
                </Link>
              ))}
            </nav>
            <div className="mt-5 flex items-center gap-5 px-2 text-[13px] text-[var(--st-muted)]">
              <Link href={`${base}/account`} onClick={() => setMenu(false)} className="inline-flex min-h-11 items-center gap-2">
                <User className="size-4" aria-hidden />
                {t(locale, 'حسابي', 'My account')}
              </Link>
              <LanguageSwitch locale={locale} className="inline-flex min-h-11 items-center" />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function Footer({ store, locale, base, categories, pages }: ThemeFooterProps) {
  return (
    <footer className="mt-12 px-3 pb-4 md:px-4">
      <div className="mx-auto max-w-7xl rounded-[28px] border border-[var(--st-border)] bg-[var(--st-card)] px-6 py-10 shadow-[var(--st-shadow)] md:px-10">
        <div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr_0.9fr]">
          <div>
            <p className="flex items-center gap-2 font-[family-name:var(--st-font-display)] text-[17px] font-semibold">
              <span aria-hidden className="grid size-7 place-items-center rounded-full bg-[var(--st-primary)] text-[13px] text-[var(--st-primary-fg)]">
                {(store.name || 'B').slice(0, 1)}
              </span>
              {store.name}
            </p>
            <p className="mt-3 max-w-xs text-[12px] leading-6 text-[var(--st-muted)]">
              {t(locale, 'متجر ودود: منتجات مختارة، أسعار واضحة، وتوصيل لكل العراق.', 'A friendly store: selected products, clear prices, delivery across Iraq.')}
            </p>
          </div>
          <nav className="flex flex-col" aria-label={t(locale, 'الأقسام', 'Categories')}>
            <p className="mb-3 text-[12px] font-semibold">{t(locale, 'تسوّق', 'Shop')}</p>
            <Link href={`${base}/products`} className="inline-flex min-h-8 items-center text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]">
              {t(locale, 'كل المنتجات', 'All products')}
            </Link>
            {categories.slice(0, 5).map((c) => (
              <Link key={c.id} href={`${base}/c/${c.slug}`} className="inline-flex min-h-8 items-center text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]">
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
          </nav>
          <nav className="flex flex-col" aria-label={t(locale, 'المتجر', 'Store')}>
            <p className="mb-3 text-[12px] font-semibold">{t(locale, 'المتجر', 'Store')}</p>
            {pages.slice(0, 5).map((p) => (
              <Link key={p.slug} href={`${base}/page/${p.slug}`} className="inline-flex min-h-8 items-center text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]">
                {p.title}
              </Link>
            ))}
            <Link href={`${base}/account`} className="inline-flex min-h-8 items-center text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]">
              {t(locale, 'حسابي', 'My account')}
            </Link>
          </nav>
          <div>
            <p className="mb-3 text-[12px] font-semibold">{t(locale, 'تواصل', 'Contact')}</p>
            {store.contactPhone ? <p dir="ltr" className="text-start text-[12px] text-[var(--st-muted)]">{store.contactPhone}</p> : null}
            {store.contactEmail ? <p dir="ltr" className="mt-1 text-start text-[12px] text-[var(--st-muted)]">{store.contactEmail}</p> : null}
            <LanguageSwitch locale={locale} className="mt-3 inline-flex min-h-8 items-center text-[12px] text-[var(--st-muted)]" />
          </div>
        </div>
        <div className="mt-9 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--st-border)] pt-4 text-[11px] text-[var(--st-muted)]">
          <span>© {new Date().getFullYear()} {store.name}</span>
          <span>{t(locale, 'الأسعار بالدينار العراقي', 'Prices in Iraqi dinar')}</span>
        </div>
      </div>
    </footer>
  );
}
