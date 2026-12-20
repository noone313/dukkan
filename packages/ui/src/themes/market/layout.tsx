// FIX: market modular architecture - extracted layout (AnnouncementBar, Header, Footer)
'use client';

import Link from 'next/link';
import { Menu, Phone, ShieldCheck, Tag, Truck } from 'lucide-react';
import type { AnnouncementProps, ThemeFooterProps, ThemeHeaderProps } from '../types';
import { CartTrigger, LanguageSwitch, SearchBox } from '../shared';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function AnnouncementBar({ store, locale }: AnnouncementProps) {
  const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
  if (!text) return null;
  return (
    <div className="border-b border-[var(--st-border)] bg-[var(--st-band)] px-4 py-1.5 text-center text-[11.5px] font-medium text-[var(--st-fg)]">
      {text}
    </div>
  );
}

export function Header({ store, locale, base, categories }: ThemeHeaderProps) {
  return (
    <div className="st-header sticky top-0 z-40">
      <div className="border-b border-[var(--st-border)] bg-[var(--st-card)]">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between gap-4 px-4 text-[11px] text-[var(--st-muted)]">
          <div className="flex items-center gap-4">
            {store.contactPhone ? (
              <span className="inline-flex items-center gap-1.5" dir="ltr">
                <Phone className="size-3" /> {store.contactPhone}
              </span>
            ) : null}
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <Truck className="size-3" />
              {t(locale, 'توصيل خلال 2–5 أيام عمل', 'Delivery in 2–5 business days')}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href={`${base}/account`} className="hover:text-[var(--st-primary)]">
              {t(locale, 'تتبع طلبي', 'Track order')}
            </Link>
            <LanguageSwitch locale={locale} className="hover:text-[var(--st-primary)]" />
          </div>
        </div>
      </div>

      <div className="border-b border-[var(--st-border)] bg-[var(--st-card)]">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <details className="relative xl:hidden">
            <summary className="flex list-none items-center" aria-label={t(locale, 'الأقسام', 'Departments')}>
              <Menu className="size-5" />
            </summary>
            <nav className="st-pop absolute start-0 top-full z-50 flex w-64 flex-col gap-1 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3 text-sm shadow-[var(--st-shadow)]">
              <Link href={`${base}/products`} className="rounded px-2 py-2 hover:bg-[var(--st-bg)]">
                {t(locale, 'كل الأقسام', 'All departments')}
              </Link>
              {categories.map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`} className="rounded px-2 py-2 hover:bg-[var(--st-bg)]">
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </Link>
              ))}
            </nav>
          </details>

          <Link href={base} className="flex shrink-0 items-center gap-2">
            <span className="grid size-8 place-items-center rounded-[var(--st-radius)] bg-[var(--st-primary)] text-sm font-semibold text-[var(--st-primary-fg)]">
              {store.name.slice(0, 1)}
            </span>
            <span className="hidden text-[15px] font-semibold tracking-tight md:block">{store.name}</span>
          </Link>

          <div className="hidden flex-1 items-center rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-bg)] px-3 py-2 md:flex">
            <div className="w-full">
              <SearchBox
                slug={store.slug}
                base={base}
                locale={locale}
                currency={store.currency}
                inputClassName="text-sm"
                placeholder={t(locale, 'ابحث بالاسم أو الرمز SKU…', 'Search by name or SKU…')}
              />
            </div>
          </div>

          <div className="ms-auto flex items-center gap-5 text-[12px]">
            <Link href={`${base}/products`} className="hidden items-center gap-1.5 text-[var(--st-muted)] hover:text-[var(--st-primary)] sm:flex">
              <Tag className="size-4" /> {t(locale, 'العروض', 'Deals')}
            </Link>
            <CartTrigger slug={store.slug} iconClassName="block size-[19px]" />
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 pb-3 md:hidden">
          <div className="flex-1 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-bg)] px-3 py-2">
            <SearchBox
              slug={store.slug}
              base={base}
              locale={locale}
              currency={store.currency}
              inputClassName="text-sm"
              placeholder={t(locale, 'ابحث…', 'Search…')}
            />
          </div>
        </div>

        <div className="hidden border-t border-[var(--st-border)] xl:block">
          <nav className="mx-auto flex h-10 max-w-7xl items-center gap-7 px-4 text-[12px] font-medium text-[var(--st-muted)]">
            <Link href={`${base}/products`} className="text-[var(--st-fg)] hover:text-[var(--st-primary)]">
              {t(locale, 'كل المنتجات', 'All products')}
            </Link>
            {categories.slice(0, 6).map((c) => (
              <Link key={c.id} href={`${base}/c/${c.slug}`} className="hover:text-[var(--st-primary)]">
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
            <span className="ms-auto inline-flex items-center gap-1.5 text-[11px] text-[var(--st-accent)]">
              <ShieldCheck className="size-3.5" /> {t(locale, 'ضمان سنة على الإلكترونيات', '1-year electronics warranty')}
            </span>
          </nav>
        </div>
      </div>
    </div>
  );
}

export function Footer({ store, locale, base, categories, pages }: ThemeFooterProps) {
  return (
    <footer className="mt-10 border-t border-[var(--st-border)] bg-[var(--st-card)]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-[12.5px] md:grid-cols-4">
        <div>
          <p className="text-[15px] font-semibold">{store.name}</p>
          <p className="mt-2 leading-6 text-[var(--st-muted)]">
            {t(locale, 'كل ما تحتاجه للمنزل والعمل، بأسعار واضحة وتوصيل موثوق.', 'Everything for home and work, with clear pricing and dependable delivery.')}
          </p>
          <div className="mt-4 flex items-center gap-2 text-[10px] font-semibold text-[var(--st-muted)]">
            {['VISA', 'MC', 'COD'].map((tag) => (
              <span key={tag} className="rounded-[2px] border border-[var(--st-border)] px-1.5 py-1">{tag}</span>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--st-muted)]">{t(locale, 'الأقسام', 'Departments')}</p>
          <ul className="space-y-2">
            <li><Link href={`${base}/products`} className="hover:text-[var(--st-primary)]">{t(locale, 'كل المنتجات', 'All products')}</Link></li>
            {categories.slice(0, 3).map((c) => (
              <li key={c.id}><Link href={`${base}/c/${c.slug}`} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? c.nameAr : c.nameEn}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--st-muted)]">{t(locale, 'المساعدة', 'Support')}</p>
          <ul className="space-y-2">
            {pages.map((p) => (
              <li key={p.slug}><Link href={`${base}/page/${p.slug}`} className="hover:text-[var(--st-primary)]">{p.title}</Link></li>
            ))}
            <li><Link href={`${base}/account`} className="hover:text-[var(--st-primary)]">{t(locale, 'تتبع طلبي', 'Track my order')}</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--st-muted)]">{t(locale, 'تواصل', 'Contact')}</p>
          <ul className="space-y-2 text-[var(--st-muted)]">
            {store.contactPhone ? <li dir="ltr" className="text-start">{store.contactPhone}</li> : null}
            {store.contactEmail ? <li dir="ltr" className="text-start">{store.contactEmail}</li> : null}
          </ul>
          <LanguageSwitch locale={locale} className="mt-4 inline-block text-[var(--st-muted)] hover:text-[var(--st-primary)]" />
        </div>
      </div>
      <div className="border-t border-[var(--st-border)] py-3 text-center text-[11px] text-[var(--st-muted)]">
        © {new Date().getFullYear()} {store.name} · {t(locale, 'جميع الحقوق محفوظة', 'All rights reserved')}
      </div>
    </footer>
  );
}
