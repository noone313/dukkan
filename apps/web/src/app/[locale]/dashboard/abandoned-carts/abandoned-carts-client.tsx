'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { MessageCircle, Search, X } from 'lucide-react';
import { Badge, Button, ConfirmDialog, Input, Pagination, Select, useToast } from '@dukkan/ui';
import { clientFetch } from '@/lib/api-client';
import { fmtDate, fmtMoney } from '@/lib/format';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import type { AbandonedCartItem, AbandonedCartPage, AbandonedCartRow } from '@/lib/types';

type Locale = 'ar' | 'en';
const columnHelper = createColumnHelper<AbandonedCartRow>();
const STATUSES = ['open', 'recovered', 'ordered', 'dismissed'] as const;

function timeAgo(value: string, locale: Locale): string {
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return '—';
  const diff = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (diff < 60) return locale === 'ar' ? 'الآن' : 'just now';
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  if (diff < 3600) return rtf.format(Math.floor(diff / 60), 'minute');
  if (diff < 86400) return rtf.format(Math.floor(diff / 3600), 'hour');
  return rtf.format(Math.floor(diff / 86400), 'day');
}

export function AbandonedCartsClient({
  locale,
  storeId,
  storeSlug,
  initial,
  meta,
  query,
}: {
  locale: Locale;
  storeId: string;
  storeSlug: string;
  initial: AbandonedCartRow[];
  meta: AbandonedCartPage['meta'];
  query: { q?: string; status?: string; abandoned?: string; page?: string };
}) {
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [rows, setRows] = useState<AbandonedCartRow[]>(initial);
  const [search, setSearch] = useState(query.q ?? '');
  const [status, setStatus] = useState(query.status ?? '');
  const [onlyAbandoned, setOnlyAbandoned] = useState(query.abandoned === 'true');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dismissTarget, setDismissTarget] = useState<AbandonedCartRow | null>(null);

  useEffect(() => {
    setRows(initial);
  }, [initial]);

  const navigate = (patch: Record<string, string | number | boolean | undefined>) => {
    const params = new URLSearchParams();
    const merged = {
      store: storeSlug,
      q: search,
      status,
      abandoned: onlyAbandoned ? 'true' : '',
      page: 1,
      ...patch,
    };
    for (const [key, value] of Object.entries(merged)) {
      if (value === undefined || value === '') continue;
      if (typeof value === 'boolean' && !value) continue;
      params.set(key, String(value));
    }
    router.push(`/${locale}/dashboard/abandoned-carts?${params.toString()}`);
  };

  const contact = useCallback(
    async (row: AbandonedCartRow) => {
      setBusyId(row.id);
      try {
        const result = await clientFetch<{ href: string; message: string }>(
          `/merchant/abandoned-carts/${row.id}/contact`,
          { storeId, method: 'POST' },
        );
        window.open(result.href, '_blank', 'noopener,noreferrer');
        toast(t('dash.abandoned.contactQueued'), 'success');
        router.refresh();
      } catch (err) {
        toast(errorMessage((err as Error).message, t), 'error');
      } finally {
        setBusyId(null);
      }
    },
    [storeId, router, t, toast],
  );

  const dismiss = useCallback(
    async (row: AbandonedCartRow) => {
      setBusyId(row.id);
      try {
        await clientFetch<AbandonedCartRow>(`/merchant/abandoned-carts/${row.id}/dismiss`, {
          storeId,
          method: 'POST',
        });
        toast(t('dash.abandoned.dismissed'), 'success');
        router.refresh();
      } catch (err) {
        toast(errorMessage((err as Error).message, t), 'error');
      } finally {
        setBusyId(null);
        setDismissTarget(null);
      }
    },
    [storeId, router, t, toast],
  );

  const columns = useMemo(
    () => [
      columnHelper.accessor('customerName', {
        id: 'customer',
        header: t('dash.abandoned.customer'),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="min-w-36">
              <p className="text-sm font-medium">{item.customerName?.trim() || t('dash.abandoned.guest')}</p>
              <p className="text-xs text-muted-foreground" dir="ltr">
                {item.customerPhone}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor('items', {
        id: 'items',
        header: t('dash.abandoned.items'),
        cell: ({ row }) => {
          const item = row.original;
          const items = item.items as AbandonedCartItem[];
          const first = items[0];
          const name = first ? (locale === 'ar' ? first.nameAr : first.nameEn) : '';
          return (
            <div className="max-w-56">
              <p className="truncate text-sm">{first ? `${name} × ${first.qty}` : '—'}</p>
              <p className="text-xs text-muted-foreground">
                {item.itemCount} {locale === 'ar' ? 'قطعة' : 'items'}
                {items.length > 1 ? ` · +${items.length - 1}` : ''}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor('subtotal', {
        header: t('dash.abandoned.total'),
        cell: ({ row }) => (
          <span className="tabular-nums">{fmtMoney(row.original.subtotal, row.original.currency, locale)}</span>
        ),
      }),
      columnHelper.accessor('lastActivityAt', {
        header: t('dash.abandoned.lastActivity'),
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{timeAgo(row.original.lastActivityAt, locale)}</span>
        ),
      }),
      columnHelper.accessor('status', {
        header: t('common.status'),
        cell: ({ row }) => <Badge>{t(`dash.abandoned.status.${row.original.status}`)}</Badge>,
      }),
      columnHelper.accessor('contactedAt', {
        header: t('dash.abandoned.contacted'),
        cell: ({ row }) =>
          row.original.contactedAt ? (
            <span className="text-xs">{fmtDate(row.original.contactedAt, locale)}</span>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      }),
      columnHelper.display({
        id: 'actions',
        header: t('dash.abandoned.actions'),
        cell: ({ row }) => {
          const item = row.original;
          const canAct = item.status === 'open' || item.status === 'recovered';
          const busy = busyId === item.id;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                size="icon"
                variant="ghost"
                disabled={!canAct || busy}
                aria-label={t('dash.abandoned.recover')}
                title={t('dash.abandoned.recover')}
                onClick={() => void contact(item)}
              >
                <MessageCircle className="size-3.5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                disabled={!canAct || busy}
                aria-label={t('dash.abandoned.dismiss')}
                title={t('dash.abandoned.dismiss')}
                onClick={() => setDismissTarget(item)}
              >
                <X className="size-3.5" />
              </Button>
            </div>
          );
        },
      }),
    ],
    [locale, t, busyId, contact],
  );

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('dash.abandonedTitle')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('dash.abandonedSubtitle')}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            navigate({ q: search, page: 1 });
          }}
          className="flex flex-1 gap-2 sm:max-w-sm"
        >
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('dash.abandoned.searchPlaceholder')}
            className="h-9"
          />
          <Button type="submit" variant="outline">
            <Search className="size-3.5" />
          </Button>
        </form>
        <Select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            navigate({ status: event.target.value, page: 1 });
          }}
          className="w-44"
        >
          <option value="">{t('common.all')}</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {t(`dash.abandoned.status.${value}`)}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={onlyAbandoned}
            onChange={(event) => {
              setOnlyAbandoned(event.target.checked);
              navigate({ abandoned: event.target.checked, page: 1 });
            }}
          />
          {t('dash.abandoned.onlyAbandoned')}
        </label>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          {/* FIX(A11): header rows must be direct children of <thead> (no nested <tr>). */}
          <thead className="text-xs text-muted-foreground">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id} className="border-b border-border">
                {group.headers.map((header) => (
                  <th key={header.id} className="px-4 py-2.5 text-start font-medium">
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-b border-border last:border-0 hover:bg-secondary/30">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3 align-middle">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
            {table.getRowModel().rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-14 text-center text-sm text-muted-foreground">
                  {t('dash.abandoned.empty')}
                  <p className="mt-1 text-xs">{t('dash.abandoned.emptyHint')}</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        onPage={(page) => navigate({ page })}
        labels={{ prev: t('common.prev'), next: t('common.next'), page: t('common.page'), of: t('common.of') }}
      />

      <ConfirmDialog
        open={!!dismissTarget}
        onClose={() => setDismissTarget(null)}
        onConfirm={() => dismissTarget && void dismiss(dismissTarget)}
        loading={busyId === dismissTarget?.id}
        title={t('dash.abandoned.dismiss')}
        message={t('dash.abandoned.dismissConfirm')}
        confirmLabel={t('dash.abandoned.dismiss')}
      />
    </div>
  );
}