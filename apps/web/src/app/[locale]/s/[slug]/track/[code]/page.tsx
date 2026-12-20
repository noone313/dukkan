import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Locale } from '@dukkan/i18n';
import { OrderStatusView, type OrderStatusData } from '@/components/store/order-status-view';
import { isLocale } from '@/lib/format';
import { serverFetch } from '@/lib/api';
import { createTranslator } from '@/lib/i18n';

export default async function TrackPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string; code: string }>;
}) {
  const { locale, slug, code } = await params;
  if (!isLocale(locale)) notFound();
  const t = createTranslator(locale as Locale);
  const base = `/${locale}/s/${slug}`;

  const data = await serverFetch<OrderStatusData>(
    `/storefront/${slug}/orders/track/${encodeURIComponent(code)}`,
  ).catch(() => null);

  if (!data) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
        <h1 className="text-xl font-semibold">{t('sf.trackNotFound')}</h1>
        <p className="mt-1 mb-6 text-sm" style={{ color: 'var(--st-muted)' }}>
          {t('sf.trackNotFoundHint')}
        </p>
        <Link href={base} className="text-sm underline underline-offset-4" style={{ color: 'var(--st-primary)' }}>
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
      title={t('sf.trackTitle')}
      intro={t('sf.trackIntro')}
      showTracking
    />
  );
}