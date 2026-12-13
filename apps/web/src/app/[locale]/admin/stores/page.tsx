import { notFound } from 'next/navigation';
import type { Locale } from '@dukkan/i18n';
import { AdminStoresClient } from '@/components/admin/stores-client';
import { serverFetch } from '@/lib/api';
import { requireAdmin } from '@/lib/dash';
import { isLocale } from '@/lib/format';
import type { Paged } from '@/lib/types';
import type { AdminStoreRow } from '@/components/admin/stores-client';

export default async function AdminStoresPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; status?: string; plan?: string; page?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);

  const query = new URLSearchParams();
  if (sp.q) query.set('q', sp.q);
  if (sp.status) query.set('status', sp.status);
  if (sp.plan) query.set('plan', sp.plan);
  if (sp.page) query.set('page', sp.page);

  const data = await serverFetch<Paged<AdminStoreRow>>(`/admin/stores?${query.toString()}`);

  return (
    <AdminStoresClient
      locale={locale as Locale}
      items={data.items}
      meta={data.meta}
      filters={{ q: sp.q ?? '', status: sp.status ?? '', plan: sp.plan ?? '' }}
    />
  );
}
