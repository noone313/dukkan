import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Locale } from '@dukkan/i18n';
import { ProductGallery } from '@/components/store/product-gallery';
import { ProductPurchase } from '@/components/store/product-purchase';
import { ProductCardGrid } from '@/components/store/theme-blocks';
import { fmtMoney, isLocale } from '@/lib/format';
import { findCategory, getStoreConfig } from '@/lib/storefront';
import { serverFetch } from '@/lib/api';
import type { ProductDetail, VariantRow } from '@/lib/types';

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

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string; product: string }>;
}) {
  const { locale, slug, product: productSlug } = await params;
  if (!isLocale(locale)) notFound();
  const config = await getStoreConfig(slug);
  if (!config) notFound();

  const data = await serverFetch<ProductData>(
    `/storefront/${config.store.slug}/products/${encodeURIComponent(productSlug)}`,
  ).catch(() => null);
  if (!data) notFound();

  const { product, variants, related } = data;
  const base = `/${locale}/s/${slug}`;
  const l = <T extends string>(ar: T, en: T): T => (locale === 'ar' ? ar : en);

  const name = l(product.nameAr, product.nameEn);
  const description = l(product.descriptionAr ?? '', product.descriptionEn ?? '');
  const category = data.categorySlug ? findCategory(config.categories, data.categorySlug) : null;

  const priceNum = Number(product.price);
  const saleNum = product.salePrice !== null ? Number(product.salePrice) : NaN;
  const onSale = Number.isFinite(saleNum) && saleNum < priceNum;
  const effective = onSale ? saleNum : priceNum;

  const props = { store: config.store, locale: locale as Locale, base, categories: config.categories };
  const inStock = product.stock > 0;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    image: product.images,
    description: description || undefined,
    sku: product.sku,
    offers: {
      '@type': 'Offer',
      price: effective,
      priceCurrency: data.currency,
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs" style={{ color: 'var(--st-muted)' }}>
        <Link href={base} className="hover:underline">
          {l('الرئيسية', 'Home')}
        </Link>
        <span>/</span>
        {category ? (
          <>
            <Link href={`${base}/c/${category.slug}`} className="hover:underline">
              {l(category.nameAr, category.nameEn)}
            </Link>
            <span>/</span>
          </>
        ) : null}
        <span style={{ color: 'var(--st-fg)' }}>{name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        <ProductGallery images={product.images} alt={name} />

        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
            {product.sku ? (
              <p className="mt-1 text-xs" dir="ltr" style={{ color: 'var(--st-muted)' }}>
                SKU: {product.sku}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-2xl font-semibold" style={{ color: 'var(--st-primary)' }}>
              {fmtMoney(effective, data.currency, locale as Locale)}
            </span>
            {onSale ? (
              <>
                <span className="text-sm line-through" style={{ color: 'var(--st-muted)' }}>
                  {fmtMoney(priceNum, data.currency, locale as Locale)}
                </span>
                <span
                  className="rounded-md px-2 py-0.5 text-xs font-medium"
                  style={{ backgroundColor: 'var(--st-accent)', color: '#fff' }}
                >
                  {l('تخفيض', 'Sale')} -{Math.round(((priceNum - saleNum) / priceNum) * 100)}%
                </span>
              </>
            ) : null}
          </div>

          <p className="text-sm">
            {inStock ? (
              <span className="inline-flex items-center gap-1.5" style={{ color: '#15803d' }}>
                <span className="size-2 rounded-full bg-green-600" />
                {l('متوفر في المخزون', 'In stock')}
                {product.stock <= 5 ? ` · ${l(`${product.stock} متبقي`, `${product.stock} left`)}` : ''}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-red-600">
                <span className="size-2 rounded-full bg-red-600" />
                {l('غير متوفر', 'Out of stock')}
              </span>
            )}
          </p>

          <ProductPurchase
            slug={slug}
            base={base}
            locale={locale as Locale}
            currency={data.currency}
            productId={product.id}
            price={product.price}
            salePrice={product.salePrice}
            stock={product.stock}
            variants={variants.map((v) => ({ id: v.id, nameAr: v.nameAr, nameEn: v.nameEn, price: v.price, stock: v.stock }))}
          />

          {description ? (
            <div className="border-t pt-5" style={{ borderColor: 'var(--st-border)' }}>
              <h2 className="mb-2 text-sm font-semibold">{l('الوصف', 'Description')}</h2>
              <p className="whitespace-pre-line text-sm leading-7" style={{ color: 'var(--st-muted)' }}>
                {description}
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-14">
          <h2 className="mb-4 text-lg font-semibold">{l('قد يعجبك أيضاً', 'You may also like')}</h2>
          <ProductCardGrid
            {...props}
            themeId={config.store.theme}
            products={related}
            className="grid grid-cols-2 gap-4 md:grid-cols-4"
          />
        </section>
      ) : null}
    </div>
  );
}
