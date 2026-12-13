import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ClipboardList, ShoppingCart, Store, Users } from 'lucide-react';
import { Card, StatCard } from '@dukkan/ui';
import type { Locale } from '@dukkan/i18n';
import { serverFetch } from '@/lib/api';
import { isLocale, fmtDate, fmtMoney } from '@/lib/format';
import { createTranslator } from '@/lib/i18n';
import { requireAdmin } from '@/lib/dash';

interface Overview {
  totalStores: number;
  activeStores: number;
  merchants: number;
  totalOrders: number;
  revenueIqd: number;
  recentStores: {
    id: string;
    name: string;
    slug: string;
    status: string;
    plan: string;
    createdAt: string;
    ownerEmail: string | null;
  }[];
}

export default async function AdminOverviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const t = createTranslator(locale as Locale);
  const data = await serverFetch<Overview>('/admin/overview');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('admin.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('admin.recentStores')}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t('admin.totalStores')} value={data.totalStores} icon={<Store className="size-4" />} />
        <StatCard label={t('admin.activeStores')} value={data.activeStores} icon={<Store className="size-4" />} />
        <StatCard label={t('admin.totalMerchants')} value={data.merchants} icon={<Users className="size-4" />} />
        <StatCard
          label={t('admin.platformRevenue')}
          value={fmtMoney(data.revenueIqd, 'IQD', locale as Locale)}
          hint={`${t('admin.totalOrders')}: ${data.totalOrders}`}
          icon={<ShoppingCart className="size-4" />}
        />
      </div>

      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-sm font-medium">{t('admin.recentStores')}</h2>
          <Link href={`/${locale}/admin/stores`} className="flex items-center gap-1 text-xs text-primary hover:underline">
            {t('admin.nav.stores')}
            <ArrowRight className="size-3.5 rtl:rotate-180" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="px-4 py-2.5 text-start font-medium">{t('admin.storesTitle')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('admin.owner')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('admin.plan')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('common.status')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('common.date')}</th>
              </tr>
            </thead>
            <tbody>
              {data.recentStores.map((store) => (
                <tr key={store.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/${locale}/s/${store.slug}`} target="_blank" className="font-medium hover:underline">
                      {store.name}
                    </Link>
                    <p className="text-xs text-muted-foreground" dir="ltr">
                      {store.slug}.localhost:3000
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground" dir="ltr">
                    {store.ownerEmail ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-xs">{store.plan}</td>
                  <td className="px-4 py-3 text-xs">{t(`status.${store.status}`)}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{fmtDate(store.createdAt, locale as Locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Link
          href={`/${locale}/admin/audit`}
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <ClipboardList className="size-3.5" />
          {t('admin.nav.audit')}
        </Link>
      </div>
    </div>
  );
}
