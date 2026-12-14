import { notFound } from 'next/navigation';
import type { Locale } from '@dukkan/i18n';
import { CartClient } from '@/components/store/cart-client';
import { CartGallery } from '@/components/store/cart-gallery';
import { CartJournal } from '@/components/store/cart-journal';
import { CartMarket } from '@/components/store/cart-market';
import { isLocale } from '@/lib/format';
import { getStoreConfig } from '@/lib/storefront';

export default async function CartPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();

  const props = {
    slug,
    base: `/${locale}/s/${slug}`,
    locale: locale as Locale,
    currency: config.store.currency,
  };

  switch (config.store.theme) {
    case 'gallery':
      return <CartGallery {...props} />;
    case 'market':
      return <CartMarket {...props} />;
    case 'journal':
      return <CartJournal {...props} />;
    default:
      return <CartClient {...props} />;
  }
}
