// souq theme - chrome: announcement, search-first header, category bar, drawer and mobile tab bar
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ChevronDown,
  Headphones,
  Home,
  LayoutGrid,
  Mail,
  MapPin,
  Menu,
  Phone,
  Search,
  Store,
  User,
  X,
} from 'lucide-react';
import type { AnnouncementProps, ThemeBaseProps, ThemeFooterProps, ThemeHeaderProps } from '../types';
import { CartTrigger, LanguageSwitch, SearchBox, ThemedImage } from '../shared';
import { ThemeButton } from '../../primitives';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function AnnouncementBar({ store, locale }: AnnouncementProps) {
  const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
  if (!text) return null;
  return (
    <div className="bg-[var(--st-fg)] px-4 py-2 text-center text-[11px] font-medium tracking-[0.04em] text-[var(--st-bg)]">
      {text}
    </div>
  );
}

export function Header({ store, locale, base, categories, pages }: ThemeHeaderProps) {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const links = [
    { href: `${base}/products`, label: t(locale, 'كل المنتجات', 'All products') },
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
    <span className="flex items-center gap-2 font-[family-name:var(--st-font-display)] text-[17px] font-semibold tracking-tight">
      <span aria-hidden className="size-2.5 rounded-full bg-[var(--st-primary)]" />
      {store.name}
    </span>
  );

  return (
    <>
      <header
        className="st-header sticky top-0 z-40 border-b border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-bg)_96%,transparent)] backdrop-blur"
        data-testid="souq-header"
      >
        <div className="hidden border-b border-[var(--st-border)] md:block">
          <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 text-[11px] text-[var(--st-muted)]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5" aria-hidden />
                {t(locale, 'توصيل لكل العراق', 'Delivery across Iraq')}
              </span>
              {store.contactPhone ? (
                <span dir="ltr" className="inline-flex items-center gap-1.5">
                  <Phone className="size-3.5" aria-hidden />
                  {store.contactPhone}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-4">
              {pages.slice(0, 2).map((p) => (
                <Link key={p.slug} href={`${base}/page/${p.slug}`} className="hover:text-[var(--st-fg)]">
                  {p.title}
                </Link>
              ))}
              <LanguageSwitch locale={locale} className="hover:text-[var(--st-fg)]" />
            </div>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 md:gap-4">
          <ThemeButton
            bare
            type="button"
            onClick={() => setMenu(true)}
            className="grid size-11 place-items-center rounded-[var(--st-radius)] border border-[var(--st-border)] md:hidden"
            aria-label={t(locale, 'القائمة', 'Menu')}
          >
            <Menu className="size-5" aria-hidden />
          </ThemeButton>
          <Link href={base} className="inline-flex min-h-10 shrink-0 items-center">
            {logo}
          </Link>
          <div className="hidden min-w-0 flex-1 md:block">
            <div className="flex h-11 items-center rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-3 transition-colors focus-within:border-[var(--st-primary)]">
              <SearchBox
                slug={store.slug}
                base={base}
                locale={locale}
                currency={store.currency}
                className="w-full"
                inputClassName="h-10 text-[13px]"
                placeholder={t(locale, 'ابحث عن منتج، قسم أو ماركة…', 'Search products, categories…')}
              />
            </div>
          </div>
          <div className="ms-auto flex items-center gap-1 md:gap-2">
            <ThemeButton
              bare
              type="button"
              onClick={() => setSearch(true)}
              className="grid size-11 place-items-center md:hidden"
              aria-label={t(locale, 'بحث', 'Search')}
            >
              <Search className="size-5" aria-hidden />
            </ThemeButton>
            <Link
              href={`${base}/account`}
              className="hidden min-h-11 items-center gap-2 px-2 text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)] md:inline-flex"
            >
              <User className="size-5" aria-hidden />
              <span className="hidden lg:inline">{t(locale, 'حسابي', 'Account')}</span>
            </Link>
            <CartTrigger
              slug={store.slug}
              label={t(locale, 'السلة', 'Cart')}
              className="min-h-11 min-w-11 justify-center gap-2 px-2 text-[12px] text-[var(--st-fg)]"
              iconClassName="block size-5"
            />
          </div>
        </div>

        <div className="border-t border-[var(--st-border)]">
          <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2">
            <Link
              href={`${base}/products`}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-4 text-[12px] font-medium text-[var(--st-primary-fg)] transition-opacity hover:opacity-90"
            >
              <LayoutGrid className="size-4" aria-hidden />
              {t(locale, 'تسوّق الأقسام', 'Shop by category')}
            </Link>
            <nav className="flex items-center gap-1" aria-label={t(locale, 'التنقل', 'Navigation')}>
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-[var(--st-radius)] px-3 text-[12px] text-[var(--st-muted)] transition-colors hover:bg-[var(--st-band)] hover:text-[var(--st-fg)]"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {menu ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--st-bg)] md:hidden">
          <div className="px-4 py-4">
            <div className="flex items-center justify-between border-b border-[var(--st-border)] pb-3">
              <span className="font-[family-name:var(--st-font-display)] text-base font-semibold">{store.name}</span>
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
            <ThemeButton
              bare
              type="button"
              onClick={() => {
                setMenu(false);
                setSearch(true);
              }}
              className="mt-4 flex min-h-11 w-full items-center gap-2 rounded-[var(--st-radius)] border border-[var(--st-border)] px-3 text-[13px] text-[var(--st-muted)]"
            >
              <Search className="size-4" aria-hidden />
              {t(locale, 'ابحث في المتجر…', 'Search the store…')}
            </ThemeButton>
            <nav className="mt-4 flex flex-col" aria-label={t(locale, 'الأقسام', 'Categories')}>
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`${base}/c/${c.slug}`}
                  onClick={() => setMenu(false)}
                  className="flex min-h-12 items-center justify-between border-b border-[var(--st-border)] text-[14px]"
                >
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                  <ChevronDown className="size-4 -rotate-90 text-[var(--st-muted)] rtl:rotate-90" aria-hidden />
                </Link>
              ))}
            </nav>
            <nav className="mt-4 flex flex-col" aria-label={t(locale, 'روابط', 'Links')}>
              {pages.map((p) => (
                <Link
                  key={p.slug}
                  href={`${base}/page/${p.slug}`}
                  onClick={() => setMenu(false)}
                  className="flex min-h-12 items-center border-b border-[var(--st-border)] text-[14px]"
                >
                  {p.title}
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

      {search ? (
        <div className="fixed inset-0 z-50 bg-[var(--st-bg)] px-4 pt-20 md:hidden">
          <ThemeButton
            bare
            type="button"
            onClick={() => setSearch(false)}
            className="absolute end-4 top-4 grid size-11 place-items-center rounded-full border border-[var(--st-border)]"
            aria-label={t(locale, 'إغلاق', 'Close')}
          >
            <X className="size-5" aria-hidden />
          </ThemeButton>
          <p className="mb-4 text-[11px] uppercase tracking-[0.14em] text-[var(--st-muted)]">
            {t(locale, 'ابحث في المتجر', 'Search the store')}
          </p>
          <div className="flex h-12 items-center rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] px-3">
            <SearchBox
              slug={store.slug}
              base={base}
              locale={locale}
              currency={store.currency}
              inputClassName="h-11 text-[14px]"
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
    <footer className="mt-10 border-t border-[var(--st-border)] bg-[var(--st-band)]">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr_1fr]">
          <div>
            <p className="flex items-center gap-2 font-[family-name:var(--st-font-display)] text-[16px] font-semibold">
              <span aria-hidden className="size-2.5 rounded-full bg-[var(--st-primary)]" />
              {store.name}
            </p>
            <p className="mt-3 max-w-xs text-[12px] leading-6 text-[var(--st-muted)]">
              {t(
                locale,
                'كل ما تحتاجه في مكان واحد: تسوّق أقسامك المفضلة وتوصيل سريع لكل العراق.',
                'Everything in one place: shop your favourite categories with fast delivery.',
              )}
            </p>
            <div className="mt-4 space-y-1.5 text-[12px] text-[var(--st-muted)]">
              {store.contactPhone ? (
                <p dir="ltr" className="flex items-center gap-2 text-start">
                  <Phone className="size-3.5" aria-hidden />
                  {store.contactPhone}
                </p>
              ) : null}
              {store.contactEmail ? (
                <p dir="ltr" className="flex items-center gap-2 text-start">
                  <Mail className="size-3.5" aria-hidden />
                  {store.contactEmail}
                </p>
              ) : null}
            </div>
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
            <p className="mb-3 flex items-center gap-2 text-[12px] font-semibold">
              <Headphones className="size-4" aria-hidden />
              {t(locale, 'نحن هنا للمساعدة', 'We are here to help')}
            </p>
            <p className="text-[12px] leading-6 text-[var(--st-muted)]">
              {t(locale, 'فريقنا متاح للرد على استفساراتك عن الطلبات والتوصيل والإرجاع.', 'Our team answers questions about orders, delivery and returns.')}
            </p>
            <LanguageSwitch locale={locale} className="mt-3 inline-flex min-h-8 items-center text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]" />
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--st-border)] pt-4 text-[11px] text-[var(--st-muted)]">
          <span>© {new Date().getFullYear()} {store.name} — {t(locale, 'جميع الحقوق محفوظة', 'All rights reserved')}</span>
          <span>{t(locale, 'الأسعار بالدينار العراقي', 'Prices in Iraqi dinar')}</span>
        </div>
      </div>
    </footer>
  );
}

