'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Badge, Button, ConfirmDialog, Field, Input, Select } from '@dukkan/ui';
import { clientFetch } from '@/lib/api-client';
import { errorMessage } from '@/lib/errors';
import { useI18n } from '@/components/i18n-provider';
import { fmtDate, fmtMoney, fmtNumber } from '@/lib/format';
import { downloadCodExport } from '@/lib/cod-export';
import type {
  CodDraft,
  CodPreview,
  CodSettlement,
  CodSettlementLine,
  CodSettlementSummary,
} from '@/lib/types';

type Locale = 'ar' | 'en';
type Step = 'upload' | 'columns' | 'review';
type Busy = 'preview' | 'draft' | 'confirm' | 'delete' | null;

interface Mapping {
  orderNumberColumn: string;
  trackingCodeColumn: string;
  phoneColumn: string;
  amountColumn: string;
  deliveryFeeColumn: string;
  statusColumn: string;
}

const EMPTY_MAPPING: Mapping = {
  orderNumberColumn: '',
  trackingCodeColumn: '',
  phoneColumn: '',
  amountColumn: '',
  deliveryFeeColumn: '',
  statusColumn: '',
};

const MAPPING_KEYS = Object.keys(EMPTY_MAPPING) as (keyof Mapping)[];

const MATCH_STATUSES: CodSettlementLine['matchStatus'][] = [
  'matched',
  'amount_mismatch',
  'not_found',
  'duplicate',
  'already_settled',
];

function mappingStorageKey(storeId: string, courier: string): string {
  return `dukkan:cod-mapping:${storeId}:${courier.trim().toLowerCase()}`;
}

function readSavedMapping(storeId: string, courier: string, columns: string[]): Mapping | null {
  if (!courier.trim() || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(mappingStorageKey(storeId, courier));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Mapping>;
    const available = new Set(columns);
    const next: Mapping = { ...EMPTY_MAPPING };
    for (const key of MAPPING_KEYS) {
      const value = parsed[key];
      if (value && available.has(value)) next[key] = value;
    }
    return next;
  } catch {
    return null;
  }
}

function saveMapping(storeId: string, courier: string, mapping: Mapping): void {
  if (!courier.trim() || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(mappingStorageKey(storeId, courier), JSON.stringify(mapping));
  } catch {
    // Storage can be unavailable (private mode); remembering the mapping is only a convenience.
  }
}

function findColumn(columns: string[], patterns: RegExp[]): string {
  return (
    columns.find((column) => {
      const value = column.toLowerCase();
      return patterns.some((pattern) => pattern.test(value));
    }) ?? ''
  );
}

function heuristicMapping(columns: string[]): Mapping {
  return {
    orderNumberColumn: findColumn(columns, [/order/i, /ord_?no/i, /^no$/i]),
    trackingCodeColumn: findColumn(columns, [/track/i, /shipment/i, /way[_-]?bill/i, /courier[_-]?code/i]),
    phoneColumn: findColumn(columns, [/phone/i, /mobile/i, /^tel$/i, /ht$/i]),
    amountColumn:
      findColumn(columns, [/amount/i, /collected/i, /total/i, /price/i, /sum/i]) ||
      columns.find((column) => !/order|track|phone|delivery|status/i.test(column.toLowerCase())) ||
      '',
    deliveryFeeColumn: findColumn(columns, [/delivery/i, /shipping[_-]?fee/i, /fee/i]),
    statusColumn: findColumn(columns, [/status/i, /courier/i, /state/i]),
  };
}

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

function referenceLabel(type: CodSettlementLine['referenceType'], t: (key: string) => string): string {
  switch (type) {
    case 'order_number':
      return t('dash.codSettlement.columns.orderNumber');
    case 'tracking_code':
      return t('dash.codSettlement.columns.tracking');
    case 'phone':
      return t('dash.codSettlement.columns.phone');
  }
}

