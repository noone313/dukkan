'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge, Button, Input, Pagination, Select } from '@dukkan/ui';
import { Search } from 'lucide-react';
import { fmtDate, fmtMoney } from '@/lib/format';
import { useI18n } from '@/components/i18n-provider';
import type { OrderRow, PageMeta } from '@/lib/types';

type Locale = 'ar' | 'en';

const STATUSES = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export function OrdersClient({
  locale,
  storeSlug,
  initial,
  meta,
  query,
}: {
  locale: Locale;
  storeSlug: string;
  initial: OrderRow[];
  meta: PageMeta;
  query: { q?: string; status?: string; page?: string };
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [search, setSearch] = useState(query.q ?? '');
  const base = `/${locale}/dashboard/orders`;

  const navigate = (patch: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    const merged = { ...query, ...patch };
    for (const [k, v] of Object.entries(merged)) {
      if (v === undefined || v === '') continue;
      if (k === 'page' && String(v) === '1') continue;
      params.set(k, String(v));
    }
    router.push(`${base}?store=${storeSlug}${params.toString() ? `&${params}` : ''}`);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('dash.ordersTitle')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('dash.ordersSubtitle')}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ q: search, page: 1 });
          }}
          className="flex flex-1 gap-2 sm:max-w-sm"
        >
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('common.searchPlaceholder')}
            className="h-9"
          />
          <Button type="submit" variant="outline">
            <Search className="size-3.5" />
          </Button>
        </form>
        <Select value={query.status ?? ''} onChange={(e) => navigate({ status: e.target.value, page: 1 })} className="w-40">
          <option value="">{t('common.all')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`status.${s}`)}
            </option>
          ))}
        </Select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.order')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.customer')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.items')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('common.total')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('common.status')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('common.date')}</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {initial.map((o) => (
              <tr key={o.id} className="border-b border-border last:border-0 hover:bg-secondary/30">
                <td className="px-4 py-3 font-medium">#{o.number}</td>
                <td className="px-4 py-3">
                  <p className="text-sm">{o.shippingName}</p>
                  <p className="text-xs text-muted-foreground" dir="ltr">
                    {o.email}
                  </p>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{o.itemCount ?? 0}</td>
                <td className="px-4 py-3">
                  {fmtMoney(o.total, o.currency, locale)}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={o.status}>{t(`status.${o.status}`)}</Badge>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{fmtDate(o.createdAt, locale, true)}</td>
                <td className="px-4 py-3 text-end">
                  <Link href={`${base}/${o.id}?store=${storeSlug}`}>
                    <Button size="sm" variant="outline">
                      {t('dash.viewOrder')}
                    </Button>
                  </Link>
                </td>
              </tr>
            ))}
            {initial.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-14 text-center text-sm text-muted-foreground">
                  {t('dash.noOrders')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        onPage={(p) => navigate({ page: p })}
        labels={{ prev: t('common.prev'), next: t('common.next'), page: t('common.page'), of: t('common.of') }}
      />
    </div>
  );
}
