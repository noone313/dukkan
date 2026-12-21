'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge, Button, ConfirmDialog, Modal, Textarea } from '@dukkan/ui';
import { clientFetch } from '@/lib/api-client';
import { errorMessage } from '@/lib/errors';
import { useI18n } from '@/components/i18n-provider';
import { fmtDate, fmtMoney, fmtNumber } from '@/lib/format';
import { downloadCodExport } from '@/lib/cod-export';
import type { CodSettlement, CodSettlementDetail, CodSettlementLine } from '@/lib/types';

type Locale = 'ar' | 'en';

const MATCH_STATUSES: CodSettlementLine['matchStatus'][] = [
  'matched',
  'amount_mismatch',
  'not_found',
  'duplicate',
  'already_settled',
];

function matchLabel(status: CodSettlementLine['matchStatus'], t: (key: string) => string): string {
  switch (status) {
    case 'matched':
      return t('dash.codSettlement.statuses.matched');
    case 'amount_mismatch':
      return t('dash.codSettlement.statuses.amountMismatch');
    case 'not_found':
      return t('dash.codSettlement.statuses.notFound');
    case 'duplicate':
      return t('dash.codSettlement.statuses.duplicate');
    case 'already_settled':
      return t('dash.codSettlement.statuses.alreadySettled');
  }
}

function matchTone(status: CodSettlementLine['matchStatus']): string {
  switch (status) {
    case 'matched':
      return 'paid';
    case 'amount_mismatch':
      return 'pending';
    default:
      return 'default';
  }
}

