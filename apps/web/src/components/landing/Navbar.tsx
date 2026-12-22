'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X, Globe } from 'lucide-react';
import { brand, brandHasDemoStore, brandDemoStoreUrl } from '@/lib/brand';

type NavItem = { href: string; label: string };

export function Navbar({ locale, className }: { locale: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const other = locale === 'ar' ? 'en' : 'ar';
  const base = pathname.replace(/^\/(ar|en)/, '') || '/';

  const nav: NavItem[] = [
    { href: '#features', label: locale === 'ar' ? 'المزايا' : 'Features' },
    { href: '#themes', label: locale === 'ar' ? 'القوالب' : 'Themes' },
    { href: '#how-it-works', label: locale === 'ar' ? 'كيف تعمل' : 'How it works' },
    { href: '#faq', label: locale === 'ar' ? 'الأسئلة الشائعة' : 'FAQ' },
  ];

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const switchLanguage = () => {
    document.cookie = `NEXT_LOCALE=${other}; path=/; max-age=31536000`;
    router.push(`/${other}${base}`);
  };

  const authLinks: ReactNode[] = [
    <Link key="login" href={`/${locale}/login`} className="text-sm text-muted-foreground hover:text-foreground">
      {locale === 'ar' ? 'دخول التاجر' : 'Merchant login'}
    </Link>,
  ];
  if (brandHasDemoStore()) {
    authLinks.push(
      <Link
        key="demo"
        href={brandDemoStoreUrl(locale) ?? '/'}
        className="text-sm text-primary underline-offset-4 hover:underline"
      >
        {locale === 'ar' ? brand.nameAr + ' تجريبي' : brand.nameEn + ' demo'}
      </Link>,
    );
  }
  authLinks.push(
    <Link
      key="register"
      href={`/${locale}/register`}
      className="rounded-lg border border-primary bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition"
    >
      {locale === 'ar' ? 'ابدأ متجرك' : 'Start your store'}
    </Link>,
  );

  return (
    <nav
      className={[
        'sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/60',
        className,
      ].filter(Boolean).join(' ')}
      aria-label={locale === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link
          href={`/${locale}`}
          className="flex items-center gap-2"
          aria-label={brand.nameEn}
        >
          <span className="grid place-items-center rounded-xl bg-primary text-primary-foreground font-semibold size-8 text-sm">
            <span aria-hidden="true">د</span>
          </span>
          <span className="hidden sm:flex flex-col leading-tight">
            <span className="font-semibold text-foreground">{locale === 'ar' ? brand.nameAr : brand.nameEn}</span>
            <span className="text-[10px] text-muted-foreground tracking-tight">
              {locale === 'ar' ? 'منصة متاجر إلكترونية' : 'E-commerce platform'}
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-1 text-sm">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="text-muted-foreground hover:text-foreground transition">
                {item.label}
              </Link>
            ))}
            <div className="flex items-center gap-2">
              {authLinks}
              <button
                onClick={switchLanguage}
                className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-secondary transition"
                aria-label={locale === 'ar' ? 'التبديل إلى الإنجليزية' : 'Switch to English'}
              >
                <Globe className="size-4" aria-hidden="true" />
                <span className="sr-only">{other === 'ar' ? 'العربية' : 'English'}</span>
              </button>
            </div>
          </div>

          {/* Mobile toggle */}
          <button
            onClick={() => setOpen((o) => !o)}
            className="md:hidden rounded-lg p-2 text-muted-foreground hover:bg-secondary transition"
            aria-label={locale === 'ar' ? 'فتح القائمة' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-border bg-background px-4 pb-4">
          <div className="space-y-2">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg block px-4 py-3 text-start text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition"
                onMouseEnter={() => {}}
              >
                {item.label}
              </Link>
            ))}
            <div className="border-t border-border pt-3 space-y-2">
              {authLinks}
              <button
                onClick={() => { setOpen(false); switchLanguage(); }}
                className="rounded-lg border border-border bg-card px-4 py-3 text-start text-sm text-muted-foreground hover:bg-secondary transition"
                aria-label={locale === 'ar' ? 'التبديل اللغة' : 'Switch language'}
              >
                <div className="flex items-center justify-between">
                  <span>{locale === 'ar' ? 'English' : 'العربية'}</span>
                  <Globe className="size-4" aria-hidden="true" />
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