export function MobileNav({ store, locale, base }: ThemeBaseProps) {
  const [hideForBuyBar, setHideForBuyBar] = useState(false);
  useEffect(() => {
    // The product page's sticky buy bar takes over the bottom edge; showing both would overlap.
    setHideForBuyBar(Boolean(document.querySelector('.st-sticky-buy')));
  }, []);
  if (hideForBuyBar) return null;
  const item = 'flex min-h-12 flex-col items-center justify-center gap-1 text-[10px] text-[var(--st-muted)]';
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-card)_96%,transparent)] backdrop-blur md:hidden"
      aria-label={t(locale, 'التنقل السفلي', 'Mobile navigation')}
    >
      <Link href={base} className={item}>
        <Home className="size-5" aria-hidden />
        {t(locale, 'الرئيسية', 'Home')}
      </Link>
      <Link href={`${base}/products`} className={item}>
        <Store className="size-5" aria-hidden />
        {t(locale, 'السوق', 'Shop')}
      </Link>
      <div className={item}>
        <CartTrigger slug={store.slug} className="min-h-6 min-w-6 justify-center" iconClassName="block size-5" />
        {t(locale, 'السلة', 'Cart')}
      </div>
      <Link href={`${base}/account`} className={item}>
        <User className="size-5" aria-hidden />
        {t(locale, 'حسابي', 'Account')}
      </Link>
    </nav>
  );
}
