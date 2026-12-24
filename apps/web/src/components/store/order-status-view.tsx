import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import type { Locale } from '@dukkan/i18n';
import { createStorefrontTranslator, createTranslator } from '@/lib/i18n';
import { fmtDate, fmtMoney } from '@/lib/format';

export interface OrderStatusItem {
  id: string;
  nameAr: string;
  nameEn: string;
  sku: string;
  unitPrice: string;
  qty: number;
  total: string;
}

export interface OrderStatusEvent {
  id: string;
  type: string;
  message: string;
  actor: string;
  createdAt: string;
}

export interface OrderStatusShipment {
  id: string;
  carrier: string;
  trackingNumber: string;
  status: string;
  createdAt: string;
}

export interface OrderStatusData {
  order: {
    id: string;
    number: number;
    trackingCode: string;
    email: string;
    phone: string;
    shippingName: string;
    address: { city: string; street: string; notes?: string };
    status: string;
    paymentMethod: string;
    paymentStatus: string;
    subtotal: string;
    discount: string;
    shippingFee: string;
    total: string;
    currency: string;
    couponCode: string | null;
    notes: string | null;
    createdAt: string;
  };
  items: OrderStatusItem[];
  events: OrderStatusEvent[];
  shipments?: OrderStatusShipment[];
  currency: string;
}

const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  paid: 'bg-emerald-100 text-emerald-800',
  processing: 'bg-sky-100 text-sky-800',
  shipped: 'bg-indigo-100 text-indigo-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-700',
  refunded: 'bg-slate-200 text-slate-700',
};

