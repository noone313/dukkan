import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Button, Input } from '@dukkan/ui';
import { Search } from 'lucide-react';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { fmtDate, fmtMoney, isLocale } from '@/lib/format';
import type { CustomerRow, Paged, StoreSettingsData } from '@/lib/types';

export default async function CustomersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ store?: string; q?: string; page?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const { store } = await requireDash(locale, sp.store);

  const query = new URLSearchParams();
  if (sp.q) query.set('q', sp.q);
  if (sp.page) query.set('page', sp.page);
  const [list, settings] = await Promise.all([
    serverFetch<Paged<CustomerRow>>(`/merchant/customers?${query.toString()}`, { storeId: store.id }),
    serverFetch<StoreSettingsData>('/merchant/settings', { storeId: store.id }),
  ]);

  const pageLink = (page: number) => {
    const q = new URLSearchParams({ store: store.slug });
    if (sp.q) q.set('q', sp.q);
    if (page > 1) q.set('page', String(page));
    return `?${q.toString()}`;
  };

  const labels = {
    title: locale === 'ar' ? 'العملاء' : 'Customers',
    subtitle: locale === 'ar' ? 'قاعدة عملاء متجرك' : "Your store's customer base",
    orders: locale === 'ar' ? 'الطلبات' : 'Orders',
    spent: locale === 'ar' ? 'إجمالي الشراء' : 'Total spent',
    joined: locale === 'ar' ? 'تاريخ الانضمام' : 'Joined',
    empty: locale === 'ar' ? 'لا يوجد عملاء بعد' : 'No customers yet',
    search: locale === 'ar' ? 'بحث…' : 'Search…',
    prev: locale === 'ar' ? 'السابق' : 'Previous',
    next: locale === 'ar' ? 'التالي' : 'Next',
    page: locale === 'ar' ? 'صفحة' : 'Page',
    of: locale === 'ar' ? 'من' : 'of',
    account: locale === 'ar' ? 'لديه حساب' : 'Has account',
    guest: locale === 'ar' ? 'زائر' : 'Guest',
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{labels.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{labels.subtitle}</p>
      </div>

      <form method="GET" className="flex max-w-sm gap-2">
        <input type="hidden" name="store" value={store.slug} />
        <Input name="q" defaultValue={sp.q ?? ''} placeholder={labels.search} className="h-9" />
        <Button type="submit" variant="outline">
          <Search className="size-3.5" />
        </Button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-2.5 text-start font-medium">{labels.title}</th>
              <th className="px-4 py-2.5 text-start font-medium">{labels.account}</th>
              <th className="px-4 py-2.5 text-start font-medium">{labels.orders}</th>
              <th className="px-4 py-2.5 text-start font-medium">{labels.spent}</th>
              <th className="px-4 py-2.5 text-start font-medium">{labels.joined}</th>
            </tr>
          </thead>
          <tbody>
            {list.items.map((c) => (
              <tr key={c.id} className="border-b border-border last:border-0 hover:bg-secondary/30">
                <td className="px-4 py-3">
                  <p className="font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground" dir="ltr">
                    {c.email}
                    {c.phone ? ` · ${c.phone}` : ''}
                  </p>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{c.hasAccount ? labels.account : labels.guest}</td>
                <td className="px-4 py-3">{c.ordersCount}</td>
                <td className="px-4 py-3">{fmtMoney(c.totalSpent, settings.store.currency, locale)}</td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{fmtDate(c.createdAt, locale)}</td>
              </tr>
            ))}
            {list.items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-14 text-center text-sm text-muted-foreground">
                  {labels.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {list.meta.totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 px-1 py-3 text-sm">
          <span className="text-muted-foreground">
            {labels.page} {list.meta.page} {labels.of} {list.meta.totalPages}
          </span>
          <div className="flex gap-2">
            {list.meta.hasPrev ? (
              <Link href={pageLink(list.meta.page - 1)}>
                <Button variant="outline" size="sm">
                  {labels.prev}
                </Button>
              </Link>
            ) : (
              <Button variant="outline" size="sm" disabled>
                {labels.prev}
              </Button>
            )}
            {list.meta.hasNext ? (
              <Link href={pageLink(list.meta.page + 1)}>
                <Button variant="outline" size="sm">
                  {labels.next}
                </Button>
              </Link>
            ) : (
              <Button variant="outline" size="sm" disabled>
                {labels.next}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
