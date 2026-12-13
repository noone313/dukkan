'use client';

import { getTheme } from '@dukkan/ui/themes';
import type {
  Locale,
  StoreCategoryNode,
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

interface HomeSection {
  key: string;
  products?: StoreProductSummary[];
  title?: string;
}

export function StoreHomeSections({
  themeId,
  store,
  locale,
  base,
  categories,
  sections,
  viewAllHref,
}: ThemeContext & {
  sections: HomeSection[];
  viewAllHref: string;
}) {
  const theme = getTheme(themeId);
  const props = { store, locale, base, categories };
  return (
    <div className="pb-16">
      {sections.map((section) => {
        switch (section.key) {
          case 'hero':
            return <theme.Hero key="hero" {...props} />;
          case 'categories':
            return categories.length > 0 ? <theme.CategoryStrip key="categories" {...props} /> : null;
          case 'featured':
          case 'newArrivals':
            return section.products && section.products.length > 0 ? (
              <theme.ProductGridSection
                key={section.key}
                {...props}
                products={section.products}
                title={section.title ?? ''}
                viewAllHref={viewAllHref}
              />
            ) : null;
          default:
            return null;
        }
      })}
    </div>
  );
}
