'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Modal, useToast } from '@dukkan/ui';
import { ArrowLeft, Download, Package, Truck } from 'lucide-react';
import { clientFetch } from '@/lib/api-client';
import { fmtDate, fmtMoney } from '@/lib/format';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import type { OrderDetailData } from '@/lib/types';

type Locale = 'ar' | 'en';

export function OrderDetailClient({
  locale,
  storeId,
  storeSlug,
  initial,
}: {
  locale: Locale;
  storeId: string;
  storeSlug: string;
  initial: OrderDetailData;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const { toast } = useToast();
  const [data, setData] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [shipOpen, setShipOpen] = useState(false);
  const [carrier, setCarrier] = useState('');
  const [tracking, setTracking] = useState('');

  const { order } = data;

  const advance = async (status: string) => {
    setBusy(true);
    try {
      const next = await clientFetch<OrderDetailData>(`/merchant/orders/${order.id}/status`, {
        method: 'PATCH',
        storeId,
        body: { status },
      });
      setData(next);
      toast(t('dash.statusUpdated'));
      router.refresh();
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setBusy(false);
    }
  };

  const saveShipment = async () => {
    if (!carrier.trim()) return;
    setBusy(true);
    try {
      await clientFetch(`/merchant/orders/${order.id}/shipment`, {
        method: 'POST',
        storeId,
        body: { carrier: carrier.trim(), trackingNumber: tracking.trim() || undefined },
      });
      const next = await clientFetch<OrderDetailData>(`/merchant/orders/${order.id}`, { storeId });
      setData(next);
      toast(t('dash.shipmentSaved'));
      setShipOpen(false);
      setCarrier('');
      setTracking('');
      router.refresh();
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setBusy(false);
    }
  };

  const downloadInvoice = async () => {
    try {
      const res = await fetch(`/api/merchant/orders/${order.id}/invoice`, { headers: { 'x-store-id': storeId } });
      if (!res.ok) throw new Error('INVOICE_FAILED');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${order.number}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={`/${locale}/dashboard/orders?store=${storeSlug}`}
            className="mb-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            {t('dash.ordersTitle')}
          </Link>
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            {t('dash.order')} #{order.number}
            <Badge tone={order.status}>{t(`status.${order.status}`)}</Badge>
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">{fmtDate(order.createdAt, locale, true)}</p>
        </div>
        <Button variant="outline" onClick={downloadInvoice}>
          <Download className="size-4" /> {t('dash.invoice')}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5">
        <span className="text-xs font-medium text-muted-foreground">{t('dash.advanceStatus')}:</span>
        {data.nextStatuses.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
        {data.nextStatuses.map((s) => (
          <Button key={s} size="sm" variant={s === 'cancelled' || s === 'refunded' ? 'outline' : 'primary'} disabled={busy} onClick={() => advance(s)}>
            {t(`status.${s}`)}
          </Button>
        ))}
        <Button size="sm" variant="outline" className="ms-auto" onClick={() => setShipOpen(true)}>
          <Truck className="size-3.5" /> {t('dash.addShipment')}
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="size-4" /> {t('dash.items')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 border-b border-border/60 pb-2 last:border-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{locale === 'ar' ? item.nameAr : item.nameEn}</p>
                  <p className="text-xs text-muted-foreground" dir="ltr">
                    {item.sku || '—'} × {item.qty}
                  </p>
                </div>
                <div className="text-end text-sm">
                  <p>{fmtMoney(item.total, order.currency, locale)}</p>
                  <p className="text-xs text-muted-foreground">{fmtMoney(item.unitPrice, order.currency, locale)}</p>
                </div>
              </div>
            ))}

            <div className="ms-auto max-w-xs space-y-1 pt-2 text-sm">
              <Row label={t('common.subtotal')} value={fmtMoney(order.subtotal, order.currency, locale)} />
              {Number(order.discount) > 0 && (
                <Row
                  label={`${t('common.discount')}${order.couponCode ? ` (${order.couponCode})` : ''}`}
                  value={`-${fmtMoney(order.discount, order.currency, locale)}`}
                />
              )}
              <Row label={t('common.shipping')} value={fmtMoney(order.shippingFee, order.currency, locale)} />
              <div className="flex justify-between border-t border-border pt-1 font-semibold">
                <span>{t('common.total')}</span>
                <span>{fmtMoney(order.total, order.currency, locale)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{t('dash.customer')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="font-medium">{order.shippingName}</p>
              <p className="text-muted-foreground" dir="ltr">
                {order.email}
              </p>
              {order.phone && (
                <p className="text-muted-foreground" dir="ltr">
                  {order.phone}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dash.shippingAddress')}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              <p>{order.address.city}</p>
              <p className="text-muted-foreground">{order.address.street}</p>
              {order.address.notes && <p className="mt-1 text-xs text-muted-foreground">{order.address.notes}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dash.paymentInfo')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <Row label={t('dash.paymentMethod')} value={order.paymentMethod === 'card' ? t('sf.card') : t('sf.cod')} />
              <Row
                label={t('dash.paymentStatus')}
                value={<Badge tone={order.paymentStatus === 'paid' ? 'paid' : order.paymentStatus === 'pending' ? 'pending' : 'refunded'}>{order.paymentStatus}</Badge>}
              />
              {data.payments.map((p) => (
                <p key={p.id} className="pt-1 text-xs text-muted-foreground" dir="ltr">
                  {p.provider} · {p.status} · {p.reference || '—'}
                </p>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dash.orderTimeline')}</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-2">
                {data.events.map((ev) => (
                  <li key={ev.id} className="flex gap-2 text-xs">
                    <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
                    <div>
                      <p className="font-medium">{ev.message || ev.type}</p>
                      <p className="text-muted-foreground">
                        {fmtDate(ev.createdAt, locale, true)} · {ev.actor}
                      </p>
                    </div>
                  </li>
                ))}
                {data.events.length === 0 && <li className="text-xs text-muted-foreground">—</li>}
              </ol>
            </CardContent>
          </Card>

          {data.shipments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>{t('dash.addShipment')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {data.shipments.map((s) => (
                  <div key={s.id} className="text-xs">
                    <p className="font-medium">{s.carrier}</p>
                    <p className="text-muted-foreground" dir="ltr">
                      {s.trackingNumber || '—'}
                    </p>
                    <p className="text-muted-foreground">{fmtDate(s.createdAt, locale, true)}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Modal open={shipOpen} onClose={() => setShipOpen(false)} title={t('dash.addShipment')}>
        <div className="space-y-4">
          <Field label={t('dash.carrier')}>
            <Input value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="Aramex…" />
          </Field>
          <Field label={t('dash.trackingNumber')}>
            <Input dir="ltr" value={tracking} onChange={(e) => setTracking(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShipOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button loading={busy} onClick={saveShipment} disabled={!carrier.trim()}>
              {t('common.save')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}
