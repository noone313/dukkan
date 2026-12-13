'use client';

import { getTheme } from '@dukkan/ui/themes';
import type {
  Locale,
  StoreCategoryNode,
  StoreProductDetail,
  StoreProductSummary,
  StoreVariant,
  StoreView,
} from '@dukkan/ui/themes';

interface Props {
  themeId: string;
  store: StoreView;
  locale: Locale;
  base: string;
  categories: StoreCategoryNode[];
  product: StoreProductDetail;
  variants: StoreVariant[];
  related: StoreProductSummary[];
  categoryName?: string | null;
  categorySlug?: string | null;
}

export function ProductPageRenderer(props: Props) {
  const theme = getTheme(props.themeId);
  return (
    <theme.ProductPage
      store={props.store}
      locale={props.locale}
      base={props.base}
      categories={props.categories}
      product={props.product}
      variants={props.variants}
      related={props.related}
      categoryName={props.categoryName}
      categorySlug={props.categorySlug}
    />
  );
}
