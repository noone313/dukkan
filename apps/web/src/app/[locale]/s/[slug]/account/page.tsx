import { notFound } from 'next/navigation';
import type { Locale } from '@dukkan/i18n';
import { AccountClient } from '@/components/store/account-client';
import { isLocale } from '@/lib/format';
import { getCustomer, getStoreConfig } from '@/lib/storefront';

export default async function AccountPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();
  const customer = await getCustomer(slug);

  return (
    <AccountClient
      slug={slug}
      base={`/${locale}/s/${slug}`}
      locale={locale as Locale}
      customer={customer}
      storeName={config.store.name}
    />
  );
}
