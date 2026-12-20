// REVIEW-FIX: extracted layout components (AnnouncementBar, Header, Footer) from index.tsx
'use client';

import Link from 'next/link';
import { Award, Menu, Search, ShieldCheck, User } from 'lucide-react';
import type { AnnouncementProps, ThemeFooterProps, ThemeHeaderProps } from '../types';
import {
  CartTrigger,
  LanguageSwitch,
  SearchBox,
  StickyHeader,
  ThemedImage,
} from '../shared';
import { ThemeBadge } from '../../primitives';

export function AnnouncementBar({ store, locale }: AnnouncementProps) {
  const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
  if (!text) return null;
  return (
    <div className="bg-[var(--st-primary)] px-4 py-1.5 text-center text-[11px] tracking-wide text-[var(--st-primary-fg)]">
      {text}
    </div>
  );
}

export function Header({ store, locale, base, categories }: ThemeHeaderProps) {
  return (
    <StickyHeader className="group">
      <div className="border-b border-[var(--st-border)] bg-[var(--st-card)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-5 px-4 transition-all group-data-[scrolled=true]:h-14">
          <details className="relative lg:hidden">
            <summary className="flex list-none items-center" aria-label="Menu">
              <Menu className="size-5" />
            </summary>
            <nav className="st-pop absolute start-0 top-full z-50 flex w-60 flex-col gap-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-4 text-sm shadow-[var(--st-shadow)]">
              {categories.map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`}>{locale === 'ar' ? c.nameAr : c.nameEn}</Link>
              ))}
              <LanguageSwitch locale={locale} className="text-[var(--st-muted)]" />
            </nav>
          </details>

          <Link href={base} className="flex shrink-0 items-center gap-2">
            {store.logoUrl ? (
              <ThemedImage src={store.logoUrl} alt={store.name} className="size-8 rounded-[calc(var(--st-radius)*0.7)]" sizes="32px" imgClassName="object-contain" />
            ) : (
              <span className="grid size-8 place-items-center rounded-[calc(var(--st-radius)*0.7)] bg-[var(--st-primary)] text-sm font-semibold text-[var(--st-primary-fg)]">
                {store.name.slice(0, 1)}
              </span>
            )}
            <span className="hidden text-[15px] font-semibold tracking-tight sm:block">{store.name}</span>
          </Link>

          <div className="hidden flex-1 items-center gap-2 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-bg)] px-3 py-2 lg:flex">
            <Search className="size-4 text-[var(--st-muted)]" />
            <div className="flex-1">
              <SearchBox
                slug={store.slug}
                base={base}
                locale={locale}
                currency={store.currency}
                inputClassName="text-sm"
                placeholder={locale === 'ar' ? 'ابحث عن منتج، ماركة، أو رمز…' : 'Search products, brands, or SKUs…'}
              />
            </div>
          </div>

          <div className="ms-auto flex items-center gap-5 text-[12px]">
            <Link href={`${base}/account`} className="hidden items-center gap-1.5 text-[var(--st-muted)] hover:text-[var(--st-primary)] sm:flex">
              <User className="size-4" /> {locale === 'ar' ? 'حسابي' : 'Account'}
            </Link>
            <CartTrigger slug={store.slug} iconClassName="block size-[18px]" />
          </div>
        </div>

        <div className="hidden border-t border-[var(--st-border)] lg:block">
          <nav className="mx-auto flex h-10 max-w-6xl items-center gap-8 px-4 text-[12px] font-medium text-[var(--st-muted)]">
            <Link href={`${base}/products`} className="text-[var(--st-fg)] hover:text-[var(--st-primary)]">
              {locale === 'ar' ? 'كل المنتجات' : 'All products'}
            </Link>
            {categories.slice(0, 5).map((c) => (
              <Link key={c.id} href={`${base}/c/${c.slug}`} className="flex items-center gap-1 hover:text-[var(--st-primary)]">
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
            <span className="ms-auto flex items-center gap-1 text-[11px] text-[var(--st-accent)]">
              <Award className="size-3.5" /> {locale === 'ar' ? 'ضمان أصالة' : 'Authenticity guaranteed'}
            </span>
          </nav>
        </div>
      </div>
    </StickyHeader>
  );
}

export function Footer({ store, locale, base, categories, pages }: ThemeFooterProps) {
  return (
    <footer className="mt-10 border-t border-[var(--st-border)] bg-[var(--st-card)]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-12">
        <div className="md:col-span-4">
          <p className="text-base font-semibold">{store.name}</p>
          <p className="mt-3 max-w-xs text-[13px] leading-6 text-[var(--st-muted)]">
            {locale === 'ar'
              ? 'تجربة شراء واضحة وموثوقة: أسعار عادلة، شحن سريع، وخدمة عملاء حقيقية.'
              : 'A clear, dependable shopping experience: fair prices, fast shipping, real support.'}
          </p>
          <div className="mt-5 flex items-center gap-2 text-[11px] text-[var(--st-muted)]">
            <ShieldCheck className="size-4 text-[var(--st-accent)]" />
            {locale === 'ar' ? 'دفع آمن ومحمي' : 'Secure, protected payments'}
          </div>
        </div>
        <div className="md:col-span-2">
          <p className="mb-3 text-[12px] font-semibold">{locale === 'ar' ? 'المتجر' : 'Shop'}</p>
          <ul className="space-y-2 text-[13px] text-[var(--st-muted)]">
            <li><Link href={`${base}/products`} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? 'كل المنتجات' : 'All products'}</Link></li>
            {categories.slice(0, 3).map((c) => (
              <li key={c.id}><Link href={`${base}/c/${c.slug}`} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? c.nameAr : c.nameEn}</Link></li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-2">
          <p className="mb-3 text-[12px] font-semibold">{locale === 'ar' ? 'المساعدة' : 'Support'}</p>
          <ul className="space-y-2 text-[13px] text-[var(--st-muted)]">
            {pages.map((p) => (
              <li key={p.slug}><Link href={`${base}/page/${p.slug}`} className="hover:text-[var(--st-primary)]">{p.title}</Link></li>
            ))}
            <li><Link href={`${base}/account`} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? 'تتبع طلبي' : 'Track my order'}</Link></li>
          </ul>
        </div>
        <div className="md:col-span-4">
          <p className="mb-3 text-[12px] font-semibold">{locale === 'ar' ? 'تواصل معنا' : 'Contact us'}</p>
          <ul className="space-y-2 text-[13px] text-[var(--st-muted)]">
            {store.contactPhone ? <li dir="ltr" className="text-start">{store.contactPhone}</li> : null}
            {store.contactEmail ? <li dir="ltr" className="text-start">{store.contactEmail}</li> : null}
          </ul>
          <div className="mt-5 flex items-center gap-2">
            {['VISA', 'MC', 'COD'].map((tag) => (
              // FIX: use ThemeBadge primitive
              <ThemeBadge key={tag} className="rounded-[3px] border-[var(--st-border)] px-2 py-1 text-[9.5px] tracking-wide text-[var(--st-muted)]">
                {tag}
              </ThemeBadge>
            ))}
          </div>
          <LanguageSwitch locale={locale} className="mt-5 inline-block text-[12px] text-[var(--st-muted)] hover:text-[var(--st-primary)]" />
        </div>
      </div>
      <div className="border-t border-[var(--st-border)] py-4 text-center text-[11px] text-[var(--st-muted)]">
        © {new Date().getFullYear()} {store.name} · {locale === 'ar' ? 'جميع الحقوق محفوظة' : 'All rights reserved'}
      </div>
    </footer>
  );
}
