// oasis theme - chrome: quiet announcement, single white header with green CTA, navy footer
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Box, ChevronDown, Menu, Search, User, X } from 'lucide-react';
import type { AnnouncementProps, ThemeFooterProps, ThemeHeaderProps } from '../types';
import { CartTrigger, LanguageSwitch, SearchBox, ThemedImage } from '../shared';
import { ThemeButton } from '../../primitives';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function AnnouncementBar({ store, locale }: AnnouncementProps) {
  const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
  if (!text) return null;
  return (
    <div className="bg-[var(--st-fg)] px-4 py-2 text-center text-[11px] tracking-[0.03em] text-[var(--st-bg)]">
      {text}
    </div>
  );
}

export function Header({ store, locale, base, categories, pages }: ThemeHeaderProps) {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const links = [
    { href: `${base}/products`, label: t(locale, 'المنتجات', 'Shop') },
    ...categories.slice(0, 4).map((c) => ({
      href: `${base}/c/${c.slug}`,
      label: locale === 'ar' ? c.nameAr : c.nameEn,
    })),
    ...pages.slice(0, 2).map((p) => ({ href: `${base}/page/${p.slug}`, label: p.title })),
  ];
  const logo = store.logoUrl ? (
    <ThemedImage
      src={store.logoUrl}
      alt={store.name}
      className="h-8 w-24"
      sizes="96px"
      imgClassName="object-contain"
    />
  ) : (
    <span className="flex items-center gap-2 font-[family-name:var(--st-font-display)] text-[18px] font-medium tracking-tight">
      <span aria-hidden className="grid size-6 place-items-center rounded-full border-2 border-[var(--st-primary)]">
        <span className="size-2 rounded-full bg-[var(--st-primary)]" />
      </span>
      {store.name}
    </span>
  );

  return (
    <>
      <header
        className="st-header sticky top-0 z-40 border-b border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-bg)_94%,transparent)] backdrop-blur"
        data-testid="oasis-header"
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 md:h-[76px] md:gap-6">
          <ThemeButton
            bare
            type="button"
            onClick={() => setMenu(true)}
            className="grid size-11 place-items-center md:hidden"
            aria-label={t(locale, 'القائمة', 'Menu')}
          >
            <Menu className="size-5" aria-hidden />
          </ThemeButton>
          <Link href={base} className="inline-flex min-h-10 shrink-0 items-center">
            {logo}
          </Link>
          <nav
            className="hidden flex-1 items-center justify-center gap-6 text-[13px] text-[var(--st-fg)] lg:flex"
            aria-label={t(locale, 'التنقل', 'Navigation')}
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-10 items-center whitespace-nowrap transition-colors hover:text-[var(--st-primary)]"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-1 md:gap-2">
            <ThemeButton
              bare
              type="button"
              onClick={() => setSearch((value) => !value)}
              className="grid size-11 place-items-center"
              aria-label={t(locale, 'بحث', 'Search')}
              aria-expanded={search}
            >
              <Search className="size-5" aria-hidden />
            </ThemeButton>
            <Link
              href={`${base}/account`}
              className="hidden min-h-11 items-center gap-2 px-2 text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)] md:inline-flex"
            >
              <User className="size-5" aria-hidden />
              <span className="hidden xl:inline">{t(locale, 'حسابي', 'Account')}</span>
            </Link>
            <CartTrigger
              slug={store.slug}
              label={t(locale, 'السلة', 'Cart')}
              className="min-h-11 min-w-11 justify-center px-2"
              iconClassName="block size-5"
            />
            <Link
              href={`${base}/products`}
              className="hidden min-h-11 items-center rounded-[4px] bg-[var(--st-primary)] px-5 text-[13px] font-medium text-[var(--st-primary-fg)] transition-opacity hover:opacity-90 sm:inline-flex"
            >
              {t(locale, 'تسوّق الآن', 'Shop now')}
            </Link>
          </div>
        </div>
        {search ? (
          <div className="border-t border-[var(--st-border)] bg-[var(--st-bg)]">
            <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3">
              <SearchBox
                slug={store.slug}
                base={base}
                locale={locale}
                currency={store.currency}
                className="w-full"
                inputClassName="h-11 rounded-[4px] border border-[var(--st-border)] px-3 text-[14px]"
                placeholder={t(locale, 'ابحث عن منتج…', 'Search products…')}
              />
              <ThemeButton
                bare
                type="button"
                onClick={() => setSearch(false)}
                className="grid size-11 shrink-0 place-items-center"
                aria-label={t(locale, 'إغلاق', 'Close')}
              >
                <X className="size-4" aria-hidden />
              </ThemeButton>
            </div>
          </div>
        ) : null}
      </header>

      {menu ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--st-bg)] md:hidden">
          <div className="px-4 py-4">
            <div className="flex items-center justify-between border-b border-[var(--st-border)] pb-3">
              <span className="font-[family-name:var(--st-font-display)] text-base font-medium">{store.name}</span>
              <ThemeButton
                bare
                type="button"
                onClick={() => setMenu(false)}
                className="grid size-11 place-items-center rounded-full border border-[var(--st-border)]"
                aria-label={t(locale, 'إغلاق', 'Close')}
              >
                <X className="size-5" aria-hidden />
              </ThemeButton>
            </div>
            <nav className="mt-2 flex flex-col" aria-label={t(locale, 'الأقسام', 'Categories')}>
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`${base}/c/${category.slug}`}
                  onClick={() => setMenu(false)}
                  className="flex min-h-12 items-center justify-between border-b border-[var(--st-border)] text-[14px]"
                >
                  {locale === 'ar' ? category.nameAr : category.nameEn}
                  <ChevronDown className="size-4 -rotate-90 text-[var(--st-muted)] rtl:rotate-90" aria-hidden />
                </Link>
              ))}
            </nav>
            <nav className="mt-4 flex flex-col" aria-label={t(locale, 'روابط', 'Links')}>
              <Link href={`${base}/products`} onClick={() => setMenu(false)} className="flex min-h-12 items-center border-b border-[var(--st-border)] text-[14px]">
                {t(locale, 'كل المنتجات', 'All products')}
              </Link>
              {pages.map((page) => (
                <Link
                  key={page.slug}
                  href={`${base}/page/${page.slug}`}
                  onClick={() => setMenu(false)}
                  className="flex min-h-12 items-center border-b border-[var(--st-border)] text-[14px]"
                >
                  {page.title}
                </Link>
              ))}
            </nav>
            <div className="mt-5 flex items-center gap-5 text-[13px] text-[var(--st-muted)]">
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
    <footer className="mt-12 bg-[var(--st-fg)] text-[var(--st-bg)]">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr_0.9fr]">
          <div>
            <p className="flex items-center gap-2 font-[family-name:var(--st-font-display)] text-[18px] font-medium">
              <span aria-hidden className="grid size-6 place-items-center rounded-full border-2 border-[var(--st-primary)]">
                <span className="size-2 rounded-full bg-[var(--st-primary)]" />
              </span>
              {store.name}
            </p>
            <p className="mt-3 max-w-xs text-[12px] leading-6 opacity-70">
              {t(
                locale,
                'مساحة هادئة للتسوق: منتجات مختارة، أسعار واضحة، وتوصيل لكل العراق.',
                'A quiet place to shop: selected products, clear prices, delivery across Iraq.',
              )}
            </p>
            <div className="mt-4 space-y-1.5 text-[12px] opacity-70">
              {store.contactPhone ? <p dir="ltr" className="text-start">{store.contactPhone}</p> : null}
              {store.contactEmail ? <p dir="ltr" className="text-start">{store.contactEmail}</p> : null}
            </div>
          </div>
          <nav className="flex flex-col" aria-label={t(locale, 'الأقسام', 'Categories')}>
            <p className="mb-3 text-[12px] font-medium">{t(locale, 'تسوّق', 'Shop')}</p>
            <Link href={`${base}/products`} className="inline-flex min-h-8 items-center text-[12px] opacity-70 hover:opacity-100">
              {t(locale, 'كل المنتجات', 'All products')}
            </Link>
            {categories.slice(0, 5).map((category) => (
              <Link key={category.id} href={`${base}/c/${category.slug}`} className="inline-flex min-h-8 items-center text-[12px] opacity-70 hover:opacity-100">
                {locale === 'ar' ? category.nameAr : category.nameEn}
              </Link>
            ))}
          </nav>
          <nav className="flex flex-col" aria-label={t(locale, 'المتجر', 'Store')}>
            <p className="mb-3 text-[12px] font-medium">{t(locale, 'المتجر', 'Store')}</p>
            {pages.slice(0, 5).map((page) => (
              <Link key={page.slug} href={`${base}/page/${page.slug}`} className="inline-flex min-h-8 items-center text-[12px] opacity-70 hover:opacity-100">
                {page.title}
              </Link>
            ))}
            <Link href={`${base}/account`} className="inline-flex min-h-8 items-center text-[12px] opacity-70 hover:opacity-100">
              {t(locale, 'حسابي', 'My account')}
            </Link>
          </nav>
          <div>
            <p className="mb-3 flex items-center gap-2 text-[12px] font-medium">
              <Box className="size-4 text-[var(--st-primary)]" aria-hidden />
              {t(locale, 'وضوح من الطلب للتسليم', 'Clear from order to delivery')}
            </p>
            <p className="text-[12px] leading-6 opacity-70">
              {t(
                locale,
                'أسعار بعملتك، دفع عند الاستلام، وإرجاع ضمن المدة المعلنة.',
                'Prices in your currency, cash on delivery and returns within the stated window.',
              )}
            </p>
            <LanguageSwitch locale={locale} className="mt-3 inline-flex min-h-8 items-center text-[12px] opacity-70 hover:opacity-100" />
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-[color-mix(in_srgb,var(--st-bg)_18%,transparent)] pt-4 text-[11px] opacity-60">
          <span>© {new Date().getFullYear()} {store.name} — {t(locale, 'جميع الحقوق محفوظة', 'All rights reserved')}</span>
          <span>{t(locale, 'الأسعار بالدينار العراقي', 'Prices in Iraqi dinar')}</span>
        </div>
      </div>
    </footer>
  );
}
