import { notFound } from 'next/navigation';
import type { Locale } from '@dukkan/i18n';
import { CartClient } from '@/components/store/cart-client';
import { isLocale } from '@/lib/format';
import { getStoreConfig } from '@/lib/storefront';

export default async function CartPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();

  return (
    <CartClient
      slug={slug}
      base={`/${locale}/s/${slug}`}
      locale={locale as Locale}
      currency={config.store.currency}
    />
  );
}
