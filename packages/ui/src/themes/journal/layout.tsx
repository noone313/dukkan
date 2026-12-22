// FIX: journal modular architecture - extracted layout (AnnouncementBar, Header, Footer)
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AnnouncementProps, ThemeFooterProps, ThemeHeaderProps } from '../types';
import { CartTrigger, LanguageSwitch, SearchBox, TrackOrderLink } from '../shared';
import { ThemeButton } from '../../primitives';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function AnnouncementBar({ store, locale }: AnnouncementProps) {
  const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
  if (!text) return null;
  return (
    <div className="border-b border-[var(--st-border)] bg-[var(--st-bg)] px-4 py-2 text-center font-[family-name:var(--st-font-display)] text-[12.5px] italic text-[var(--st-muted)]">
      {text}
    </div>
  );
}

export function Header({ store, locale, base, categories, pages }: ThemeHeaderProps) {
  const [menu, setMenu] = useState(false);
  return (
    <>
      <header className="border-b border-[var(--st-border)] bg-[var(--st-bg)]">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-5">
          <ThemeButton bare type="button" onClick={() => setMenu(true)} className="inline-flex w-fit items-center gap-2 text-[11px] tracking-[0.22em] uppercase text-[var(--st-fg)]" aria-label={t(locale, 'القائمة', 'Menu')}>
            <Menu className="size-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">{t(locale, 'القائمة', 'Menu')}</span>
          </ThemeButton>
          <Link href={base} className="text-center">
            <span className="block font-[family-name:var(--st-font-display)] text-2xl leading-none tracking-tight md:text-3xl">
              {store.name}
            </span>
            <span className="mt-1 block text-[8.5px] tracking-[0.42em] uppercase text-[var(--st-muted)]">
              {t(locale, 'دفتر الدار', 'The house journal')}
            </span>
          </Link>
          <div className="flex items-center justify-end gap-5">
            <LanguageSwitch locale={locale} className="hidden text-[10px] tracking-[0.2em] uppercase text-[var(--st-muted)] hover:text-[var(--st-fg)] sm:block" />
            <CartTrigger slug={store.slug} iconClassName="block size-[18px]" />
          </div>
        </div>
      </header>

      {menu ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--st-bg)]">
          <div className="mx-auto max-w-5xl px-6 py-8">
            <div className="flex items-center justify-between border-b border-[var(--st-border)] pb-5">
              <span className="font-[family-name:var(--st-font-display)] text-xl">{store.name}</span>
              <ThemeButton bare type="button" onClick={() => setMenu(false)} className="grid size-10 place-items-center rounded-full border border-[var(--st-border)]" aria-label={t(locale, 'إغلاق', 'Close')}>
                <X className="size-4" strokeWidth={1.5} />
              </ThemeButton>
            </div>
            <div className="grid gap-12 py-10 md:grid-cols-[1.4fr_1fr]">
              <nav className="flex flex-col">
                <Link href={`${base}/products`} onClick={() => setMenu(false)} className="group border-b border-[var(--st-border)] py-4 font-[family-name:var(--st-font-display)] text-4xl leading-tight transition-colors hover:text-[var(--st-accent)] md:text-5xl">
                  {t(locale, 'كل المختارات', 'All picks')}
                </Link>
                {categories.map((c) => (
                  <Link key={c.id} href={`${base}/c/${c.slug}`} onClick={() => setMenu(false)} className="border-b border-[var(--st-border)] py-4 font-[family-name:var(--st-font-display)] text-4xl leading-tight transition-colors hover:text-[var(--st-accent)] md:text-5xl">
                    {locale === 'ar' ? c.nameAr : c.nameEn}
                  </Link>
                ))}
              </nav>
              <div className="space-y-8">
                <SearchBox
                  slug={store.slug}
                  base={base}
                  locale={locale}
                  currency={store.currency}
                  inputClassName="text-lg"
                  placeholder={t(locale, 'ابحث في الدفتر…', 'Search the journal…')}
                />
                <div className="space-y-2 text-[13px] text-[var(--st-muted)]">
                  <TrackOrderLink base={base} locale={locale} onClick={() => setMenu(false)} className="justify-start gap-2 text-[13px] text-[var(--st-fg)]" />
                  {pages.slice(0, 3).map((p) => (
                    <Link key={p.slug} href={`${base}/page/${p.slug}`} onClick={() => setMenu(false)} className="block hover:text-[var(--st-fg)]">{p.title}</Link>
                  ))}
                  <LanguageSwitch locale={locale} className="inline-block pt-3 hover:text-[var(--st-fg)]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function Footer({ store, locale, base, categories, pages }: ThemeFooterProps) {
  return (
    <footer className="border-t border-[var(--st-border)] bg-[var(--st-bg)]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-[family-name:var(--st-font-display)] text-4xl leading-tight">{store.name}</p>
          <p className="mt-4 max-w-sm text-[14px] leading-7 text-[var(--st-muted)]">
            {t(locale, 'دفتر دار صغيرة: قصص، وصفات، وقطع تُصنع ببطء.', 'The journal of a small house: stories, recipes, and pieces made slowly.')}
          </p>
          <LanguageSwitch locale={locale} className="mt-6 inline-block text-[10px] tracking-[0.24em] uppercase text-[var(--st-muted)] hover:text-[var(--st-fg)]" />
        </div>
        <div>
          <p className="mb-3 text-[10px] tracking-[0.28em] uppercase text-[var(--st-muted)]">{t(locale, 'الفصول', 'Chapters')}</p>
          <ul className="space-y-2 text-[13px] text-[var(--st-muted)]">
            {categories.map((c) => (
              <li key={c.id}><Link href={`${base}/c/${c.slug}`} className="hover:text-[var(--st-fg)]">{locale === 'ar' ? c.nameAr : c.nameEn}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-3 text-[10px] tracking-[0.28em] uppercase text-[var(--st-muted)]">{t(locale, 'الدار', 'The house')}</p>
          <ul className="space-y-2 text-[13px] text-[var(--st-muted)]">
            {pages.map((p) => (
              <li key={p.slug}><Link href={`${base}/page/${p.slug}`} className="hover:text-[var(--st-fg)]">{p.title}</Link></li>
            ))}
            <li><TrackOrderLink base={base} locale={locale} className="justify-start gap-2 text-[13px] text-[var(--st-fg)] hover:text-[var(--st-primary)]" /></li>
            {store.contactEmail ? <li dir="ltr" className="text-start">{store.contactEmail}</li> : null}
          </ul>
        </div>
      </div>
      <div className="border-t border-[var(--st-border)] py-4 text-center text-[10px] tracking-[0.24em] uppercase text-[var(--st-muted)]">
        © {new Date().getFullYear()} {store.name} — {t(locale, 'طُبع بعناية', 'Printed with care')}
      </div>
    </footer>
  );
}
