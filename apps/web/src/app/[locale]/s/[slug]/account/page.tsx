import { notFound, redirect } from 'next/navigation';
import type { Locale } from '@dukkan/i18n';
import { STOREFRONT_CUSTOMER_ACCOUNTS_ENABLED } from '@dukkan/shared';
import { AccountClient } from '@/components/store/account-client';
import { isLocale } from '@/lib/format';
import { getCustomer, getStoreConfig } from '@/lib/storefront';

export default async function AccountPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();
  const base = `/${locale}/s/${slug}`;
  // FIX(A12): customer accounts are hidden from the storefront UI; send old links to order tracking.
  if (!STOREFRONT_CUSTOMER_ACCOUNTS_ENABLED) redirect(`${base}/track`);
  const customer = await getCustomer(slug);

  return (
    <AccountClient
      slug={slug}
      base={base}
      locale={locale as Locale}
      customer={customer}
      storeName={config.store.name}
    />
  );
}
