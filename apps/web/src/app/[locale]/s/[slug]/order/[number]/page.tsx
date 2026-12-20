import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Locale } from '@dukkan/i18n';
import { OrderLookup } from '@/components/store/order-lookup';
import { OrderStatusView, type OrderStatusData } from '@/components/store/order-status-view';
import { isLocale } from '@/lib/format';
import { getStoreConfig } from '@/lib/storefront';
import { serverFetch } from '@/lib/api';
import { createTranslator } from '@/lib/i18n';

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
      ? await serverFetch<OrderStatusData>(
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

  return (
    <OrderStatusView
      data={data}
      locale={locale as Locale}
      base={base}
      title={t('sf.orderPlaced')}
      intro={t('sf.orderPlacedBody', { name: data.order.shippingName, email: data.order.email })}
    />
  );
}