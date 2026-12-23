import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Store } from 'lucide-react';
import type { Locale } from '@dukkan/i18n';
import { isLocale } from '@/lib/format';
import { FONT_VAR, getStoreConfig } from '@/lib/storefront';
import { createTranslator } from '@/lib/i18n';
import { storeCanonical } from '@/lib/urls';
import { StoreChrome } from '@/components/store/store-chrome';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const config = await getStoreConfig(slug);
  if (!config) return { title: locale === 'ar' ? 'متجر غير متاح' : 'Store unavailable' };
  const description =
    (locale === 'ar' ? config.store.heroSubtitleAr : config.store.heroSubtitleEn) ??
    (locale === 'ar' ? `تسوق من ${config.store.name}` : `Shop at ${config.store.name}`);
  return {
    title: { default: config.store.name, template: `%s · ${config.store.name}` },
    description,
    alternates: { canonical: await storeCanonical(locale, slug) },
    openGraph: { title: config.store.name, description, images: config.store.logoUrl ? [config.store.logoUrl] : [] },
  };
}

export default async function StoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  const t = createTranslator(locale as Locale);

  if (!config) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 px-4">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-slate-200 text-slate-500">
            <Store className="size-7" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900">{t('errors.storeUnavailable')}</h1>
          <p className="mt-2 text-sm text-slate-500">{t('errors.storeUnavailableBody')}</p>
        </div>
      </div>
    );
  }

  const store = config.store;
  const arVar = FONT_VAR[store.fontAr] ?? FONT_VAR.cairo!;
  const enVar = FONT_VAR[store.fontEn] ?? FONT_VAR.inter!;
  const base = `/${locale}/s/${slug}`;
  const pages = config.pages.map((p) => ({ slug: p.slug, title: locale === 'ar' ? p.titleAr : p.titleEn }));

  return (
    <StoreChrome
      store={store}
      locale={locale}
      base={base}
      categories={config.categories}
      pages={pages}
      primaryColor={store.primaryColor}
      accentColor={store.accentColor}
      radiusStyle={store.radiusStyle}
      motionLevel={store.motionLevel}
      fonts={{ ar: arVar, en: enVar }}
      textOverrides={config.textOverrides}
    >
      {children}
    </StoreChrome>
  );
}
