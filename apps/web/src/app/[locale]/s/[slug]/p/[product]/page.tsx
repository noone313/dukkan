import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { Locale } from '@dukkan/i18n';
import { ProductPageRenderer } from '@/components/store/product-page-renderer';
import { isLocale } from '@/lib/format';
import { findCategory, getStoreConfig } from '@/lib/storefront';
import { serverFetch } from '@/lib/api';
import type { ProductDetail, VariantRow } from '@/lib/types';

function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

interface Summary {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  price: string;
  salePrice: string | null;
  images: string[];
  stock: number;
}

interface ProductData {
  product: ProductDetail;
  variants: (VariantRow & { id: string })[];
  related: Summary[];
  categorySlug: string | null;
  currency: string;
}

async function load(locale: string, slug: string, productSlug: string) {
  if (!isLocale(locale)) return null;
  const config = await getStoreConfig(slug);
  if (!config) return null;
  const data = await serverFetch<ProductData>(
    `/storefront/${config.store.slug}/products/${encodeURIComponent(productSlug)}`,
  ).catch(() => null);
  return data ? { config, data } : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string; product: string }>;
}): Promise<Metadata> {
  const { locale, slug, product } = await params;
  const loaded = await load(locale, slug, product);
  if (!loaded) return {};
  const { config, data } = loaded;
  const name = locale === 'ar' ? data.product.nameAr : data.product.nameEn;
  const description =
    (locale === 'ar' ? data.product.descriptionAr : data.product.descriptionEn) ??
    (locale === 'ar' ? `تسوق ${name} من ${config.store.name}` : `Shop ${name} at ${config.store.name}`);
  return {
    title: name,
    description: description.slice(0, 160),
    openGraph: {
      title: name,
      description: description.slice(0, 160),
      images: data.product.images.slice(0, 1),
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string; product: string }>;
}) {
  const { locale, slug, product: productSlug } = await params;
  const loaded = await load(locale, slug, productSlug);
  if (!loaded) notFound();
  const { config, data } = loaded;
  const base = `/${locale}/s/${slug}`;
  const { product } = data;
  const name = locale === 'ar' ? product.nameAr : product.nameEn;
  const category = data.categorySlug ? findCategory(config.categories, data.categorySlug) : null;
  const price = Number(product.price);
  const sale = product.salePrice !== null ? Number(product.salePrice) : NaN;
  const effective = Number.isFinite(sale) && sale < price ? sale : price;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    image: product.images,
    description: locale === 'ar' ? product.descriptionAr : product.descriptionEn,
    sku: product.sku,
    offers: {
      '@type': 'Offer',
      price: effective,
      priceCurrency: data.currency,
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        // FIX(A11): escape markup characters so merchant text cannot close the script tag.
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <ProductPageRenderer
        themeId={config.store.theme}
        store={config.store}
        locale={locale as Locale}
        base={base}
        categories={config.categories}
        product={{
          id: product.id,
          slug: product.slug,
          nameAr: product.nameAr,
          nameEn: product.nameEn,
          descriptionAr: product.descriptionAr ?? null,
          descriptionEn: product.descriptionEn ?? null,
          sku: product.sku ?? null,
          price: product.price,
          salePrice: product.salePrice,
          images: product.images,
          stock: product.stock,
        }}
        variants={data.variants.map((v) => ({
          id: v.id,
          nameAr: v.nameAr,
          nameEn: v.nameEn,
          price: v.price === null ? null : String(v.price),
          stock: v.stock,
        }))}
        related={data.related}
        categoryName={category ? (locale === 'ar' ? category.nameAr : category.nameEn) : null}
        categorySlug={category?.slug ?? null}
      />
    </>
  );
}
