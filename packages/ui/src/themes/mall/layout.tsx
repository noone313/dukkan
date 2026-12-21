// mall theme - chrome: three-row marketplace header, category bar, drawer, footer
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, Clock, Headphones, Mail, MapPin, Menu, Phone, Search, User, X } from 'lucide-react';
import type { AnnouncementProps, ThemeFooterProps, ThemeHeaderProps } from '../types';
import { CartTrigger, LanguageSwitch, SearchBox, ThemedImage } from '../shared';
import { ThemeButton } from '../../primitives';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function AnnouncementBar({ store, locale }: AnnouncementProps) {
  const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
  if (!text) return null;
  return (
    <div className="bg-[var(--st-primary)] px-4 py-2 text-center text-[11px] font-medium text-[var(--st-primary-fg)]">{text}</div>
  );
}

export function Header({ store, locale, base, categories, pages }: ThemeHeaderProps) {
  const [menu, setMenu] = useState(false);
  const logo = store.logoUrl ? (
    <ThemedImage src={store.logoUrl} alt={store.name} className="h-8 w-24" sizes="96px" imgClassName="object-contain" />
  ) : (
    <span className="flex items-center gap-2 font-[family-name:var(--st-font-display)] text-[17px] font-bold tracking-tight text-[var(--st-primary)]">
      <span aria-hidden className="grid size-7 place-items-center rounded-[8px] bg-[var(--st-primary)] text-[13px] text-[var(--st-primary-fg)]">
        {(store.name || 'M').slice(0, 1)}
      </span>
      {store.name}
    </span>
  );

  return (
    <>
      <header className="st-header sticky top-0 z-40 border-b border-[var(--st-border)] bg-[var(--st-card)]" data-testid="mall-header">
        <div className="hidden border-b border-[var(--st-border)] bg-[var(--st-band)] md:block">
          <div className="mx-auto flex h-8 max-w-7xl items-center justify-between px-4 text-[10.5px] text-[var(--st-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5" aria-hidden />
              {t(locale, 'توصيل لكل العراق', 'Delivery across Iraq')}
            </span>
            <div className="flex items-center gap-4">
              {pages.slice(0, 2).map((page) => (
                <Link key={page.slug} href={`${base}/page/${page.slug}`} className="hover:text-[var(--st-fg)]">{page.title}</Link>
              ))}
              <span className="inline-flex items-center gap-1.5">
                <Phone className="size-3.5" aria-hidden />
                {t(locale, 'خدمة العملاء', 'Customer care')}
              </span>
              <LanguageSwitch locale={locale} className="hover:text-[var(--st-fg)]" />
            </div>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 md:gap-5">
          <ThemeButton bare type="button" onClick={() => setMenu(true)} className="grid size-11 place-items-center md:hidden" aria-label={t(locale, 'القائمة', 'Menu')}>
            <Menu className="size-5" aria-hidden />
          </ThemeButton>
          <Link href={base} className="inline-flex min-h-10 shrink-0 items-center">{logo}</Link>
          <div className="hidden min-w-0 flex-1 md:block">
            <div className="flex h-11 items-center rounded-full border-2 border-[var(--st-primary)] bg-[var(--st-card)] px-3">
              <SearchBox
                slug={store.slug}
                base={base}
                locale={locale}
                currency={store.currency}
                className="w-full"
                inputClassName="h-10 text-[13px]"
                placeholder={t(locale, 'ابحث عن منتج…', 'Search products…')}
              />
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--st-primary)] text-[var(--st-primary-fg)]">
                <Search className="size-4" />
              </span>
            </div>
          </div>
          <div className="ms-auto flex items-center gap-1 md:gap-3">
            <Link href={`${base}/account`} className="hidden min-h-11 items-center gap-2 px-1 text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)] md:inline-flex">
              <User className="size-5" aria-hidden />
              <span className="hidden xl:inline">{t(locale, 'حسابي', 'Account')}</span>
            </Link>
            <CartTrigger slug={store.slug} label={t(locale, 'السلة', 'Cart')} className="min-h-11 min-w-11 justify-center px-1" iconClassName="block size-5" />
          </div>
        </div>

        <div className="px-4 pb-3 md:hidden">
          <div className="flex h-11 items-center rounded-full border border-[var(--st-border)] bg-[var(--st-band)] px-3">
            <SearchBox
              slug={store.slug}
              base={base}
              locale={locale}
              currency={store.currency}
              className="w-full"
              inputClassName="h-10 text-[13px]"
              placeholder={t(locale, 'ابحث عن منتج…', 'Search products…')}
            />
            <Search className="size-4 shrink-0 text-[var(--st-muted)]" aria-hidden />
          </div>
        </div>

        <nav className="hidden items-center gap-1 overflow-x-auto border-t border-[var(--st-border)] px-4 py-1.5 md:flex" aria-label={t(locale, 'الأقسام', 'Categories')}>
          <Link href={`${base}/products`} className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-[8px] bg-[var(--st-primary)] px-3 text-[12px] font-medium text-[var(--st-primary-fg)]">
            <Clock className="size-4" aria-hidden />
            {t(locale, 'كل الأقسام', 'All categories')}
          </Link>
          {categories.map((category) => (
            <Link key={category.id} href={`${base}/c/${category.slug}`} className="inline-flex min-h-9 shrink-0 items-center rounded-[8px] px-3 text-[12px] text-[var(--st-muted)] transition-colors hover:bg-[var(--st-band)] hover:text-[var(--st-fg)]">
              {locale === 'ar' ? category.nameAr : category.nameEn}
            </Link>
          ))}
        </nav>
      </header>

      {menu ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--st-bg)] md:hidden">
          <div className="px-4 py-4">
            <div className="flex items-center justify-between border-b border-[var(--st-border)] pb-3">
              <span className="font-[family-name:var(--st-font-display)] text-base font-bold">{store.name}</span>
              <ThemeButton bare type="button" onClick={() => setMenu(false)} className="grid size-11 place-items-center rounded-full border border-[var(--st-border)] bg-[var(--st-card)]" aria-label={t(locale, 'إغلاق', 'Close')}>
                <X className="size-5" aria-hidden />
              </ThemeButton>
            </div>
            <nav className="mt-2 flex flex-col" aria-label={t(locale, 'الأقسام', 'Categories')}>
              {categories.map((category) => (
                <Link key={category.id} href={`${base}/c/${category.slug}`} onClick={() => setMenu(false)} className="flex min-h-12 items-center justify-between border-b border-[var(--st-border)] text-[14px]">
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
                <Link key={page.slug} href={`${base}/page/${page.slug}`} onClick={() => setMenu(false)} className="flex min-h-12 items-center border-b border-[var(--st-border)] text-[14px]">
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
    <footer className="mt-10 border-t border-[var(--st-border)] bg-[var(--st-card)]">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr_1fr]">
          <div>
            <p className="flex items-center gap-2 font-[family-name:var(--st-font-display)] text-[18px] font-bold text-[var(--st-primary)]">
              <span aria-hidden className="grid size-7 place-items-center rounded-[8px] bg-[var(--st-primary)] text-[13px] text-[var(--st-primary-fg)]">
                {(store.name || 'M').slice(0, 1)}
              </span>
              {store.name}
            </p>
            <p className="mt-3 max-w-xs text-[12px] leading-6 text-[var(--st-muted)]">
              {t(locale, 'سوقك الشامل: منتجات متنوعة، أسعار بعملتك، وتوصيل لكل العراق.', 'Your general marketplace: a wide range, prices in your currency, delivery across Iraq.')}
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
            {categories.slice(0, 5).map((category) => (
              <Link key={category.id} href={`${base}/c/${category.slug}`} className="inline-flex min-h-8 items-center text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]">
                {locale === 'ar' ? category.nameAr : category.nameEn}
              </Link>
            ))}
          </nav>
          <nav className="flex flex-col" aria-label={t(locale, 'المتجر', 'Store')}>
            <p className="mb-3 text-[12px] font-semibold">{t(locale, 'المتجر', 'Store')}</p>
            {pages.slice(0, 5).map((page) => (
              <Link key={page.slug} href={`${base}/page/${page.slug}`} className="inline-flex min-h-8 items-center text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]">
                {page.title}
              </Link>
            ))}
            <Link href={`${base}/account`} className="inline-flex min-h-8 items-center text-[12px] text-[var(--st-muted)] hover:text-[var(--st-fg)]">
              {t(locale, 'حسابي', 'My account')}
            </Link>
          </nav>
          <div>
            <p className="mb-3 flex items-center gap-2 text-[12px] font-semibold">
              <Headphones className="size-4 text-[var(--st-primary)]" aria-hidden />
              {t(locale, 'خدمة العملاء', 'Customer care')}
            </p>
            <p className="text-[12px] leading-6 text-[var(--st-muted)]">
              {t(locale, 'نساعدك في الطلبات والتوصيل والإرجاع خلال ساعات العمل.', 'We help with orders, delivery and returns during working hours.')}
            </p>
            <LanguageSwitch locale={locale} className="mt-3 inline-flex min-h-8 items-center text-[12px] text-[var(--st-muted)]" />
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
