// FIX: gallery modular architecture - extracted layout (Header, Footer, MobileNav, AnnouncementBar)
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronRight, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import type { AnnouncementProps, ThemeFooterProps, ThemeHeaderProps, ThemeBaseProps } from '../types';
import { CartTrigger, LanguageSwitch, SearchBox, ThemedImage } from '../shared';
import { ThemeButton } from '../../primitives';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function AnnouncementBar(_props: AnnouncementProps) {
  return null;
}

export function Header({ store, locale, base, categories }: ThemeHeaderProps) {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  return (
    <>
      <aside className="st-rail fixed inset-y-0 start-0 z-40 hidden w-[84px] flex-col items-center justify-between border-e border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-card)_94%,transparent)] py-7 backdrop-blur-md lg:flex">
        <div className="flex flex-col items-center gap-8">
          <Link href={base} aria-label={store.name} className="group flex flex-col items-center gap-2">
            {store.logoUrl ? (
              <ThemedImage src={store.logoUrl} alt={store.name} className="size-9" sizes="36px" imgClassName="object-contain" />
            ) : (
              <span className="font-[family-name:var(--st-font-display)] text-2xl leading-none tracking-tight">
                {store.name.slice(0, 1)}
              </span>
            )}
            <span className="h-px w-5 bg-[var(--st-border)] transition-all group-hover:w-8" />
          </Link>
          <span className="select-none text-[9px] tracking-[0.34em] uppercase text-[var(--st-muted)] [writing-mode:vertical-rl]">
            {store.name}
          </span>
        </div>
        <nav className="flex flex-col items-center gap-7 text-[var(--st-fg)]">
          <ThemeButton bare type="button" onClick={() => setMenu(true)} aria-label={t(locale, 'القائمة', 'Menu')} className="transition-colors hover:text-[var(--st-accent)]">
            <Menu className="size-[19px]" strokeWidth={1.4} />
          </ThemeButton>
          <ThemeButton bare type="button" onClick={() => setSearch(true)} aria-label={t(locale, 'بحث', 'Search')} className="transition-colors hover:text-[var(--st-accent)]">
            <Search className="size-[19px]" strokeWidth={1.4} />
          </ThemeButton>
          <CartTrigger slug={store.slug} iconClassName="block size-[19px]" className="text-[var(--st-fg)] hover:text-[var(--st-accent)]" />
          <Link href={`${base}/account`} aria-label={t(locale, 'حسابي', 'Account')} className="transition-colors hover:text-[var(--st-accent)]">
            <User className="size-[19px]" strokeWidth={1.4} />
          </Link>
        </nav>
        <LanguageSwitch locale={locale} className="text-[10px] tracking-[0.2em] uppercase text-[var(--st-muted)] hover:text-[var(--st-accent)]" />
      </aside>

      {menu ? (
        <div className="fixed inset-0 z-50 grid bg-[color-mix(in_srgb,var(--st-bg)_97%,transparent)] backdrop-blur-sm">
          <ThemeButton bare
            type="button"
            onClick={() => setMenu(false)}
            className="absolute end-6 top-6 grid size-11 place-items-center rounded-full border border-[var(--st-border)] transition-colors hover:border-[var(--st-fg)]"
            aria-label={t(locale, 'إغلاق', 'Close')}
          >
            <X className="size-5" strokeWidth={1.4} />
          </ThemeButton>
          <div className="mx-auto flex w-full max-w-4xl flex-col justify-center px-8 py-20 lg:ps-24">
            <p className="mb-10 text-[11px] tracking-[0.32em] uppercase text-[var(--st-muted)]">
              {t(locale, 'تصفح المتجر', 'Browse the house')}
            </p>
            <nav className="flex flex-col">
              <Link href={`${base}/products`} onClick={() => setMenu(false)} className="group flex items-baseline justify-between border-b border-[var(--st-border)] py-5 font-[family-name:var(--st-font-display)] text-4xl transition-colors hover:text-[var(--st-accent)] md:text-5xl">
                {t(locale, 'كل القطع', 'All pieces')}
                <ChevronRight className="size-5 opacity-0 transition-opacity group-hover:opacity-100 rtl:rotate-180" />
              </Link>
              {categories.map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`} onClick={() => setMenu(false)} className="group flex items-baseline justify-between border-b border-[var(--st-border)] py-5 font-[family-name:var(--st-font-display)] text-4xl transition-colors hover:text-[var(--st-accent)] md:text-5xl">
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                  <ChevronRight className="size-5 opacity-0 transition-opacity group-hover:opacity-100 rtl:rotate-180" />
                </Link>
              ))}
            </nav>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-[12px] text-[var(--st-muted)]">
              <Link href={`${base}/account`} onClick={() => setMenu(false)} className="hover:text-[var(--st-fg)]">{t(locale, 'حسابي', 'My account')}</Link>
              <LanguageSwitch locale={locale} className="hover:text-[var(--st-fg)]" />
              {store.contactPhone ? <span dir="ltr">{store.contactPhone}</span> : null}
            </div>
          </div>
        </div>
      ) : null}

      {search ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-[color-mix(in_srgb,var(--st-bg)_96%,transparent)] px-6 pt-32 backdrop-blur-sm">
          <ThemeButton bare
            type="button"
            onClick={() => setSearch(false)}
            className="absolute end-6 top-6 grid size-11 place-items-center rounded-full border border-[var(--st-border)]"
            aria-label={t(locale, 'إغلاق', 'Close')}
          >
            <X className="size-5" strokeWidth={1.4} />
          </ThemeButton>
          <div className="w-full max-w-xl">
            <p className="mb-6 text-[11px] tracking-[0.32em] uppercase text-[var(--st-muted)]">{t(locale, 'ابحث', 'Search')}</p>
            <SearchBox
              slug={store.slug}
              base={base}
              locale={locale}
              currency={store.currency}
              inputClassName="font-[family-name:var(--st-font-display)] text-2xl md:text-3xl"
              placeholder={t(locale, 'اسم القطعة أو المجموعة…', 'A piece, a collection…')}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}

export function Footer({ store, locale, base, categories }: ThemeFooterProps) {
  return (
    <footer className="border-t border-[var(--st-border)] px-6 py-12 md:px-12">
      <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-[family-name:var(--st-font-display)] text-3xl">{store.name}</p>
          <p className="mt-3 max-w-sm text-[13px] leading-6 text-[var(--st-muted)]">
            {t(locale, 'قطع مختارة بعين هادئة، تُشحن من الاستوديو إلى بابك.', 'Pieces chosen with a quiet eye, shipped from the studio to your door.')}
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-7 gap-y-3 text-[11px] tracking-[0.2em] uppercase text-[var(--st-muted)]">
          {categories.slice(0, 4).map((c) => (
            <Link key={c.id} href={`${base}/c/${c.slug}`} className="hover:text-[var(--st-fg)]">
              {locale === 'ar' ? c.nameAr : c.nameEn}
            </Link>
          ))}
          <Link href={`${base}/products`} className="hover:text-[var(--st-fg)]">{t(locale, 'كل القطع', 'All pieces')}</Link>
        </nav>
      </div>
      <div className="mt-10 flex flex-col gap-3 border-t border-[var(--st-border)] pt-6 text-[10px] tracking-[0.22em] uppercase text-[var(--st-muted)] md:flex-row md:items-center md:justify-between">
        <span>© {new Date().getFullYear()} {store.name} — {t(locale, 'جميع الحقوق محفوظة', 'All rights reserved')}</span>
        <div className="flex items-center gap-6">
          <LanguageSwitch locale={locale} className="hover:text-[var(--st-fg)]" />
          {store.contactPhone ? <span dir="ltr">{store.contactPhone}</span> : null}
        </div>
      </div>
    </footer>
  );
}

export function MobileNav({ store, locale, base }: ThemeBaseProps) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-card)_96%,transparent)] py-2 backdrop-blur-md lg:hidden">
      <Link href={base} className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.12em] uppercase text-[var(--st-muted)]">
        <span className="text-base leading-none">⌂</span>
        {t(locale, 'الرئيسية', 'Home')}
      </Link>
      <Link href={`${base}/products`} className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.12em] uppercase text-[var(--st-muted)]">
        <ShoppingBag className="size-[17px]" strokeWidth={1.4} />
        {t(locale, 'القطع', 'Shop')}
      </Link>
      <div className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.12em] uppercase text-[var(--st-muted)]">
        <CartTrigger slug={store.slug} iconClassName="block size-[17px]" />
        {t(locale, 'السلة', 'Cart')}
      </div>
      <Link href={`${base}/products`} className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.12em] uppercase text-[var(--st-muted)]">
        <Search className="size-[17px]" strokeWidth={1.4} />
        {t(locale, 'بحث', 'Search')}
      </Link>
      <Link href={`${base}/account`} className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.12em] uppercase text-[var(--st-muted)]">
        <User className="size-[17px]" strokeWidth={1.4} />
        {t(locale, 'حسابي', 'Account')}
      </Link>
    </nav>
  );
}
