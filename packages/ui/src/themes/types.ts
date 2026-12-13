import type { CSSProperties, FC } from 'react';

export type Locale = 'ar' | 'en';

export interface StoreCategoryNode {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  imageUrl: string | null;
  children: StoreCategoryNode[];
}

export interface StoreProductSummary {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  price: string;
  salePrice: string | null;
  images: string[];
  stock: number;
}

export interface StoreView {
  id: string;
  slug: string;
  name: string;
  currency: string;
  logoUrl: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  announcementAr: string | null;
  announcementEn: string | null;
  heroTitleAr: string | null;
  heroTitleEn: string | null;
  heroSubtitleAr: string | null;
  heroSubtitleEn: string | null;
  heroImageUrl: string | null;
  sectionsOrder: string[];
}

export interface StorePageRef {
  slug: string;
  title: string;
}

export interface ThemeTokens {
  bg: string;
  fg: string;
  muted: string;
  card: string;
  border: string;
  primary: string;
  primaryFg: string;
  accent: string;
  radius: string;
}

export interface ThemeBaseProps {
  store: StoreView;
  locale: Locale;
  base: string;
  categories: StoreCategoryNode[];
}

export interface ThemeHeaderProps extends ThemeBaseProps {}

export interface ThemeProductCardProps extends ThemeBaseProps {
  product: StoreProductSummary;
}

export interface ThemeGridSectionProps extends ThemeBaseProps {
  products: StoreProductSummary[];
  title: string;
  subtitle?: string;
  viewAllHref?: string;
}

export interface ThemeFooterProps extends ThemeBaseProps {
  pages: StorePageRef[];
}

export interface AnnouncementProps {
  store: StoreView;
  locale: Locale;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  tokens: ThemeTokens;
  Header: FC<ThemeHeaderProps>;
  Hero: FC<ThemeBaseProps>;
  CategoryStrip: FC<ThemeBaseProps>;
  ProductCard: FC<ThemeProductCardProps>;
  ProductGridSection: FC<ThemeGridSectionProps>;
  Footer: FC<ThemeFooterProps>;
  AnnouncementBar: FC<AnnouncementProps>;
}

export type ThemeStyle = CSSProperties & Record<`--st-${string}`, string>;
