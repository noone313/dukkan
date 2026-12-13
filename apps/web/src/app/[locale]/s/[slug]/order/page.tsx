import { notFound } from 'next/navigation';
import type { Locale } from '@dukkan/i18n';
import { OrderLookup } from '@/components/store/order-lookup';
import { isLocale } from '@/lib/format';
import { getStoreConfig } from '@/lib/storefront';
import { createTranslator } from '@/lib/i18n';

export default async function OrderLookupPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();
  const t = createTranslator(locale as Locale);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <h1 className="text-xl font-semibold">{t('sf.lookupTitle')}</h1>
      <p className="mt-1 mb-6 text-sm" style={{ color: 'var(--st-muted)' }}>
        {t('sf.lookupHint')}
      </p>
      <OrderLookup base={`/${locale}/s/${slug}`} locale={locale as Locale} />
    </div>
  );
}