export function OrderStatusView({
  data,
  locale,
  base,
  title,
  intro,
  showTracking = false,
}: {
  data: OrderStatusData;
  locale: Locale;
  base: string;
  title: string;
  intro?: string;
  showTracking?: boolean;
}) {
  const { order, items, events, shipments = [] } = data;
  const currency = data.currency ?? order.currency;
  const t = createTranslator(locale);
  const st = createStorefrontTranslator(locale);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="size-6" />
        </div>
        <h1 className="text-xl font-semibold">{title}</h1>
        {intro ? <p className="mt-1 text-sm" style={{ color: 'var(--st-muted)' }}>{intro}</p> : null}
      </div>

      <div
        className="rounded-[var(--st-radius)] border p-5"
        style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--st-border)' }}>
          <div>
            <p className="text-xs" style={{ color: 'var(--st-muted)' }}>
              {st('storefront.checkout.orderNumber')}
            </p>
            <p className="font-mono text-lg font-semibold" dir="ltr">
              #{order.number}
            </p>
          </div>
          <div className="text-end">
            <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[order.status] ?? 'bg-slate-100 text-slate-700'}`}>
              {t(`status.${order.status}`)}
            </span>
            <p className="mt-1 text-xs" style={{ color: 'var(--st-muted)' }}>
              {fmtDate(order.createdAt, locale, true)}
            </p>
          </div>
        </div>

        {showTracking ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b py-4" style={{ borderColor: 'var(--st-border)' }}>
            <div>
              <p className="text-xs" style={{ color: 'var(--st-muted)' }}>
                {st('storefront.tracking.trackingCode')}
              </p>
              <p className="font-mono text-sm font-semibold" dir="ltr">
                {order.trackingCode}
              </p>
            </div>
            {shipments.length > 0 ? (
              <div className="text-end">
                <p className="text-xs" style={{ color: 'var(--st-muted)' }}>
                  {st('storefront.tracking.carrier')}
                </p>
                <p className="text-sm font-medium" dir="ltr">
                  {shipments[0]!.carrier}
                </p>
                <p className="text-xs" style={{ color: 'var(--st-muted)' }} dir="ltr">
                  {shipments[0]!.trackingNumber || '—'}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        <ul className="space-y-3 py-4">
          {items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
              <div>
                <p className="font-medium">{locale === 'ar' ? item.nameAr : item.nameEn}</p>
                <p className="text-xs" style={{ color: 'var(--st-muted)' }}>
                  {st('storefront.cart.qty')}: {item.qty}
                  {item.sku ? ` · ${item.sku}` : ''}
                </p>
              </div>
              <span>{fmtMoney(item.total, currency, locale)}</span>
            </li>
          ))}
        </ul>

        <dl className="space-y-1.5 border-t pt-4 text-sm" style={{ borderColor: 'var(--st-border)' }}>
          <div className="flex justify-between">
            <dt style={{ color: 'var(--st-muted)' }}>{st('storefront.cart.subtotal')}</dt>
            <dd>{fmtMoney(order.subtotal, currency, locale)}</dd>
          </div>
          {Number(order.discount) > 0 ? (
            <div className="flex justify-between" style={{ color: 'var(--st-primary)' }}>
              <dt>
                {st('storefront.tracking.discount')}
                {order.couponCode ? ` (${order.couponCode})` : ''}
              </dt>
              <dd>-{fmtMoney(order.discount, currency, locale)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt style={{ color: 'var(--st-muted)' }}>{st('storefront.checkout.shippingLabel')}</dt>
            <dd>{fmtMoney(order.shippingFee, currency, locale)}</dd>
          </div>
          <div className="flex justify-between border-t pt-2 text-base font-semibold" style={{ borderColor: 'var(--st-border)' }}>
            <dt>{st('storefront.tracking.total')}</dt>
            <dd>{fmtMoney(order.total, currency, locale)}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div
          className="rounded-[var(--st-radius)] border p-4 text-sm"
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        >
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--st-muted)' }}>
            {st('storefront.checkout.addressTitle')}
          </h2>
          <p className="font-medium">{order.shippingName}</p>
          <p style={{ color: 'var(--st-muted)' }}>{order.address.street}</p>
          <p style={{ color: 'var(--st-muted)' }}>{order.address.city}</p>
          <p className="mt-1" dir="ltr" style={{ color: 'var(--st-muted)' }}>
            {order.phone}
          </p>
          {order.address.notes ? (
            <p className="mt-2 text-xs" style={{ color: 'var(--st-muted)' }}>
              {order.address.notes}
            </p>
          ) : null}
        </div>

        <div
          className="rounded-[var(--st-radius)] border p-4 text-sm"
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        >
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--st-muted)' }}>
            {st('storefront.cart.paymentMethod')}
          </h2>
          <p className="font-medium">{order.paymentMethod === 'card' ? t('sf.card') : t('sf.cod')}</p>
          <p style={{ color: 'var(--st-muted)' }}>{t(`status.${order.paymentStatus}`)}</p>
        </div>
      </div>

      {shipments.length > 0 ? (
        <div
          className="mt-4 rounded-[var(--st-radius)] border p-4"
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        >
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--st-muted)' }}>
            {st('storefront.checkout.shippingLabel')}
          </h2>
          <div className="space-y-3">
            {shipments.map((shipment) => (
              <div key={shipment.id} className="flex flex-wrap items-start justify-between gap-2 text-sm">
                <div>
                  <p className="font-medium">{shipment.carrier}</p>
                  <p className="text-xs" style={{ color: 'var(--st-muted)' }} dir="ltr">
                    {shipment.trackingNumber || '—'}
                  </p>
                </div>
                <div className="text-end">
                  <p className="text-xs" style={{ color: 'var(--st-muted)' }}>
                    {st('storefront.tracking.status')}: {shipment.status}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--st-muted)' }}>
                    {fmtDate(shipment.createdAt, locale, true)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {events.length > 0 ? (
        <div
          className="mt-4 rounded-[var(--st-radius)] border p-4"
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        >
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--st-muted)' }}>
            {st('storefront.checkout.orderDetails')}
          </h2>
          <ol className="space-y-3">
            {events.map((event) => (
              <li key={event.id} className="flex gap-3 text-sm">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full" style={{ backgroundColor: 'var(--st-primary)' }} />
                <div>
                  <p>{event.message}</p>
                  <p className="text-xs" style={{ color: 'var(--st-muted)' }}>
                    {fmtDate(event.createdAt, locale, true)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      <p className="mt-4 text-center text-xs" style={{ color: 'var(--st-muted)' }}>
        {st('storefront.tracking.autoUpdate')}
      </p>
      <div className="mt-4 text-center">
        <Link href={base} className="text-sm underline underline-offset-4" style={{ color: 'var(--st-primary)' }}>
          {st('storefront.tracking.backToStore')}
        </Link>
      </div>
    </div>
  );
}