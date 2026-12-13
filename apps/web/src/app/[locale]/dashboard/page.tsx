import Link from 'next/link';
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, StatCard } from '@dukkan/ui';
import { AlertTriangle, Eye, ShoppingBag, TrendingUp, Users } from 'lucide-react';
import { SalesChart } from '@/components/dash/sales-chart';
import { requireDash } from '@/lib/dash';
import { serverFetch } from '@/lib/api';
import { createTranslator } from '@/lib/i18n';
import { fmtDate, fmtMoney, fmtNumber, isLocale } from '@/lib/format';
import type { DashboardData, StoreSettingsData } from '@/lib/types';
import { notFound } from 'next/navigation';

export default async function OverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ days?: string; store?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const { store } = await requireDash(locale, sp.store);
  const t = createTranslator(locale);
  const days = [7, 30, 90].includes(Number(sp.days)) ? Number(sp.days) : 30;
  const [data, settings] = await Promise.all([
    serverFetch<DashboardData>(`/merchant/dashboard?days=${days}`, { storeId: store.id }),
    serverFetch<StoreSettingsData>('/merchant/settings', { storeId: store.id }),
  ]);
  const currency = settings.store.currency;
  const money = (v: number | string) => fmtMoney(v, currency, locale);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t('dash.overviewTitle')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('dash.overviewSubtitle', { store: store.name })}</p>
        </div>
        <div className="flex rounded-lg border border-border bg-card p-0.5">
          {[7, 30, 90].map((d) => (
            <Link
              key={d}
              href={`/${locale}/dashboard?days=${d}&store=${store.slug}`}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                days === d ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t('dash.range', { days: d })}
            </Link>
          ))}
        </div>
      </div>

      {store.status === 'pending' && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>{t('dash.storePendingBanner')}</p>
        </div>
      )}
      {store.status === 'suspended' && (
        <div className="flex items-start gap-3 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>{t('errors.storeUnavailableBody')}</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t('dash.revenue')} value={money(data.revenue)} icon={<TrendingUp className="size-4" />} />
        <StatCard label={t('dash.orders')} value={fmtNumber(data.orders, locale)} icon={<ShoppingBag className="size-4" />} />
        <StatCard label={t('dash.customers')} value={fmtNumber(data.customers, locale)} icon={<Users className="size-4" />} />
        <StatCard
          label={t('dash.conversion')}
          value={`${data.conversion}%`}
          hint={t('dash.conversionHint')}
          icon={<Eye className="size-4" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t('dash.salesOverTime')}</CardTitle>
          </CardHeader>
          <CardContent>
            <SalesChart data={data.chart} locale={locale} currency={currency} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('dash.lowStock')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.lowStock.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">{t('dash.lowStockEmpty')}</p>}
            {data.lowStock.map((p) => (
              <Link
                key={p.id}
                href={`/${locale}/dashboard/products/${p.id}?store=${store.slug}`}
                className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm hover:bg-secondary/40"
              >
                <span className="truncate">{locale === 'ar' ? p.nameAr : p.nameEn}</span>
                <Badge tone={p.stock === 0 ? 'cancelled' : 'pending'}>{fmtNumber(p.stock, locale)}</Badge>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('dash.topProducts')}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {data.topProducts.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">{t('dash.noSales')}</p>
            ) : (
              <div className="divide-y divide-border">
                {data.topProducts.map((p, i) => (
                  <div key={`${p.productId}-${i}`} className="flex items-center gap-3 px-5 py-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{locale === 'ar' ? p.nameAr : p.nameEn}</p>
                      <p className="text-xs text-muted-foreground">{t('dash.unitsSold', { count: p.qty })}</p>
                    </div>
                    <span className="text-sm">{money(p.revenue)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('dash.recentOrders')}</CardTitle>
            <Link href={`/${locale}/dashboard/orders?store=${store.slug}`} className="text-xs text-primary hover:underline">
              {t('common.viewAll')}
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {data.recentOrders.length === 0 ? (
              <EmptyState title={t('dash.noOrders')} />
            ) : (
              <div className="divide-y divide-border">
                {data.recentOrders.map((o) => (
                  <Link
                    key={o.id}
                    href={`/${locale}/dashboard/orders/${o.id}?store=${store.slug}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-secondary/40"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">#{o.number}</p>
                      <p className="truncate text-xs text-muted-foreground">{o.shippingName} · {fmtDate(o.createdAt, locale)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs">{fmtMoney(o.total, o.currency, locale)}</span>
                      <Badge tone={o.status}>{t(`status.${o.status}`)}</Badge>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
