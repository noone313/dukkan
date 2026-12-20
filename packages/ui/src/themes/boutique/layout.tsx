// FIX: boutique theme - layout (AnnouncementBar, Header, Footer, MobileNav)
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import type { AnnouncementProps, ThemeBaseProps, ThemeFooterProps, ThemeHeaderProps } from '../types';
import { CartTrigger, LanguageSwitch, SearchBox, ThemedImage } from '../shared';
import { ThemeButton } from '../../primitives';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function AnnouncementBar({ store, locale }: AnnouncementProps) {
  const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
  if (!text) return null;
  return (
    <div className="border-b border-[var(--st-border)] bg-[var(--st-bg)] px-4 py-2.5 text-center text-[10px] tracking-[0.3em] uppercase text-[var(--st-muted)]">
      {text}
    </div>
  );
}

export function Header({ store, locale, base, categories }: ThemeHeaderProps) {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  return (
    <>
      <header className="border-b border-[var(--st-border)] bg-[var(--st-bg)]">
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-6 md:px-10">
          <div className="flex items-center gap-6">
            <ThemeButton bare type="button" onClick={() => setMenu(true)} className="inline-flex items-center text-[var(--st-fg)] md:hidden" aria-label={t(locale, 'القائمة', 'Menu')}>
              <Menu className="size-5" strokeWidth={1.4} />
            </ThemeButton>
            <nav className="hidden items-center gap-7 text-[10.5px] tracking-[0.24em] uppercase text-[var(--st-muted)] md:flex">
              <Link href={`${base}/products`} className="transition-colors hover:text-[var(--st-fg)]">{t(locale, 'المجموعة', 'Shop')}</Link>
              {categories.slice(0, 3).map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`} className="transition-colors hover:text-[var(--st-fg)]">
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </Link>
              ))}
            </nav>
          </div>
          <Link href={base} className="text-center">
            {store.logoUrl ? (
              <ThemedImage src={store.logoUrl} alt={store.name} className="mx-auto h-9 w-24" sizes="96px" imgClassName="object-contain" />
            ) : (
              <span className="block font-[family-name:var(--st-font-display)] text-2xl leading-none tracking-[0.16em] uppercase md:text-[1.7rem]">
                {store.name}
              </span>
            )}
          </Link>
          <div className="flex items-center justify-end gap-5 text-[var(--st-fg)]">
            <ThemeButton bare type="button" onClick={() => setSearch(true)} className="hidden transition-colors hover:text-[var(--st-accent)] sm:inline-flex" aria-label={t(locale, 'بحث', 'Search')}>
              <Search className="size-[18px]" strokeWidth={1.4} />
            </ThemeButton>
            <LanguageSwitch locale={locale} className="hidden text-[10px] tracking-[0.22em] uppercase text-[var(--st-muted)] transition-colors hover:text-[var(--st-fg)] sm:inline" />
            <Link href={`${base}/account`} className="hidden transition-colors hover:text-[var(--st-accent)] sm:inline-flex" aria-label={t(locale, 'حسابي', 'Account')}>
              <User className="size-[18px]" strokeWidth={1.4} />
            </Link>
            <CartTrigger slug={store.slug} iconClassName="block size-[18px]" className="transition-colors hover:text-[var(--st-accent)]" />
          </div>
        </div>
      </header>

      {menu ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--st-bg)]">
          <div className="mx-auto max-w-4xl px-6 py-8">
            <div className="flex items-center justify-between border-b border-[var(--st-border)] pb-5">
              <span className="font-[family-name:var(--st-font-display)] text-xl tracking-[0.14em] uppercase">{store.name}</span>
              <ThemeButton bare type="button" onClick={() => setMenu(false)} className="grid size-10 place-items-center rounded-full border border-[var(--st-border)]" aria-label={t(locale, 'إغلاق', 'Close')}>
                <X className="size-4" strokeWidth={1.4} />
              </ThemeButton>
            </div>
            <nav className="flex flex-col py-8">
              <Link href={`${base}/products`} onClick={() => setMenu(false)} className="border-b border-[var(--st-border)] py-5 font-[family-name:var(--st-font-display)] text-4xl leading-tight transition-colors hover:text-[var(--st-accent)]">
                {t(locale, 'كل القطع', 'All pieces')}
              </Link>
              {categories.map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`} onClick={() => setMenu(false)} className="border-b border-[var(--st-border)] py-5 font-[family-name:var(--st-font-display)] text-4xl leading-tight transition-colors hover:text-[var(--st-accent)]">
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </Link>
              ))}
            </nav>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-[12px] text-[var(--st-muted)]">
              <Link href={`${base}/account`} onClick={() => setMenu(false)} className="hover:text-[var(--st-fg)]">{t(locale, 'حسابي', 'My account')}</Link>
              <LanguageSwitch locale={locale} className="hover:text-[var(--st-fg)]" />
            </div>
          </div>
        </div>
      ) : null}

      {search ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-[color-mix(in_srgb,var(--st-bg)_96%,transparent)] px-6 pt-32 backdrop-blur-sm">
          <ThemeButton bare type="button" onClick={() => setSearch(false)} className="absolute end-6 top-6 grid size-11 place-items-center rounded-full border border-[var(--st-border)]" aria-label={t(locale, 'إغلاق', 'Close')}>
            <X className="size-5" strokeWidth={1.4} />
          </ThemeButton>
          <div className="w-full max-w-xl">
            <p className="mb-6 text-[10px] tracking-[0.3em] uppercase text-[var(--st-muted)]">{t(locale, 'ابحث في المجموعة', 'Search the collection')}</p>
            <SearchBox
              slug={store.slug}
              base={base}
              locale={locale}
              currency={store.currency}
              inputClassName="font-[family-name:var(--st-font-display)] text-2xl md:text-3xl"
              placeholder={t(locale, 'اسم القطعة…', 'A piece…')}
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
      <div className="mx-auto max-w-5xl px-6 py-20 text-center">
        <p className="font-[family-name:var(--st-font-display)] text-4xl leading-tight tracking-[0.08em] md:text-5xl">{store.name}</p>
        <p className="mx-auto mt-5 max-w-md text-[13.5px] leading-7 text-[var(--st-muted)]">
          {t(locale, 'قطع مختارة بعناية، تُغلَّف وتُشحن من الاستوديو إلى بابك.', 'Considered pieces, wrapped and shipped from the studio to your door.')}
        </p>
        <nav className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3 text-[10.5px] tracking-[0.24em] uppercase text-[var(--st-muted)]">
          {categories.map((c) => (
            <Link key={c.id} href={`${base}/c/${c.slug}`} className="transition-colors hover:text-[var(--st-fg)]">
              {locale === 'ar' ? c.nameAr : c.nameEn}
            </Link>
          ))}
          <Link href={`${base}/products`} className="transition-colors hover:text-[var(--st-fg)]">{t(locale, 'كل القطع', 'All pieces')}</Link>
        </nav>
        <div className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-3 text-[11px] text-[var(--st-muted)]">
          {pages.slice(0, 3).map((p) => (
            <Link key={p.slug} href={`${base}/page/${p.slug}`} className="hover:text-[var(--st-fg)]">{p.title}</Link>
          ))}
          <Link href={`${base}/account`} className="hover:text-[var(--st-fg)]">{t(locale, 'حسابي', 'My account')}</Link>
        </div>
        <div className="mt-12 flex flex-col items-center gap-3 border-t border-[var(--st-border)] pt-6 text-[10px] tracking-[0.24em] uppercase text-[var(--st-muted)] sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} {store.name} — {t(locale, 'جميع الحقوق محفوظة', 'All rights reserved')}</span>
          <div className="flex items-center gap-6">
            <LanguageSwitch locale={locale} className="hover:text-[var(--st-fg)]" />
            {store.contactEmail ? <span dir="ltr">{store.contactEmail}</span> : null}
          </div>
        </div>
      </div>
    </footer>
  );
}

export function MobileNav({ store, locale, base }: ThemeBaseProps) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-card)_96%,transparent)] py-2 backdrop-blur-md md:hidden">
      <Link href={base} className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.14em] uppercase text-[var(--st-muted)]">
        <span className="text-base leading-none">⌂</span>
        {t(locale, 'الرئيسية', 'Home')}
      </Link>
      <Link href={`${base}/products`} className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.14em] uppercase text-[var(--st-muted)]">
        <ShoppingBag className="size-[17px]" strokeWidth={1.4} />
        {t(locale, 'المجموعة', 'Shop')}
      </Link>
      <div className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.14em] uppercase text-[var(--st-muted)]">
        <CartTrigger slug={store.slug} iconClassName="block size-[17px]" />
        {t(locale, 'السلة', 'Cart')}
      </div>
      <Link href={`${base}/account`} className="flex flex-col items-center gap-1 py-1.5 text-[9px] tracking-[0.14em] uppercase text-[var(--st-muted)]">
        <User className="size-[17px]" strokeWidth={1.4} />
        {t(locale, 'حسابي', 'Account')}
      </Link>
    </nav>
  );
}
