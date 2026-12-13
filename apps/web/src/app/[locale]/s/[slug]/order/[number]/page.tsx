import { notFound } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import type { Locale } from '@dukkan/i18n';
import { OrderLookup } from '@/components/store/order-lookup';
import { fmtDate, fmtMoney, isLocale } from '@/lib/format';
import { getStoreConfig } from '@/lib/storefront';
import { serverFetch } from '@/lib/api';
import { createTranslator } from '@/lib/i18n';

interface OrderData {
  order: {
    number: number;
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
  items: { id: string; nameAr: string; nameEn: string; sku: string; unitPrice: string; qty: number; total: string }[];
  events: { id: string; type: string; message: string; actor: string; createdAt: string }[];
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

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string; number: string }>;
  searchParams: Promise<{ email?: string }>;
}) {
  const { locale, slug, number } = await params;
  const { email } = await searchParams;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();
  const t = createTranslator(locale as Locale);
  const base = `/${locale}/s/${slug}`;
  const orderNumber = parseInt(number, 10);

  const data =
    orderNumber > 0 && email
      ? await serverFetch<OrderData>(
          `/storefront/${slug}/orders/lookup?number=${orderNumber}&email=${encodeURIComponent(email)}`,
        ).catch(() => null)
      : null;

  if (!data) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
        <h1 className="text-xl font-semibold">{t('sf.orderNotFound')}</h1>
        <p className="mt-1 mb-6 text-sm" style={{ color: 'var(--st-muted)' }}>
          {t('sf.lookupHint')}
        </p>
        <OrderLookup base={base} locale={locale as Locale} initialNumber={number} />
        <Link href={base} className="mt-6 text-sm underline underline-offset-4" style={{ color: 'var(--st-primary)' }}>
          {t('sf.backToHome')}
        </Link>
      </div>
    );
  }

  const { order, items, events } = data;
  const currency = data.currency ?? config.store.currency;
  const l = (ar: string, en: string) => (locale === 'ar' ? ar : en);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="size-6" />
        </div>
        <h1 className="text-xl font-semibold">{t('sf.orderPlaced')}</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--st-muted)' }}>
          {t('sf.orderPlacedBody', { name: order.shippingName, email: order.email })}
        </p>
      </div>

      <div
        className="rounded-[var(--st-radius)] border p-5"
        style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--st-border)' }}>
          <div>
            <p className="text-xs" style={{ color: 'var(--st-muted)' }}>
              {t('sf.orderNumber')}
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
              {fmtDate(order.createdAt, locale as Locale, true)}
            </p>
          </div>
        </div>

        <ul className="space-y-3 py-4">
          {items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
              <div>
                <p className="font-medium">{l(item.nameAr, item.nameEn)}</p>
                <p className="text-xs" style={{ color: 'var(--st-muted)' }}>
                  {l('الكمية', 'Qty')}: {item.qty}
                  {item.sku ? ` · ${item.sku}` : ''}
                </p>
              </div>
              <span>{fmtMoney(item.total, currency, locale as Locale)}</span>
            </li>
          ))}
        </ul>

        <dl className="space-y-1.5 border-t pt-4 text-sm" style={{ borderColor: 'var(--st-border)' }}>
          <div className="flex justify-between">
            <dt style={{ color: 'var(--st-muted)' }}>{t('common.subtotal')}</dt>
            <dd>{fmtMoney(order.subtotal, currency, locale as Locale)}</dd>
          </div>
          {Number(order.discount) > 0 ? (
            <div className="flex justify-between" style={{ color: 'var(--st-primary)' }}>
              <dt>
                {t('common.discount')}
                {order.couponCode ? ` (${order.couponCode})` : ''}
              </dt>
              <dd>-{fmtMoney(order.discount, currency, locale as Locale)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt style={{ color: 'var(--st-muted)' }}>{t('common.shipping')}</dt>
            <dd>{fmtMoney(order.shippingFee, currency, locale as Locale)}</dd>
          </div>
          <div className="flex justify-between border-t pt-2 text-base font-semibold" style={{ borderColor: 'var(--st-border)' }}>
            <dt>{t('common.total')}</dt>
            <dd>{fmtMoney(order.total, currency, locale as Locale)}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div
          className="rounded-[var(--st-radius)] border p-4 text-sm"
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        >
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--st-muted)' }}>
            {l('عنوان التوصيل', 'Shipping address')}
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
            {t('sf.paymentMethod')}
          </h2>
          <p className="font-medium">
            {order.paymentMethod === 'card' ? t('sf.card') : t('sf.cod')}
          </p>
          <p style={{ color: 'var(--st-muted)' }}>{t(`status.${order.paymentStatus}`)}</p>
        </div>
      </div>

      {events.length > 0 ? (
        <div
          className="mt-4 rounded-[var(--st-radius)] border p-4"
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        >
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--st-muted)' }}>
            {t('sf.orderDetails')}
          </h2>
          <ol className="space-y-3">
            {events.map((event) => (
              <li key={event.id} className="flex gap-3 text-sm">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full" style={{ backgroundColor: 'var(--st-primary)' }} />
                <div>
                  <p>{event.message}</p>
                  <p className="text-xs" style={{ color: 'var(--st-muted)' }}>
                    {fmtDate(event.createdAt, locale as Locale, true)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      <p className="mt-4 text-center text-xs" style={{ color: 'var(--st-muted)' }}>
        {t('sf.orderStatusNote')}
      </p>
      <div className="mt-4 text-center">
        <Link href={base} className="text-sm underline underline-offset-4" style={{ color: 'var(--st-primary)' }}>
          {t('sf.backToHome')}
        </Link>
      </div>
    </div>
  );
}
