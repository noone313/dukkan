// mono theme - chrome: hairline header, text-first footer
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import type { AnnouncementProps, ThemeFooterProps, ThemeHeaderProps } from '../types';
import { CartTrigger, LanguageSwitch, SearchBox, ThemedImage, TrackOrderLink } from '../shared';
import { useTheme } from '../shared/theme-context';
import { ThemeButton } from '../../primitives';

export function AnnouncementBar({ store, locale }: AnnouncementProps) {
  const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
  if (!text) return null;
  return (
    <div className="border-b border-[var(--st-border)] bg-[var(--st-bg)] px-4 py-2 text-center text-[10.5px] uppercase tracking-[0.14em] text-[var(--st-muted)]">
      {text}
    </div>
  );
}

export function Header({ store, locale, base, categories, pages }: ThemeHeaderProps) {
  const { t } = useTheme();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const links = [
    { href: `${base}/products`, label: t('theme.mono.header.products') },
    ...categories.slice(0, 3).map((c) => ({ href: `${base}/c/${c.slug}`, label: locale === 'ar' ? c.nameAr : c.nameEn })),
    ...pages.slice(0, 2).map((p) => ({ href: `${base}/page/${p.slug}`, label: p.title })),
  ];
  const logo = store.logoUrl ? (
    <ThemedImage src={store.logoUrl} alt={store.name} className="h-7 w-24" sizes="96px" imgClassName="object-contain" />
  ) : (
    <span className="font-[family-name:var(--st-font-display)] text-[15px] font-medium uppercase tracking-[0.22em]">
      {store.name}
    </span>
  );

  return (
    <>
      <header className="st-header sticky top-0 z-40 border-b border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-bg)_96%,transparent)] backdrop-blur" data-testid="mono-header">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 md:h-16">
          <ThemeButton bare type="button" onClick={() => setMenu(true)} className="grid size-11 place-items-center md:hidden" aria-label={t('storefront.header.menu')}>
            <Menu className="size-5" aria-hidden />
          </ThemeButton>
          <Link href={base} className="inline-flex min-h-10 items-center">{logo}</Link>
          <nav className="hidden flex-1 items-center justify-center gap-7 text-[12px] text-[var(--st-muted)] md:flex" aria-label={t('storefront.header.navigation')}>
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="inline-flex min-h-10 items-center underline-offset-4 transition-colors hover:text-[var(--st-fg)] hover:underline">
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-1 md:gap-3">
            <ThemeButton bare type="button" onClick={() => setSearch((v) => !v)} className="grid size-11 place-items-center" aria-label={t('storefront.search.search')} aria-expanded={search}>
              <Search className="size-5" aria-hidden />
            </ThemeButton>
            <TrackOrderLink base={base} locale={locale} showText={false} className="hidden text-[var(--st-fg)] hover:text-[var(--st-muted)] md:inline-flex" iconClassName="size-5" />
            <CartTrigger slug={store.slug} label={t('storefront.header.cart')} className="min-h-11 min-w-11 justify-center px-1" iconClassName="block size-5" />
          </div>
        </div>
        {search ? (
          <div className="border-t border-[var(--st-border)]">
            <div className="mx-auto max-w-3xl px-4 py-3">
              <SearchBox slug={store.slug} base={base} locale={locale} currency={store.currency} inputClassName="h-11 border-b border-[var(--st-border)] px-1 text-[14px]" />
            </div>
          </div>
        ) : null}
      </header>

      {menu ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--st-bg)] md:hidden">
          <div className="px-5 py-5">
            <div className="flex items-center justify-between border-b border-[var(--st-border)] pb-4">
              <span className="text-[13px] font-medium uppercase tracking-[0.2em]">{store.name}</span>
              <ThemeButton bare type="button" onClick={() => setMenu(false)} className="grid size-11 place-items-center" aria-label={t('storefront.general.close')}>
                <X className="size-5" aria-hidden />
              </ThemeButton>
            </div>
            <nav className="flex flex-col py-2" aria-label={t('storefront.header.categories')}>
              <Link href={`${base}/products`} onClick={() => setMenu(false)} className="flex min-h-12 items-center border-b border-[var(--st-border)] text-[14px]">
                {t('storefront.header.allProducts')}
              </Link>
              {categories.map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`} onClick={() => setMenu(false)} className="flex min-h-12 items-center border-b border-[var(--st-border)] text-[14px]">
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </Link>
              ))}
              {pages.map((p) => (
                <Link key={p.slug} href={`${base}/page/${p.slug}`} onClick={() => setMenu(false)} className="flex min-h-12 items-center border-b border-[var(--st-border)] text-[14px]">
                  {p.title}
                </Link>
              ))}
            </nav>
            <div className="mt-5 flex items-center gap-5 text-[12px] text-[var(--st-muted)]">
              <TrackOrderLink base={base} locale={locale} onClick={() => setMenu(false)} className="gap-2 text-[13px] text-[var(--st-fg)]" />
              <LanguageSwitch locale={locale} className="inline-flex min-h-11 items-center" />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function Footer({ store, locale, base, categories, pages }: ThemeFooterProps) {
  const { t } = useTheme();
  return (
    <footer className="mt-14 border-t border-[var(--st-border)]">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.8fr_0.8fr_0.9fr]">
          <div>
            <p className="font-[family-name:var(--st-font-display)] text-[13px] font-medium uppercase tracking-[0.22em]">{store.name}</p>
            <p className="mt-3 max-w-xs text-[12px] leading-6 text-[var(--st-muted)]">
              {t('theme.mono.footer.blurb')}
            </p>
          </div>
          <nav className="flex flex-col" aria-label={t('storefront.header.categories')}>
            <p className="mb-3 text-[10.5px] uppercase tracking-[0.16em] text-[var(--st-muted)]">{t('theme.mono.footer.shop')}</p>
            <Link href={`${base}/products`} className="inline-flex min-h-8 items-center text-[12px] hover:underline">{t('storefront.header.allProducts')}</Link>
            {categories.slice(0, 5).map((c) => (
              <Link key={c.id} href={`${base}/c/${c.slug}`} className="inline-flex min-h-8 items-center text-[12px] hover:underline">
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
          </nav>
          <nav className="flex flex-col" aria-label={t('storefront.footer.store')}>
            <p className="mb-3 text-[10.5px] uppercase tracking-[0.16em] text-[var(--st-muted)]">{t('storefront.footer.store')}</p>
            {pages.slice(0, 5).map((p) => (
              <Link key={p.slug} href={`${base}/page/${p.slug}`} className="inline-flex min-h-8 items-center text-[12px] hover:underline">{p.title}</Link>
            ))}
            <TrackOrderLink base={base} locale={locale} className="justify-start gap-2 text-[12px] text-[var(--st-fg)] hover:underline" />
          </nav>
          <div>
            <p className="mb-3 text-[10.5px] uppercase tracking-[0.16em] text-[var(--st-muted)]">{t('storefront.footer.contact')}</p>
            {store.contactPhone ? <p dir="ltr" className="text-start text-[12px]">{store.contactPhone}</p> : null}
            {store.contactEmail ? <p dir="ltr" className="mt-1 text-start text-[12px]">{store.contactEmail}</p> : null}
            <LanguageSwitch locale={locale} className="mt-3 inline-flex min-h-8 items-center text-[12px]" />
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--st-border)] pt-4 text-[10.5px] uppercase tracking-[0.12em] text-[var(--st-muted)]">
          <span>© {new Date().getFullYear()} {store.name}</span>
          <span>{t('storefront.info.pricesCurrency')}</span>
        </div>
      </div>
    </footer>
  );
}