export function CodSettlementDetailClient({
  locale,
  storeId,
  storeSlug,
  canManage,
  initial,
}: {
  locale: Locale;
  storeId: string;
  storeSlug: string;
  canManage: boolean;
  initial: CodSettlementDetail;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [detail, setDetail] = useState(initial);
  const [deleteTarget, setDeleteTarget] = useState<CodSettlementDetail | null>(null);
  const [voidOpen, setVoidOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('');
  const [busy, setBusy] = useState<'delete' | 'void' | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [matchFilter, setMatchFilter] = useState<'all' | CodSettlementLine['matchStatus']>('all');

  const deleteDraft = async () => {
    if (!deleteTarget) return;
    setBusy('delete');
    setError('');
    try {
      await clientFetch(`/merchant/cod-settlements/${deleteTarget.settlement.id}`, {
        storeId,
        method: 'DELETE',
      });
      setDeleteTarget(null);
      setSuccess(t('dash.codSettlement.review.deleted'));
      router.push(`/${locale}/dashboard/cod-settlement?store=${storeSlug}`);
      router.refresh();
    } catch (err) {
      setError(errorMessage((err as Error).message, t));
    } finally {
      setBusy(null);
    }
  };

  const voidSettlement = async () => {
    if (!voidReason.trim()) {
      setError(t('dash.codSettlement.void.reasonRequired'));
      return;
    }
    setBusy('void');
    setError('');
    try {
      const result = await clientFetch<{ settlement: CodSettlement; ordersReturned: number }>(
        `/merchant/cod-settlements/${detail.settlement.id}/void`,
        { storeId, method: 'POST', body: { reason: voidReason.trim() } },
      );
      setDetail((current) => ({ ...current, settlement: result.settlement }));
      setVoidOpen(false);
      setVoidReason('');
      setSuccess(t('dash.codSettlement.void.success'));
      router.refresh();
    } catch (err) {
      setError(errorMessage((err as Error).message, t));
    } finally {
      setBusy(null);
    }
  };

  const filteredLines = detail.lines.filter(
    (line) => matchFilter === 'all' || line.matchStatus === matchFilter,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href={`/${locale}/dashboard/cod-settlement?store=${storeSlug}`}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            {t('dash.codSettlement.detail.back')}
          </Link>
          <h1 className="mt-2 text-xl font-semibold tracking-tight">
            {t('dash.codSettlement.detail.title')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{detail.settlement.courierName}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() =>
              void downloadCodExport(storeId, detail.settlement.id, `cod-settlement-${detail.settlement.id}.csv`).catch(
                () => setError(t('dash.codSettlement.review.exportError')),
              )
            }
          >
            {t('dash.codSettlement.detail.export')}
          </Button>
          {canManage && detail.settlement.status === 'draft' && (
            <Button
              variant="danger"
              onClick={() => setDeleteTarget(detail)}
              disabled={busy === 'delete'}
            >
              {t('dash.codSettlement.review.delete')}
            </Button>
          )}
          {canManage && detail.settlement.status === 'confirmed' && (
            <Button
              variant="danger"
              onClick={() => setVoidOpen(true)}
              disabled={busy === 'void'}
            >
              {t('dash.codSettlement.void.action')}
            </Button>
          )}
        </div>
      </div>

      {success && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          {success}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">{t('dash.codSettlement.list.status')}</p>
          <p className="mt-2">
            <Badge
              tone={
                detail.settlement.status === 'confirmed'
                  ? 'paid'
                  : detail.settlement.status === 'voided'
                    ? 'default'
                    : 'draft'
              }
            >
              {detail.settlement.status === 'confirmed'
                ? t('dash.codSettlement.list.confirmed')
                : detail.settlement.status === 'voided'
                  ? t('dash.codSettlement.list.voided')
                  : t('dash.codSettlement.list.draft')}
            </Badge>
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">{t('dash.codSettlement.review.rows')}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {fmtNumber(detail.settlement.totals.rowCount, locale)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">{t('dash.codSettlement.review.collected')}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {fmtMoney(detail.settlement.totals.collectedTotal, 'IQD', locale)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">{t('dash.codSettlement.review.expected')}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {fmtMoney(detail.settlement.totals.expectedTotal, 'IQD', locale)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card px-4 py-4 text-sm">
        <div className="grid gap-2 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">{t('dash.codSettlement.list.file')}</p>
            <p className="mt-1 break-all" dir="ltr">
              {detail.settlement.fileName}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{t('dash.codSettlement.list.created')}</p>
            <p className="mt-1">{fmtDate(detail.settlement.createdAt, locale)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{t('dash.codSettlement.list.confirmedAt')}</p>
            <p className="mt-1">
              {detail.settlement.confirmedAt ? fmtDate(detail.settlement.confirmedAt, locale) : '—'}
            </p>
          </div>
        </div>
        {detail.settlement.status === 'voided' && (
          <div className="mt-4 grid gap-2 border-t border-border pt-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">{t('dash.codSettlement.void.voidedAt')}</p>
              <p className="mt-1">
                {detail.settlement.voidedAt ? fmtDate(detail.settlement.voidedAt, locale, true) : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t('dash.codSettlement.void.voidedBy')}</p>
              <p className="mt-1" dir="ltr">
                {detail.settlement.voidedBy ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t('dash.codSettlement.void.reasonLabel')}</p>
              <p className="mt-1">{detail.settlement.voidReason ?? '—'}</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">{t('dash.codSettlement.review.filter')}:</span>
        {(['all', ...MATCH_STATUSES] as ('all' | CodSettlementLine['matchStatus'])[]).map((status) => {
          const lineCount =
            status === 'all'
              ? detail.lines.length
              : detail.lines.filter((line) => line.matchStatus === status).length;
          const active = matchFilter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setMatchFilter(status)}
              className={
                active
                  ? 'rounded-full border border-foreground bg-foreground px-3 py-1 text-xs font-medium text-background'
                  : 'rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition hover:text-foreground'
              }
            >
              {status === 'all' ? t('dash.codSettlement.review.all') : matchLabel(status, t)} ({lineCount})
            </button>
          );
        })}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50 text-start text-xs text-muted-foreground">
              <th className="px-3 py-2 font-medium">{t('common.page')}</th>
              <th className="px-3 py-2 font-medium">{t('dash.codSettlement.columns.reference')}</th>
              <th className="px-3 py-2 font-medium">{t('dash.codSettlement.review.collected')}</th>
              <th className="px-3 py-2 font-medium">{t('dash.codSettlement.review.expected')}</th>
              <th className="px-3 py-2 font-medium">{t('dash.codSettlement.review.difference')}</th>
              <th className="px-3 py-2 font-medium">{t('common.status')}</th>
              <th className="px-3 py-2 font-medium">{t('dash.codSettlement.review.note')}</th>
            </tr>
          </thead>
          <tbody>
            {filteredLines.map((line) => (
              <tr
                key={line.id ?? `${line.rowNumber}-${line.reference}`}
                className={
                  line.matchStatus === 'amount_mismatch'
                    ? 'border-b border-border bg-amber-50/60 dark:bg-amber-500/10 last:border-0'
                    : 'border-b border-border last:border-0'
                }
              >
                <td className="px-3 py-2 align-middle tabular-nums">{line.rowNumber}</td>
                <td className="px-3 py-2 align-middle">
                  <span className="block font-medium">{line.reference || '—'}</span>
                  <span className="text-xs text-muted-foreground">
                    {line.referenceType === 'order_number'
                      ? t('dash.codSettlement.columns.orderNumber')
                      : line.referenceType === 'tracking_code'
                        ? t('dash.codSettlement.columns.tracking')
                        : t('dash.codSettlement.columns.phone')}
                  </span>
                </td>
                <td className="px-3 py-2 align-middle tabular-nums">
                  {fmtMoney(String(line.collectedAmount), 'IQD', locale)}
                </td>
                <td className="px-3 py-2 align-middle tabular-nums">
                  {line.expectedAmount === null
                    ? '—'
                    : fmtMoney(String(line.expectedAmount), 'IQD', locale)}
                </td>
                <td
                  className={`px-3 py-2 align-middle tabular-nums ${
                    line.expectedAmount === null ||
                    Number(line.collectedAmount) === Number(line.expectedAmount)
                      ? 'text-muted-foreground'
                      : Number(line.collectedAmount) > Number(line.expectedAmount)
                        ? 'font-medium text-amber-700 dark:text-amber-300'
                        : 'font-medium text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {line.expectedAmount === null
                    ? '—'
                    : fmtMoney(Number(line.collectedAmount) - Number(line.expectedAmount), 'IQD', locale)}
                </td>
                <td className="px-3 py-2 align-middle">
                  <Badge tone={matchTone(line.matchStatus)}>{matchLabel(line.matchStatus, t)}</Badge>
                </td>
                <td className="px-3 py-2 align-middle text-xs text-muted-foreground">
                  {line.note ?? '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {detail.lines.length === 0 && (
          <p className="px-4 py-12 text-center text-sm text-muted-foreground">{t('dash.codSettlement.detail.noLines')}</p>
        )}
      </div>

      <Modal
        open={voidOpen}
        onClose={() => {
          setVoidOpen(false);
          setVoidReason('');
        }}
        title={t('dash.codSettlement.void.title')}
      >
        <p className="mb-4 text-sm text-muted-foreground">{t('dash.codSettlement.void.hint')}</p>
        <label className="mb-1 block text-xs font-medium">
          {t('dash.codSettlement.void.reason')}
        </label>
        <Textarea
          value={voidReason}
          onChange={(event) => setVoidReason(event.target.value)}
          placeholder={t('dash.codSettlement.void.reasonPlaceholder')}
          rows={3}
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setVoidOpen(false);
              setVoidReason('');
            }}
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant="danger"
            onClick={() => void voidSettlement()}
            loading={busy === 'void'}
            disabled={!voidReason.trim()}
          >
            {t('dash.codSettlement.void.confirm')}
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void deleteDraft()}
        loading={busy === 'delete'}
        title={t('dash.codSettlement.review.delete')}
        message={t('dash.codSettlement.review.deleteConfirm')}
        confirmLabel={t('dash.codSettlement.review.delete')}
      />
    </div>
  );
}