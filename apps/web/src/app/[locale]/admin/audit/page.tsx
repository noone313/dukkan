import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button } from '@dukkan/ui';
import type { Locale } from '@dukkan/i18n';
import { serverFetch } from '@/lib/api';
import { requireAdmin } from '@/lib/dash';
import { fmtDate, isLocale } from '@/lib/format';
import { createTranslator } from '@/lib/i18n';
import type { Paged } from '@/lib/types';

interface AuditRow {
  id: string;
  storeId: string | null;
  actorEmail: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

export default async function AdminAuditPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const t = createTranslator(locale as Locale);
  const base = `/${locale}/admin/audit`;

  const data = await serverFetch<Paged<AuditRow>>(`/admin/audit${sp.page ? `?page=${sp.page}` : ''}`);
  const pageHref = (page: number) => (page > 1 ? `${base}?page=${page}` : base);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('admin.auditTitle')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('admin.auditSubtitle')}</p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-2.5 text-start font-medium">{t('admin.action')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('admin.entity')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('admin.actor')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('common.date')}</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((row) => (
              <tr key={row.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3">
                  <p className="font-mono text-xs">{row.action}</p>
                  {row.meta && Object.keys(row.meta).length > 0 ? (
                    <p className="mt-0.5 max-w-md truncate text-[11px] text-muted-foreground" dir="ltr">
                      {JSON.stringify(row.meta)}
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-xs">
                  {row.entity}
                  {row.entityId ? (
                    <span className="text-muted-foreground" dir="ltr">
                      {' '}
                      · {row.entityId.slice(0, 8)}
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground" dir="ltr">
                  {row.actorEmail ?? '—'}
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{fmtDate(row.createdAt, locale as Locale, true)}</td>
              </tr>
            ))}
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-12 text-center text-sm text-muted-foreground">
                  {t('admin.noAudit')}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {data.meta.totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {t('common.page')} {data.meta.page} {t('common.of')} {data.meta.totalPages}
          </span>
          <div className="flex gap-2">
            {data.meta.hasPrev ? (
              <Link href={pageHref(data.meta.page - 1)}>
                <Button variant="outline" size="sm">
                  {t('common.prev')}
                </Button>
              </Link>
            ) : (
              <Button variant="outline" size="sm" disabled>
                {t('common.prev')}
              </Button>
            )}
            {data.meta.hasNext ? (
              <Link href={pageHref(data.meta.page + 1)}>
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
