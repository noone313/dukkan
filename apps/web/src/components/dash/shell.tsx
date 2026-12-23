'use client';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTheme } from 'next-themes';
import {
  CreditCard,
  ExternalLink,
  FileText,
  FolderTree,
  Clock,
  LayoutDashboard,
  Landmark,
  LogOut,
  Menu,
  Moon,
  Package,
  Palette,
  Search,
  Settings,
  ShoppingCart,
  Sun,
  TicketPercent,
  Truck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import type { SessionUser } from '@/lib/api-client';
import { clientFetch } from '@/lib/api-client';
import { AbandonedCartBadge } from './abandoned-badge';
import { useI18n } from '@/components/i18n-provider';

type Store = SessionUser['stores'][number];

interface NavItem {
  href: string;
  labelKey: string;
  icon: ReactNode;
}

const NAV: NavItem[] = [
  { href: '', labelKey: 'dash.nav.overview', icon: <LayoutDashboard className="size-4" /> },
  { href: '/products', labelKey: 'dash.nav.products', icon: <Package className="size-4" /> },
  { href: '/categories', labelKey: 'dash.nav.categories', icon: <FolderTree className="size-4" /> },
  { href: '/orders', labelKey: 'dash.nav.orders', icon: <ShoppingCart className="size-4" /> },
  { href: '/abandoned-carts', labelKey: 'dash.nav.abandonedCarts', icon: <Clock className="size-4" /> },
  { href: '/cod-settlement', labelKey: 'dash.nav.codSettlement', icon: <Landmark className="size-4" /> },
  { href: '/customers', labelKey: 'dash.nav.customers', icon: <Users className="size-4" /> },
  { href: '/coupons', labelKey: 'dash.nav.coupons', icon: <TicketPercent className="size-4" /> },
  { href: '/pages', labelKey: 'dash.nav.pages', icon: <FileText className="size-4" /> },
  { href: '/shipping', labelKey: 'dash.nav.shipping', icon: <Truck className="size-4" /> },
  { href: '/payments', labelKey: 'dash.nav.payments', icon: <CreditCard className="size-4" /> },
  { href: '/staff', labelKey: 'dash.nav.staff', icon: <UserCog className="size-4" /> },
  { href: '/settings', labelKey: 'dash.nav.settings', icon: <Settings className="size-4" /> },
  { href: '/appearance', labelKey: 'dash.nav.appearance', icon: <Palette className="size-4" /> },
  { href: '/store-texts', labelKey: 'dash.nav.storeTexts', icon: <FileText className="size-4" /> },
];

function statusDot(status: string) {
  const color =
    status === 'active' ? 'bg-emerald-500' : status === 'pending' ? 'bg-amber-500' : 'bg-rose-500';
  return <span className={`size-2 rounded-full ${color}`} />;
}

export function DashShell({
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
  const searchParams = useSearchParams();
  const storeParam = searchParams.get('store');
  const store: Store | undefined = user.stores.find((s) => s.slug === storeParam) ?? user.stores[0];
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => setMobileOpen(false), [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!store) return null;

  const base = `/${locale}/dashboard`;
  const active = (href: string) => {
    const full = `${base}${href}`;
    if (!href) return pathname === base || pathname === `${base}/`;
    return pathname === full || pathname.startsWith(`${full}/`);
  };
  const switchStore = (slug: string) => {
    router.push(`${base}${slug === store.slug ? '' : `?store=${slug}`}`);
  };
  const logout = async () => {
    await clientFetch('/auth/logout', { method: 'POST' }).catch(() => undefined);
    router.push(`/${locale}/login`);
    router.refresh();
  };
  const otherLocale = locale === 'ar' ? 'en' : 'ar';

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Link href={`/${locale}`} className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-base font-semibold text-primary-foreground">
            د
          </span>
          <span className="text-base font-semibold">{locale === 'ar' ? 'دكان' : 'Dukkan'}</span>
        </Link>
        <button type="button" onClick={() => setMobileOpen(false)} className="text-muted-foreground md:hidden" aria-label={t('common.close')}>
          <X className="size-5" />
        </button>
      </div>
      <div className="mx-3 mb-3 rounded-lg border border-border bg-secondary/50 px-3 py-2.5">
        <p className="flex items-center gap-2 text-sm font-medium">
          {statusDot(store.status)}
          <span className="truncate">{store.name}</span>
        </p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground" dir="ltr">
          {store.slug}.localhost:3000
        </p>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={`${base}${item.href}${store.slug ? `?store=${store.slug}` : ''}`}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
              active(item.href)
                ? 'bg-primary/10 font-medium text-primary'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            {item.icon}
            {t(item.labelKey)}
            {item.href === '/abandoned-carts' ? <AbandonedCartBadge storeId={store.id} /> : null}
          </Link>
        ))}
        {user.isSuperAdmin && (
          <Link
            href={`/${locale}/admin`}
            className="mt-2 flex items-center gap-3 rounded-md border border-dashed border-border px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <Settings className="size-4" />
            {t('admin.title')}
          </Link>
        )}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-60 border-e border-border bg-card md:block">{sidebar}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 start-0 w-64 bg-card shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="md:ms-60">
        <header className="sticky top-0 z-30 flex h-14 min-w-0 items-center gap-2 border-b border-border bg-background/80 px-3 backdrop-blur sm:gap-3 sm:px-4">
          <button type="button" className="text-muted-foreground md:hidden" onClick={() => setMobileOpen(true)} aria-label={t('dash.menu')}>
            <Menu className="size-5" />
          </button>

          <select
            aria-label={t('dash.nav.settings')}
            value={store.slug}
            onChange={(e) => switchStore(e.target.value)}
            className="h-8 min-w-0 max-w-28 rounded-md border border-border bg-card px-2 text-sm sm:max-w-44"
          >
            {user.stores.map((s) => (
              <option key={s.id} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-card px-2 text-xs text-muted-foreground hover:bg-secondary/50 sm:max-w-sm sm:px-3"
          >
            <Search className="size-3.5" />
            <span className="truncate">{t('dash.search')}</span>
            <kbd className="ms-auto hidden rounded border border-border px-1.5 text-[10px] sm:inline">Ctrl K</kbd>
          </button>

          <div className="ms-auto flex items-center gap-1.5">
            <Link
              href={`/${locale}/s/${store.slug}`}
              target="_blank"
              className="hidden h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs text-muted-foreground hover:text-foreground sm:flex"
            >
              <ExternalLink className="size-3.5" />
              {t('common.viewStore')}
            </Link>
            <Link
              href={pathname.replace(/^\/(ar|en)/, `/${otherLocale}`)}
              className="hidden h-8 items-center rounded-md px-2 text-xs font-medium text-muted-foreground hover:text-foreground sm:flex"
              prefetch={false}
            >
              {otherLocale === 'ar' ? 'العربية' : 'EN'}
            </Link>
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
              aria-label={t('common.darkMode')}
            >
              <Sun className="size-4 dark:hidden" />
              <Moon className="hidden size-4 dark:block" />
            </button>
            <div className="flex items-center gap-2 border-s border-border ps-2">
              <span className="hidden max-w-32 truncate text-xs text-muted-foreground sm:block" dir="ltr">
                {user.email}
              </span>
              <button
                type="button"
                onClick={logout}
                className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary/60 hover:text-danger"
                aria-label={t('common.signOut')}
              >
                <LogOut className="size-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 md:px-6">{children}</main>
      </div>

      {searchOpen && <GlobalSearch locale={locale} storeId={store.id} onClose={() => setSearchOpen(false)} />}
    </div>
  );
}

interface SearchResults {
  products: { id: string; nameAr: string; nameEn: string }[];
  orders: { id: string; number: number; email: string; status: string }[];
  customers: { id: string; name: string; email: string }[];
}

function GlobalSearch({ locale, storeId, onClose }: { locale: 'ar' | 'en'; storeId: string; onClose: () => void }) {
  const { t } = useI18n();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    if (!q.trim()) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        setResults(await clientFetch<SearchResults>(`/merchant/search?q=${encodeURIComponent(q.trim())}`, { storeId }));
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [q, storeId]);

  const go = (path: string) => {
    onClose();
    router.push(`/${locale}/dashboard${path}?store=${storeId}`);
    router.refresh();
  };

  const empty = results && !results.products.length && !results.orders.length && !results.customers.length;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-lg overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search className="size-4 text-muted-foreground" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('dash.search')}
            className="h-12 flex-1 bg-transparent text-sm outline-none"
          />
          {loading && <span className="size-3.5 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />}
          <kbd className="rounded border border-border px-1.5 text-[10px] text-muted-foreground">Esc</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {!results && <p className="px-3 py-6 text-center text-xs text-muted-foreground">{t('dash.searchHint')}</p>}
          {empty && <p className="px-3 py-6 text-center text-xs text-muted-foreground">{t('common.noResults')}</p>}
          {results && results.products.length > 0 && (
            <Group label={t('dash.nav.products')}>
              {results.products.map((p) => (
                <Row key={p.id} onClick={() => go(`/products/${p.id}`)}>
                  <Package className="size-3.5 text-muted-foreground" />
                  {locale === 'ar' ? p.nameAr : p.nameEn}
                </Row>
              ))}
            </Group>
          )}
          {results && results.orders.length > 0 && (
            <Group label={t('dash.nav.orders')}>
              {results.orders.map((o) => (
                <Row key={o.id} onClick={() => go(`/orders/${o.id}`)}>
                  <ShoppingCart className="size-3.5 text-muted-foreground" />#{o.number} · {o.email}
                </Row>
              ))}
            </Group>
          )}
          {results && results.customers.length > 0 && (
            <Group label={t('dash.nav.customers')}>
              {results.customers.map((c) => (
                <Row key={c.id} onClick={() => go(`/customers`)}>
                  <Users className="size-3.5 text-muted-foreground" />
                  {c.name} · {c.email}
                </Row>
              ))}
            </Group>
          )}
        </div>
      </div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-1">
      <p className="px-3 py-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">{label}</p>
      {children}
    </div>
  );
}

function Row({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-start text-sm hover:bg-secondary/60"
    >
      {children}
    </button>
  );
}
