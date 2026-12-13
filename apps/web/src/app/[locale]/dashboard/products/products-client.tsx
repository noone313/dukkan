'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Badge, Button, ConfirmDialog, Input, Modal, Pagination, Select, useToast } from '@dukkan/ui';
import { Download, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { clientFetch } from '@/lib/api-client';
import { fmtMoney, fmtNumber } from '@/lib/format';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import type { CategoryRow, PageMeta, ProductRow } from '@/lib/types';

type Locale = 'ar' | 'en';
const columnHelper = createColumnHelper<ProductRow>();

export function ProductsClient({
  locale,
  storeId,
  storeSlug,
  currency,
  initial,
  meta,
  categories,
  query,
}: {
  locale: Locale;
  storeId: string;
  storeSlug: string;
  currency: string;
  initial: ProductRow[];
  meta: PageMeta;
  categories: CategoryRow[];
  query: { q?: string; status?: string; sort?: string; page?: string; categoryId?: string };
}) {
  const { t } = useI18n();
  const router = useRouter();
  const { toast } = useToast();
  const [rows, setRows] = useState(initial);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [confirm, setConfirm] = useState<ProductRow | null>(null);
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importName, setImportName] = useState('');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState(query.q ?? '');

  const base = `/${locale}/dashboard/products`;

  const navigate = (patch: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    const merged = { store: storeSlug, ...query, ...patch };
    for (const [k, v] of Object.entries(merged)) {
      if (v !== undefined && v !== '' && k !== 'store') params.set(k, String(v));
    }
    router.push(`${base}?store=${storeSlug}${params.toString() ? `&${params}` : ''}`);
  };

  const selectedIds = Object.keys(selected).filter((id) => selected[id]);

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: 'select',
        header: () => (
          <input
            type="checkbox"
            checked={rows.length > 0 && selectedIds.length === rows.length}
            onChange={(e) => {
              const next: Record<string, boolean> = {};
              if (e.target.checked) rows.forEach((r) => (next[r.id] = true));
              setSelected(next);
            }}
            aria-label={t('dash.bulkSelected', { count: rows.length })}
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            checked={!!selected[row.original.id]}
            onChange={(e) => setSelected((prev) => ({ ...prev, [row.original.id]: e.target.checked }))}
            aria-label={row.original.nameEn}
          />
        ),
      }),
      columnHelper.accessor('nameEn', {
        header: t('dash.product'),
        cell: ({ row }) => {
          const p = row.original;
          return (
            <Link href={`${base}/${p.id}?store=${storeSlug}`} className="flex items-center gap-3">
              {p.images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.images[0]} alt="" className="size-9 rounded-md border border-border object-cover" />
              ) : (
                <span className="grid size-9 place-items-center rounded-md bg-secondary text-xs font-semibold">
                  {(locale === 'ar' ? p.nameAr : p.nameEn).slice(0, 1)}
                </span>
              )}
              <span className="min-w-0">
                <span className="block max-w-48 truncate text-sm font-medium">{locale === 'ar' ? p.nameAr : p.nameEn}</span>
                <span className="block text-xs text-muted-foreground" dir="ltr">
                  {p.sku || '—'}
                </span>
              </span>
            </Link>
          );
        },
      }),
      columnHelper.accessor('categoryNameEn', {
        header: t('dash.category'),
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {locale === 'ar' ? row.original.categoryNameAr : row.original.categoryNameEn ?? '—'}
          </span>
        ),
      }),
      columnHelper.accessor('price', {
        header: t('common.price'),
        cell: ({ row }) => {
          const p = row.original;
          return (
            <span className="text-sm">
              {fmtMoney(p.salePrice ?? p.price, currency, locale)}
              {p.salePrice && (
                <span className="ms-1 text-xs text-muted-foreground line-through">{fmtMoney(p.price, currency, locale)}</span>
              )}
            </span>
          );
        },
      }),
      columnHelper.accessor('stock', {
        header: t('dash.stock'),
        cell: ({ getValue }) => (
          <span className={getValue() <= 5 ? 'text-sm font-medium text-amber-600 dark:text-amber-400' : 'text-sm'}>
            {fmtNumber(getValue(), locale)}
          </span>
        ),
      }),
      columnHelper.accessor('status', {
        header: t('common.status'),
        cell: ({ getValue }) => <Badge tone={getValue()}>{t(`status.${getValue()}`)}</Badge>,
      }),
      columnHelper.display({
        id: 'actions',
        header: () => <span className="sr-only">{t('common.actions')}</span>,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Link
              href={`${base}/${row.original.id}?store=${storeSlug}`}
              className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
              aria-label={t('common.edit')}
            >
              <Pencil className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setConfirm(row.original)}
              className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-danger/10 hover:text-danger"
              aria-label={t('common.delete')}
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ),
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, selected, selectedIds.length, locale, currency, storeSlug, t],
  );

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const runDelete = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await clientFetch(`/merchant/products/${confirm.id}`, { method: 'DELETE', storeId });
      setRows((prev) => prev.filter((p) => p.id !== confirm.id));
      toast(t('common.deleted'));
      router.refresh();
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const runBulk = async (action: 'delete' | 'active' | 'archived' | 'draft') => {
    setBusy(true);
    try {
      await clientFetch('/merchant/products/bulk', { method: 'POST', storeId, body: { action, ids: selectedIds } });
      toast(t('common.updated'));
      setSelected({});
      router.refresh();
      setBulkConfirm(false);
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setBusy(false);
    }
  };

  const runImport = async () => {
    if (!importText.trim()) return;
    setBusy(true);
    try {
      const result = await clientFetch<{ imported?: number; count?: number }>('/merchant/products/import', {
        method: 'POST',
        storeId,
        body: { csv: importText },
      });
      toast(t('dash.importDone', { count: result.imported ?? result.count ?? 0 }));
      setImportOpen(false);
      setImportText('');
      router.refresh();
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = async () => {
    try {
      const res = await fetch('/api/merchant/products/export.csv', { headers: { 'x-store-id': storeId } });
      if (!res.ok) throw new Error('export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'products.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t('dash.productsTitle')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('dash.productsSubtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
            <Upload className="size-3.5" /> {t('dash.importCsv')}
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="size-3.5" /> {t('dash.exportCsv')}
          </Button>
          <Link href={`${base}/new?store=${storeSlug}`}>
            <Button size="sm">
              <Plus className="size-3.5" /> {t('dash.addProduct')}
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ q: search, page: 1 });
          }}
          className="flex flex-1 gap-2 sm:max-w-sm"
        >
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('common.searchPlaceholder')} className="h-9" />
          <Button type="submit" variant="outline">
            {t('common.search')}
          </Button>
        </form>
        <Select value={query.status ?? ''} onChange={(e) => navigate({ status: e.target.value, page: 1 })} className="w-36">
          <option value="">{t('common.all')}</option>
          <option value="active">{t('status.active')}</option>
          <option value="draft">{t('status.draft')}</option>
          <option value="archived">{t('status.archived')}</option>
        </Select>
        <Select value={query.categoryId ?? ''} onChange={(e) => navigate({ categoryId: e.target.value, page: 1 })} className="w-40">
          <option value="">{t('common.all')}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {locale === 'ar' ? c.nameAr : c.nameEn}
            </option>
          ))}
        </Select>
        <Select value={query.sort ?? 'newest'} onChange={(e) => navigate({ sort: e.target.value, page: 1 })} className="w-40">
          <option value="newest">{t('common.newest')}</option>
          <option value="price_asc">{t('common.priceLow')}</option>
          <option value="price_desc">{t('common.priceHigh')}</option>
          <option value="name">A → Z</option>
          <option value="stock">{t('dash.stock')}</option>
        </Select>
      </div>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
          <span className="font-medium">{t('dash.bulkSelected', { count: selectedIds.length })}</span>
          <div className="ms-auto flex gap-2">
            <Button size="sm" variant="outline" onClick={() => runBulk('active')}>
              {t('dash.bulkActivate')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => runBulk('draft')}>
              {t('dash.bulkDraft')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => runBulk('archived')}>
              {t('dash.bulkArchive')}
            </Button>
            <Button size="sm" variant="danger" onClick={() => setBulkConfirm(true)}>
              {t('common.delete')}
            </Button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-start text-sm">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-border text-xs text-muted-foreground">
                {hg.headers.map((header) => (
                  <th key={header.id} className="px-3 py-2.5 text-start font-medium">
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
                  <td key={cell.id} className="px-3 py-2.5">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-14 text-center">
                  <p className="text-sm font-medium">{t('dash.noProducts')}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{t('dash.noProductsHint')}</p>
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

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={runDelete}
        loading={busy}
        title={t('dash.deleteProductConfirm')}
        confirmLabel={t('common.delete')}
      />
      <ConfirmDialog
        open={bulkConfirm}
        onClose={() => setBulkConfirm(false)}
        onConfirm={() => runBulk('delete')}
        loading={busy}
        title={t('dash.bulkDeleteConfirm')}
        confirmLabel={t('common.delete')}
      />

      <Modal open={importOpen} onClose={() => setImportOpen(false)} title={t('dash.importTitle')} wide>
        <p className="mb-3 text-xs text-muted-foreground">{t('dash.importHint')}</p>
        <label className="mb-3 flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-border px-4 py-3 text-sm hover:bg-secondary/40">
          <span>{importName || t('dash.importFile')}</span>
          <Upload className="size-4 text-muted-foreground" />
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setImportName(file.name);
              setImportText(await file.text());
            }}
          />
        </label>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setImportOpen(false)}>
            {t('common.cancel')}
          </Button>
          <Button loading={busy} onClick={runImport} disabled={!importText}>
            {t('dash.importRun')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
