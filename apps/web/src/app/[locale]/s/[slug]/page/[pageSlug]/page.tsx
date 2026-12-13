import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/format';
import { getStoreConfig } from '@/lib/storefront';
import { serverFetch } from '@/lib/api';

interface PageData {
  page: { slug: string; titleAr: string; titleEn: string; bodyAr: string; bodyEn: string };
}

export default async function CmsPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string; pageSlug: string }>;
}) {
  const { locale, slug, pageSlug } = await params;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();

  const data = await serverFetch<PageData>(
    `/storefront/${config.store.slug}/pages/${encodeURIComponent(pageSlug)}`,
  ).catch(() => null);
  if (!data) notFound();

  const title = locale === 'ar' ? data.page.titleAr : data.page.titleEn;
  const body = locale === 'ar' ? data.page.bodyAr : data.page.bodyEn;

  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <div className="prose-store mt-6" dangerouslySetInnerHTML={{ __html: body }} />
    </article>
  );
}
