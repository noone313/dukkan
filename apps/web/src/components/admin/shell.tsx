'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { ClipboardList, LayoutDashboard, LogOut, Package, Store } from 'lucide-react';
import type { SessionUser } from '@/lib/api-client';
import { clientFetch } from '@/lib/api-client';
import { useI18n } from '@/components/i18n-provider';

const NAV = [
  { href: '', labelKey: 'admin.nav.overview', icon: <LayoutDashboard className="size-4" /> },
  { href: '/stores', labelKey: 'admin.nav.stores', icon: <Store className="size-4" /> },
  { href: '/plans', labelKey: 'admin.nav.plans', icon: <Package className="size-4" /> },
  { href: '/audit', labelKey: 'admin.nav.audit', icon: <ClipboardList className="size-4" /> },
];

export function AdminShell({
  locale,
  user,
  children,
}: {
  locale: 'ar' | 'en';
  user: SessionUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();
  const base = `/${locale}/admin`;
  const otherLocale = locale === 'ar' ? 'en' : 'ar';

  const active = (href: string) => {
    const full = `${base}${href}`;
    if (!href) return pathname === base || pathname === `${base}/`;
    return pathname === full || pathname.startsWith(`${full}/`);
  };

  const logout = async () => {
    await clientFetch('/auth/logout', { method: 'POST' }).catch(() => undefined);
    router.push(`/${locale}/login`);
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
          <Link href={base} className="flex items-center gap-2 font-semibold">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Store className="size-4" />
            </span>
            <span className="hidden sm:inline">{t('admin.title')}</span>
          </Link>
          <nav className="flex items-center gap-1 overflow-x-auto text-sm">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={`${base}${item.href}`}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 transition-colors ${
                  active(item.href)
                    ? 'bg-primary/10 font-medium text-primary'
                    : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                }`}
              >
                {item.icon}
                <span className="hidden sm:inline">{t(item.labelKey)}</span>
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <Link
              href={`/${locale}/dashboard`}
              className="hidden rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-foreground sm:block"
            >
              {t('admin.backToApp')}
            </Link>
            <Link
              href={pathname.replace(/^\/(ar|en)/, `/${otherLocale}`)}
              className="rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              prefetch={false}
            >
              {otherLocale === 'ar' ? 'العربية' : 'EN'}
            </Link>
            <span className="hidden max-w-40 truncate text-xs text-muted-foreground md:block" dir="ltr">
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => void logout()}
              className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary/60 hover:text-danger"
              aria-label={t('common.signOut')}
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
