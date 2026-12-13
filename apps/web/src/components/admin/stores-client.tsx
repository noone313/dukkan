'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Badge, Button } from '@dukkan/ui';
import type { Locale } from '@dukkan/i18n';
import { clientFetch } from '@/lib/api-client';
import { fmtDate } from '@/lib/format';
import { useI18n } from '@/components/i18n-provider';

export interface AdminStoreRow {
  id: string;
  name: string;
  slug: string;
  status: 'pending' | 'active' | 'suspended';
  plan: 'free' | 'pro';
  currency: string;
  createdAt: string;
  ownerEmail: string | null;
  ownerName: string | null;
  productsCount: number;
  ordersCount: number;
}

interface Meta {
  page: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
  total: number;
}

export function AdminStoresClient({
  locale,
  items,
  meta,
  filters,
}: {
  locale: Locale;
  items: AdminStoreRow[];
  meta: Meta;
  filters: { q: string; status: string; plan: string };
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [rows, setRows] = useState(items);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const base = `/${locale}/admin/stores`;

  const withFilters = (page?: number) => {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.status) params.set('status', filters.status);
    if (filters.plan) params.set('plan', filters.plan);
    if (page && page > 1) params.set('page', String(page));
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  };

  const applyFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const key of ['q', 'status', 'plan'] as const) {
      const value = String(form.get(key) ?? '').trim();
      if (value) params.set(key, value);
    }
    const qs = params.toString();
    router.push(qs ? `${base}?${qs}` : base);
  };

  const patch = async (store: AdminStoreRow, patch: { status?: string; plan?: string }) => {
    setBusyId(store.id);
    setError('');
    try {
      const res = await clientFetch<{ store: AdminStoreRow }>(`/admin/stores/${store.id}`, {
        method: 'PATCH',
        body: patch,
      });
      setRows((list) => list.map((row) => (row.id === store.id ? { ...row, ...res.store } : row)));
    } catch {
      setError(t('errors.generic'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('admin.storesTitle')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('admin.storesSubtitle')}</p>
      </div>

      <form onSubmit={applyFilters} className="flex flex-wrap items-center gap-2">
        <input
          name="q"
          defaultValue={filters.q}
          placeholder={t('common.searchPlaceholder')}
          className="h-9 w-56 rounded-md border border-border bg-card px-3 text-sm outline-none"
          aria-label="search"
        />
        <select
          name="status"
          defaultValue={filters.status}
          className="h-9 rounded-md border border-border bg-card px-2 text-sm"
        >
          <option value="">{t('common.all')}</option>
          <option value="pending">{t('status.pending_approval')}</option>
          <option value="active">{t('status.active')}</option>
          <option value="suspended">{t('status.suspended')}</option>
        </select>
        <select
          name="plan"
          defaultValue={filters.plan}
          className="h-9 rounded-md border border-border bg-card px-2 text-sm"
        >
          <option value="">{t('common.all')}</option>
          <option value="free">{t('admin.planFree')}</option>
          <option value="pro">{t('admin.planPro')}</option>
        </select>
        <Button type="submit" variant="outline" size="sm">
          {t('common.search')}
        </Button>
      </form>

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-2.5 text-start font-medium">{t('admin.storesTitle')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('admin.owner')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('admin.plan')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('common.status')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('common.date')}</th>
              <th className="px-4 py-2.5 text-end font-medium">{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((store) => {
              const busy = busyId === store.id;
              return (
                <tr key={store.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/${locale}/s/${store.slug}`} target="_blank" className="font-medium hover:underline">
                      {store.name}
                    </Link>
                    <p className="text-xs text-muted-foreground" dir="ltr">
                      {store.slug} · {store.productsCount} {t('admin.productsCount')} · {store.ordersCount}{' '}
                      {t('admin.ordersCount')}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-xs">{store.ownerName ?? '—'}</p>
                    <p className="text-xs text-muted-foreground" dir="ltr">
                      {store.ownerEmail ?? '—'}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={store.plan}
                      disabled={busy}
                      onChange={(e) => void patch(store, { plan: e.target.value })}
                      className="h-7 rounded-md border border-border bg-card px-1.5 text-xs"
                    >
                      <option value="free">{t('admin.planFree')}</option>
                      <option value="pro">{t('admin.planPro')}</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={store.status}>{t(`status.${store.status}`)}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{fmtDate(store.createdAt, locale)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {busy ? <Loader2 className="size-4 animate-spin text-muted-foreground" /> : null}
                      {store.status === 'pending' ? (
                        <Button size="sm" disabled={busy} onClick={() => void patch(store, { status: 'active' })}>
                          {t('admin.approve')}
                        </Button>
                      ) : null}
                      {store.status === 'active' ? (
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => void patch(store, { status: 'suspended' })}>
                          {t('admin.suspend')}
                        </Button>
                      ) : null}
                      {store.status === 'suspended' ? (
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => void patch(store, { status: 'active' })}>
                          {t('admin.reactivate')}
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">
                  {t('common.noResults')}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {meta.totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {meta.total} · {t('common.page')} {meta.page} / {meta.totalPages}
          </span>
          <div className="flex gap-2">
            {meta.hasPrev ? (
              <Link href={withFilters(meta.page - 1)}>
                <Button variant="outline" size="sm">
                  {t('common.prev')}
                </Button>
              </Link>
            ) : (
              <Button variant="outline" size="sm" disabled>
                {t('common.prev')}
              </Button>
            )}
            {meta.hasNext ? (
              <Link href={withFilters(meta.page + 1)}>
                <Button variant="outline" size="sm">
                  {t('common.next')}
                </Button>
              </Link>
            ) : (
              <Button variant="outline" size="sm" disabled>
                {t('common.next')}
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
