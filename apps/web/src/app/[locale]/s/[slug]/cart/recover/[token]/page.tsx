import { notFound } from 'next/navigation';
import type { Locale } from '@dukkan/i18n';
import { isLocale } from '@/lib/format';
import { getStoreConfig } from '@/lib/storefront';
import { RecoveryClient } from '@/components/store/recovery-client';

export default async function RecoverCartPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string; token: string }>;
}) {
  const { locale, slug, token } = await params;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();

  return (
    <RecoveryClient
      locale={locale as Locale}
      slug={slug}
      token={token}
      storeUrl={`/${locale}/s/${slug}`}
    />
  );
}