export function CodSettlementClient({
  locale,
  storeId,
  storeSlug,
  canManage,
  initialSummary,
  initialSettlements,
}: {
  locale: Locale;
  storeId: string;
  storeSlug: string;
  canManage: boolean;
  initialSummary: CodSettlementSummary;
  initialSettlements: CodSettlement[];
}) {
const { t } = useI18n();

  const [summary, setSummary] = useState(initialSummary);
  const [settlements, setSettlements] = useState(initialSettlements);
  const [step, setStep] = useState<Step>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [courierName, setCourierName] = useState('');
  const [preview, setPreview] = useState<CodPreview | null>(null);
  const [mapping, setMapping] = useState<Mapping>(EMPTY_MAPPING);
  const [draft, setDraft] = useState<CodDraft | null>(null);
  const [includeMismatches, setIncludeMismatches] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CodSettlement | null>(null);
  const [matchFilter, setMatchFilter] = useState<'all' | CodSettlementLine['matchStatus']>('all');

  const refresh = useCallback(async () => {
    const [nextSummary, nextList] = await Promise.all([
      clientFetch<CodSettlementSummary>('/merchant/cod-settlements/summary', { storeId }),
      clientFetch<{ items: CodSettlement[] }>('/merchant/cod-settlements', { storeId }),
    ]);
    setSummary(nextSummary);
    setSettlements(nextList.items);
  }, [storeId]);

  const updateMapping = (key: keyof Mapping, value: string) => {
    setMapping((current) => ({ ...current, [key]: value }));
  };

  const runPreview = async () => {
    if (!file) {
      setError(t('dash.codSettlement.upload.noFile'));
      return;
    }
    setBusy('preview');
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      const result = await clientFetch<CodPreview>('/merchant/cod-settlements/preview', {
        storeId,
        method: 'POST',
        formData: form,
      });
      setPreview(result);
      setMapping(readSavedMapping(storeId, courierName, result.columns) ?? heuristicMapping(result.columns));
      setStep('columns');
    } catch (err) {
      setError(errorMessage((err as Error).message, t));
    } finally {
      setBusy(null);
    }
  };

  const createDraft = async () => {
    if (!file || !preview) return;
    setBusy('draft');
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('courierName', courierName.trim());
      for (const [key, value] of Object.entries(mapping)) {
        if (value) form.append(key, value);
      }
      const result = await clientFetch<CodDraft>('/merchant/cod-settlements', {
        storeId,
        method: 'POST',
        formData: form,
      });
      saveMapping(storeId, courierName, mapping);
      setDraft(result);
      setMatchFilter('all');
      setIncludeMismatches(false);
      setSuccess('');
      setStep('review');
      await refresh();
    } catch (err) {
      setError(errorMessage((err as Error).message, t));
    } finally {
      setBusy(null);
    }
  };

  const confirmDraft = async () => {
    if (!draft || draft.settlement.status !== 'draft') return;
    setBusy('confirm');
    setError('');
    try {
      const result = await clientFetch<{
        settlement: CodSettlement;
        lines: CodSettlementLine[];
        confirmed: { matched: number; amountMismatch: number; orderCount: number };
      }>(`/merchant/cod-settlements/${draft.settlement.id}/confirm`, {
        storeId,
        method: 'POST',
        body: { includeMismatches },
      });
      setDraft({
        settlement: result.settlement,
        lines: result.lines,
        totals: result.settlement.totals,
      });
      setSuccess(t('dash.codSettlement.review.confirmSuccess'));
      setIncludeMismatches(false);
      await refresh();
    } catch (err) {
      setError(errorMessage((err as Error).message, t));
    } finally {
      setBusy(null);
    }
  };

  const deleteDraft = async () => {
    if (!deleteTarget) return;
    setBusy('delete');
    setError('');
    try {
      const isCurrentDraft = deleteTarget.id === draft?.settlement.id;
      await clientFetch(`/merchant/cod-settlements/${deleteTarget.id}`, { storeId, method: 'DELETE' });
      setDeleteTarget(null);
      if (isCurrentDraft) {
        setDraft(null);
        setMatchFilter('all');
        setStep('upload');
        setPreview(null);
        setFile(null);
        setCourierName('');
        setMapping(EMPTY_MAPPING);
      }
      setSuccess(t('dash.codSettlement.review.deleted'));
      await refresh();
    } catch (err) {
      setError(errorMessage((err as Error).message, t));
    } finally {
      setBusy(null);
    }
  };

  const reset = () => {
    setDraft(null);
    setPreview(null);
    setFile(null);
    setCourierName('');
    setMapping(EMPTY_MAPPING);
    setMatchFilter('all');
    setIncludeMismatches(false);
    setError('');
    setSuccess('');
    setStep('upload');
  };

  const mismatchCount = draft?.lines.filter((line) => line.matchStatus === 'amount_mismatch').length ?? 0;
  const filteredLines =
    draft?.lines.filter((line) => matchFilter === 'all' || line.matchStatus === matchFilter) ?? [];
  const settleable =
    draft?.lines.some(
      (line) => line.matchStatus === 'matched' || (includeMismatches && line.matchStatus === 'amount_mismatch'),
    ) ?? false;
  const canCreateDraft =
    Boolean(file && preview && courierName.trim() && mapping.amountColumn &&
      (mapping.orderNumberColumn || mapping.trackingCodeColumn || mapping.phoneColumn));

  const detailHref = (id: string) => `/${locale}/dashboard/cod-settlement/${id}?store=${storeSlug}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('dash.codSettlement.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('dash.codSettlement.subtitle')}</p>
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

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">{t('dash.codSettlement.summary.deliveredCod')}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{fmtNumber(summary.deliveredCodCount, locale)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">{t('dash.codSettlement.summary.unsettledCod')}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{fmtNumber(summary.unsettledCodCount, locale)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">{t('dash.codSettlement.summary.unsettledTotal')}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {fmtMoney(summary.unsettledCodTotal, 'IQD', locale)}
          </p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t('dash.codSettlement.summary.hint')}</p>

      <section className="rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4">
          <div>
            <h2 className="text-base font-semibold">
              {step === 'upload'
                ? t('dash.codSettlement.upload.title')
                : step === 'columns'
                  ? t('dash.codSettlement.columns.title')
                  : t('dash.codSettlement.review.title')}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {step === 'upload'
                ? t('dash.codSettlement.upload.hint')
                : step === 'columns'
                  ? t('dash.codSettlement.columns.hint')
                  : t('dash.codSettlement.review.subtitle')}
            </p>
          </div>
          {step !== 'upload' && (
            <Button variant="ghost" size="sm" onClick={reset}>
              {t('dash.codSettlement.review.back')}
            </Button>
          )}
        </div>

        <div className="p-4">
          {step === 'upload' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_220px]">
                <div>
                  <Field label={t('dash.codSettlement.upload.file')}>
                    <input
                      type="file"
                      accept=".csv,.xlsx"
                      onChange={(event) => {
                        const next = event.target.files?.[0] ?? null;
                        setFile(next);
                        setPreview(null);
                        setDraft(null);
                        setError('');
                        setSuccess('');
                      }}
                      className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground"
                    />
                  </Field>
                  {file && (
                    <p className="mt-1 text-xs text-muted-foreground" dir="ltr">
                      {file.name} · {fmtNumber(Math.round(file.size / 1024), locale)} KB
                    </p>
                  )}
                </div>
                <Field label={t('dash.codSettlement.upload.courier')}>
                  <Input
                    value={courierName}
                    onChange={(event) => setCourierName(event.target.value)}
                    placeholder={t('dash.codSettlement.upload.courierPlaceholder')}
                  />
                </Field>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void runPreview()} loading={busy === 'preview'} disabled={!file}>
                  {t('dash.codSettlement.upload.preview')}
                </Button>
              </div>
            </div>
          )}

          {step === 'columns' && preview && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Field label={t('dash.codSettlement.columns.orderNumber')}>
                  <Select value={mapping.orderNumberColumn} onChange={(event) => updateMapping('orderNumberColumn', event.target.value)}>
                    <option value="">{t('dash.codSettlement.columns.none')}</option>
                    {preview.columns.map((column) => (
                      <option key={column} value={column}>
                        {column}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t('dash.codSettlement.columns.tracking')}>
                  <Select value={mapping.trackingCodeColumn} onChange={(event) => updateMapping('trackingCodeColumn', event.target.value)}>
                    <option value="">{t('dash.codSettlement.columns.none')}</option>
                    {preview.columns.map((column) => (
                      <option key={column} value={column}>
                        {column}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t('dash.codSettlement.columns.phone')}>
                  <Select value={mapping.phoneColumn} onChange={(event) => updateMapping('phoneColumn', event.target.value)}>
                    <option value="">{t('dash.codSettlement.columns.none')}</option>
                    {preview.columns.map((column) => (
                      <option key={column} value={column}>
                        {column}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t('dash.codSettlement.columns.amount')}>
                  <Select value={mapping.amountColumn} onChange={(event) => updateMapping('amountColumn', event.target.value)}>
                    <option value="">{t('dash.codSettlement.columns.none')}</option>
                    {preview.columns.map((column) => (
                      <option key={column} value={column}>
                        {column}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t('dash.codSettlement.columns.deliveryFee')}>
                  <Select value={mapping.deliveryFeeColumn} onChange={(event) => updateMapping('deliveryFeeColumn', event.target.value)}>
                    <option value="">{t('dash.codSettlement.columns.none')}</option>
                    {preview.columns.map((column) => (
                      <option key={column} value={column}>
                        {column}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t('dash.codSettlement.columns.status')}>
                  <Select value={mapping.statusColumn} onChange={(event) => updateMapping('statusColumn', event.target.value)}>
                    <option value="">{t('dash.codSettlement.columns.none')}</option>
                    {preview.columns.map((column) => (
                      <option key={column} value={column}>
                        {column}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border bg-secondary/50 text-start text-muted-foreground">
                      {preview.columns.map((column) => (
                        <th key={column} className="px-3 py-2 font-medium">
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.slice(0, 5).map((row, index) => (
                      <tr key={index} className="border-b border-border last:border-0">
                        {preview.columns.map((column, columnIndex) => (
                          <td key={column} className="px-3 py-2 align-middle">
                            {row[columnIndex] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={() => void createDraft()} loading={busy === 'draft'} disabled={!canCreateDraft}>
                  {t('dash.codSettlement.columns.create')}
                </Button>
                {!canCreateDraft && (
                  <span className="text-xs text-muted-foreground">{t('dash.codSettlement.columns.incomplete')}</span>
                )}
              </div>
            </div>
          )}

          {step === 'review' && draft && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-56">
                  <p className="text-sm font-medium">{draft.settlement.courierName}</p>
                  <p className="text-xs text-muted-foreground" dir="ltr">
                    {draft.settlement.fileName} · {fmtNumber(draft.totals.rowCount, locale)}
                  </p>
                </div>
                <Badge
                  tone={
                    draft.settlement.status === 'confirmed'
                      ? 'paid'
                      : draft.settlement.status === 'voided'
                        ? 'default'
                        : 'draft'
                  }
                >
                  {draft.settlement.status === 'confirmed'
                    ? t('dash.codSettlement.list.confirmed')
                    : draft.settlement.status === 'voided'
                      ? t('dash.codSettlement.list.voided')
                      : t('dash.codSettlement.list.draft')}
                </Badge>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-border px-3 py-2">
                  <p className="text-xs text-muted-foreground">{t('dash.codSettlement.review.matched')}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{fmtNumber(draft.totals.matched, locale)}</p>
                </div>
                <div className="rounded-lg border border-border px-3 py-2">
                  <p className="text-xs text-muted-foreground">{t('dash.codSettlement.review.amountMismatch')}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{fmtNumber(draft.totals.amountMismatch, locale)}</p>
                </div>
                <div className="rounded-lg border border-border px-3 py-2">
                  <p className="text-xs text-muted-foreground">{t('dash.codSettlement.review.notFound')}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{fmtNumber(draft.totals.notFound, locale)}</p>
                </div>
                <div className="rounded-lg border border-border px-3 py-2">
                  <p className="text-xs text-muted-foreground">{t('dash.codSettlement.review.duplicate')}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{fmtNumber(draft.totals.duplicate, locale)}</p>
                </div>
                <div className="rounded-lg border border-border px-3 py-2">
                  <p className="text-xs text-muted-foreground">{t('dash.codSettlement.review.alreadySettled')}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {fmtNumber(draft.totals.alreadySettled, locale)}
                  </p>
                </div>
                <div className="rounded-lg border border-border px-3 py-2">
                  <p className="text-xs text-muted-foreground">{t('dash.codSettlement.review.collected')}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {fmtMoney(draft.totals.collectedTotal, 'IQD', locale)}
                  </p>
                </div>
                <div className="rounded-lg border border-border px-3 py-2">
                  <p className="text-xs text-muted-foreground">{t('dash.codSettlement.review.expected')}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {fmtMoney(draft.totals.expectedTotal, 'IQD', locale)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">{t('dash.codSettlement.review.filter')}:</span>
                {(['all', ...MATCH_STATUSES] as ('all' | CodSettlementLine['matchStatus'])[]).map((status) => {
                  const lineCount =
                    status === 'all'
                      ? draft.lines.length
                      : draft.lines.filter((line) => line.matchStatus === status).length;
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

              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-sm">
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
                            ? 'border-b border-border bg-amber-50/60 dark:bg-amber-500/10'
                            : 'border-b border-border last:border-0'
                        }
                      >
                        <td className="px-3 py-2 align-middle tabular-nums">{line.rowNumber}</td>
                        <td className="px-3 py-2 align-middle">
                          <span className="block font-medium">{line.reference || '—'}</span>
                          <span className="text-xs text-muted-foreground">
                            {referenceLabel(line.referenceType, t)}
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
              </div>

              {draft.settlement.status !== 'draft' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    onClick={() => void downloadCodExport(storeId, draft.settlement.id, `cod-settlement-${draft.settlement.id}.csv`).catch(() => {
                      setError(t('dash.codSettlement.review.exportError'));
                    })}
                  >
                    {t('dash.codSettlement.review.export')}
                  </Button>
                  <Link href={detailHref(draft.settlement.id)}>
                    <Button variant="outline">{t('dash.codSettlement.review.viewDetail')}</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {mismatchCount > 0 && (
                    <label className="flex items-start gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={includeMismatches}
                        onChange={(event) => setIncludeMismatches(event.target.checked)}
                        className="mt-1"
                      />
                      <span>{t('dash.codSettlement.review.includeMismatches')}</span>
                    </label>
                  )}
                  {mismatchCount > 0 && !includeMismatches && (
                    <p className="text-sm text-amber-700 dark:text-amber-300">
                      {t('dash.codSettlement.review.mismatchWarning')}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">{t('dash.codSettlement.review.settledHint')}</p>
                  {canManage ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={() => void confirmDraft()}
                        loading={busy === 'confirm'}
                        disabled={!settleable}
                      >
                        {t('dash.codSettlement.review.confirm')}
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => setDeleteTarget(draft.settlement)}
                        disabled={busy === 'delete'}
                      >
                        {t('dash.codSettlement.review.delete')}
                      </Button>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">{t('dash.codSettlement.ownerOnly')}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void deleteDraft()}
        loading={busy === 'delete'}
        title={t('dash.codSettlement.review.delete')}
        message={t('dash.codSettlement.review.deleteConfirm')}
        confirmLabel={t('dash.codSettlement.review.delete')}
      />

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold">{t('dash.codSettlement.list.title')}</h2>
          <span className="text-xs text-muted-foreground">
            {t('dash.codSettlement.list.count', { count: settlements.length })}
          </span>
        </div>
        {settlements.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-6 py-14 text-center">
            <p className="text-sm font-medium">{t('dash.codSettlement.list.empty')}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t('dash.codSettlement.list.emptyHint')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/50 text-start text-xs text-muted-foreground">
                  <th className="px-3 py-2 font-medium">{t('dash.codSettlement.list.courier')}</th>
                  <th className="px-3 py-2 font-medium">{t('dash.codSettlement.list.file')}</th>
                  <th className="px-3 py-2 font-medium">{t('dash.codSettlement.list.status')}</th>
                  <th className="px-3 py-2 font-medium">{t('dash.codSettlement.list.rows')}</th>
                  <th className="px-3 py-2 font-medium">{t('dash.codSettlement.list.collected')}</th>
                  <th className="px-3 py-2 font-medium">{t('dash.codSettlement.list.expected')}</th>
                  <th className="px-3 py-2 font-medium">{t('dash.codSettlement.list.created')}</th>
                  <th className="px-3 py-2 font-medium">{t('dash.codSettlement.list.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {settlements.map((settlement) => (
                  <tr key={settlement.id} className="border-b border-border last:border-0">
                    <td className="px-3 py-3 align-middle">{settlement.courierName}</td>
                    <td className="px-3 py-3 align-middle">
                      <span className="block max-w-56 truncate text-xs" dir="ltr">
                        {settlement.fileName}
                      </span>
                    </td>
                    <td className="px-3 py-3 align-middle">
                      <Badge
                        tone={
                          settlement.status === 'confirmed'
                            ? 'paid'
                            : settlement.status === 'voided'
                              ? 'default'
                              : 'draft'
                        }
                      >
                        {settlement.status === 'confirmed'
                          ? t('dash.codSettlement.list.confirmed')
                          : settlement.status === 'voided'
                            ? t('dash.codSettlement.list.voided')
                            : t('dash.codSettlement.list.draft')}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 align-middle tabular-nums">{fmtNumber(settlement.totals.rowCount, locale)}</td>
                    <td className="px-3 py-3 align-middle tabular-nums">
                      {fmtMoney(settlement.totals.collectedTotal, 'IQD', locale)}
                    </td>
                    <td className="px-3 py-3 align-middle tabular-nums">
                      {fmtMoney(settlement.totals.expectedTotal, 'IQD', locale)}
                    </td>
                    <td className="px-3 py-3 align-middle text-xs text-muted-foreground">
                      {fmtDate(settlement.createdAt, locale)}
                    </td>
                    <td className="px-3 py-3 align-middle">
                      <div className="flex items-center gap-1">
                        <Link href={detailHref(settlement.id)}>
                          <Button variant="ghost" size="sm">
                            {t('dash.codSettlement.list.view')}
                          </Button>
                        </Link>
                        {canManage && settlement.status === 'draft' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(settlement)}
                            disabled={busy === 'delete'}
                          >
                            {t('dash.codSettlement.list.delete')}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}