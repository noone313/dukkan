'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge, Button, Input, Modal, Pagination, Select, useToast } from '@dukkan/ui';
import { Copy, MessageCircle, Search } from 'lucide-react';
import { clientFetch } from '@/lib/api-client';
import { copyText } from '@/lib/clipboard';
import { fmtDate, fmtMoney } from '@/lib/format';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import { orderTrackingUrl, resolveTemplates, whatsappAction } from '@/lib/whatsapp';
import type { OrderDetailData, OrderRow, PageMeta, Paged } from '@/lib/types';

type Locale = 'ar' | 'en';

const STATUSES = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export function OrdersClient({
  locale,
  storeId,
  storeSlug,
  storeName,
  initial,
  meta,
  query,
  initialTemplates,
}: {
  locale: Locale;
  storeId: string;
  storeSlug: string;
  storeName: string;
  initial: OrderRow[];
  meta: PageMeta;
  query: { q?: string; status?: string; page?: string };
  initialTemplates: OrderDetailData['whatsappTemplates'];
}) {
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [search, setSearch] = useState(query.q ?? '');
  const [waOpen, setWaOpen] = useState(false);
  const [pending, setPending] = useState<OrderRow[]>([]);
  const [waIndex, setWaIndex] = useState(0);
  const [waLoading, setWaLoading] = useState(false);
  const base = `/${locale}/dashboard/orders`;
  const templates = resolveTemplates(initialTemplates, locale);
  const current = pending[waIndex];
  const currentAction = current ? whatsappAction({ locale, storeSlug, order: current, templates }) : null;

  const openWhatsappBatch = async () => {
    setWaOpen(true);
    setWaLoading(true);
    setWaIndex(0);
    try {
      const data = await clientFetch<Paged<OrderRow>>('/merchant/orders?status=pending&limit=100', { storeId });
      setPending(data.items.filter((order) => order.phone?.trim()));
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
      setWaOpen(false);
    } finally {
      setWaLoading(false);
    }
  };

  const copyTracking = async (order: OrderRow) => {
    const url = orderTrackingUrl(locale, storeSlug, order);
    if (await copyText(url)) toast(t('dash.trackingLinkCopied'));
    else toast(t('common.error'), 'error');
  };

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

      <Button onClick={openWhatsappBatch}>
        <MessageCircle className="size-4" />
        {t('dash.sendAllPending')}
      </Button>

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
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`${base}/${o.id}?store=${storeSlug}`}>
                      <Button size="sm" variant="outline">
                        {t('dash.viewOrder')}
                      </Button>
                    </Link>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => copyTracking(o)}
                      aria-label={t('dash.copyTrackingLink')}
                      title={t('dash.copyTrackingLink')}
                    >
                      <Copy className="size-3.5" />
                    </Button>
                  </div>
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

      <Modal open={waOpen} onClose={() => setWaOpen(false)} title={t('dash.sendAllTitle')} wide>
        <div className="space-y-3">
          <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{t('dash.sendAllWarning')}</p>
          {waLoading ? (
            <p className="text-sm text-muted-foreground">{t('dash.sendAllLoading')}</p>
          ) : pending.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('dash.sendAllEmpty')}</p>
          ) : current && currentAction ? (
            <>
              <p className="text-xs text-muted-foreground">
                {t('dash.sendAllOf', { current: waIndex + 1, total: pending.length })} · {storeName}
              </p>
              <div role="tablist" aria-label={t('dash.sendAllTitle')} className="flex flex-wrap gap-1">
                {pending.map((order, index) => (
                  <button
                    key={order.id}
                    type="button"
                    role="tab"
                    aria-selected={index === waIndex}
                    onClick={() => setWaIndex(index)}
                    className={`rounded-md border px-2 py-1 text-xs ${
                      index === waIndex ? 'border-primary bg-primary/5 font-medium text-primary' : 'border-border'
                    }`}
                  >
                    #{order.number}
                  </button>
                ))}
              </div>
              <div role="tabpanel" className="rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">#{current.number}</p>
                  <p className="text-sm">{fmtMoney(current.total, current.currency, locale)}</p>
                </div>
                <p className="text-xs text-muted-foreground">{current.shippingName}</p>
                <p className="mt-2 whitespace-pre-wrap text-xs">{currentAction.message}</p>
              </div>
              <a
                href={currentAction.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
              >
                {t('dash.sendAllOpen')}
              </a>
              <div className="flex justify-end gap-2">
                {waIndex < pending.length - 1 ? (
                  <Button onClick={() => setWaIndex((index) => index + 1)}>{t('dash.sendAllNext')}</Button>
                ) : (
                  <Button onClick={() => setWaOpen(false)}>{t('dash.sendAllDone')}</Button>
                )}
              </div>
            </>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
