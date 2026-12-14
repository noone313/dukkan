import { notFound } from 'next/navigation';
import type { Locale } from '@dukkan/i18n';
import { CheckoutClient, type CheckoutVariant } from '@/components/store/checkout-client';
import { isLocale } from '@/lib/format';
import { getCustomer, getStoreConfig } from '@/lib/storefront';

const VARIANTS: Record<string, CheckoutVariant> = {
  gallery: 'single',
  market: 'stepper',
  journal: 'accordion',
};

export default async function CheckoutPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();
  const customer = await getCustomer(slug);

  return (
    <CheckoutClient
      slug={slug}
      base={`/${locale}/s/${slug}`}
      locale={locale as Locale}
      currency={config.store.currency}
      shippingMethods={config.shippingMethods}
      paymentMethods={config.paymentMethods}
      customer={customer ? { name: customer.name, email: customer.email, phone: customer.phone } : null}
      variant={VARIANTS[config.store.theme] ?? 'default'}
    />
  );
}
