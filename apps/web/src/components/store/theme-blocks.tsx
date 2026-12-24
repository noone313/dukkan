'use client';

import { getTheme } from '@dukkan/ui/themes';
import { useTheme } from '@dukkan/ui/themes';
import type {
  ListingMeta,
  Locale,
  StoreCategoryNode,
  StorePageRef,
  StoreProductSummary,
  StoreView,
} from '@dukkan/ui/themes';

interface ThemeContext {
  themeId: string;
  store: StoreView & { theme?: string | null };
  locale: Locale;
  base: string;
  categories: StoreCategoryNode[];
}

export function ProductCardGrid({ themeId, store, locale, base, categories, products, className }: ThemeContext & {
  products: StoreProductSummary[];
  className?: string;
}) {
  const theme = getTheme(themeId);
  return (
    <div className={className}>
      {products.map((product) => (
        <theme.ProductCard key={product.id} store={store} locale={locale} base={base} categories={categories} product={product} />
      ))}
    </div>
  );
}

export function StoreHome({
  themeId,
  store,
  locale,
  base,
  categories,
  sections,
  featured,
  latest,
  pages,
  viewAllHref,
}: ThemeContext & {
  sections: string[];
  featured: StoreProductSummary[];
  latest: StoreProductSummary[];
  pages: StorePageRef[];
  viewAllHref: string;
}) {
  const theme = getTheme(themeId);
  const { t: st } = useTheme();
  if (theme.Home) {
    return (
      <theme.Home
        store={store}
        locale={locale}
        base={base}
        categories={categories}
        sections={sections}
        featured={featured}
        latest={latest}
        pages={pages}
        viewAllHref={viewAllHref}
      />
    );
  }
  const props = { store, locale, base, categories };
  return (
    <div className="pb-16">
      {sections.map((key) => {
        if (key === 'hero') return <theme.Hero key="hero" {...props} />;
        if (key === 'categories') {
          return categories.length > 0 ? <theme.CategoryStrip key="categories" {...props} /> : null;
        }
        if (key === 'featured' || key === 'newArrivals') {
          const products = key === 'featured' ? featured : latest;
          if (products.length === 0) return null;
          return (
            <theme.ProductGridSection
              key={key}
              {...props}
              products={products}
              title={key === 'featured'
                ? st('storefront.home.featured')
                : st('storefront.home.newArrivals')}
              viewAllHref={viewAllHref}
            />
          );
        }
        return null;
      })}
    </div>
  );
}

export function ListingSwitch({
  themeId,
  store,
  locale,
  base,
  categories,
  products,
  meta,
  facets,
  path,
  query,
  title,
  subtitle,
  children,
}: ThemeContext & {
  products: StoreProductSummary[];
  meta: ListingMeta & { limit?: number };
  facets?: { categoryId: string | null; count: number }[];
  path: string;
  query: { q?: string; sort?: string; category?: string };
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const theme = getTheme(themeId);
  if (theme.Listing) {
    return (
      <theme.Listing
        store={store}
        locale={locale}
        base={base}
        categories={categories}
        products={products}
        meta={meta as ListingMeta}
        facets={facets}
        path={path}
        query={query}
        title={title}
        subtitle={subtitle}
      />
    );
  }
  return <>{children}</>;
}
