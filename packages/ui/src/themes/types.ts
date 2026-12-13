import type { CSSProperties, FC } from 'react';

export type Locale = 'ar' | 'en';
export type MotionLevel = 'full' | 'reduced' | 'off';
export type RadiusStyle = 'sharp' | 'soft' | 'round';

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
  sku?: string | null;
}

export interface StoreVariant {
  id: string;
  nameAr: string;
  nameEn: string;
  price: string | null;
  stock: number;
}

export interface StoreProductDetail extends StoreProductSummary {
  descriptionAr: string | null;
  descriptionEn: string | null;
  sku: string | null;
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
  hiddenSections?: string[];
  theme: string;
  primaryColor: string;
  accentColor?: string | null;
  radiusStyle?: RadiusStyle;
  motionLevel?: MotionLevel;
  fontAr?: string;
  fontEn?: string;
}

export interface StorePageRef {
  slug: string;
  title: string;
}

export interface ThemeTokens {
  bg: string;
  card: string;
  fg: string;
  muted: string;
  border: string;
  primary: string;
  primaryFg: string;
  accent: string;
  accentFg: string;
  radius: string;
  shadow: string;
  /** Extra theme-only surfaces (e.g. a tinted band). */
  band?: string;
}

export interface ThemePalette {
  primary: string[];
  accent: string[];
}

export interface ThemeFonts {
  displayAr: string;
  displayEn: string;
  /** Body fonts merchants may pick from for this theme. */
  ar: string[];
  en: string[];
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
  /** Some themes alternate card sizes — pass the index. */
  variant?: 'default' | 'feature';
}

export interface ThemeFooterProps extends ThemeBaseProps {
  pages: StorePageRef[];
}

export interface AnnouncementProps {
  store: StoreView;
  locale: Locale;
}

export interface ThemeProductPageProps extends ThemeBaseProps {
  product: StoreProductDetail;
  variants: StoreVariant[];
  related: StoreProductSummary[];
  categoryName?: string | null;
  categorySlug?: string | null;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  tagline: { ar: string; en: string };
  tokens: ThemeTokens;
  fonts: ThemeFonts;
  palette: ThemePalette;
  AnnouncementBar: FC<AnnouncementProps>;
  Header: FC<ThemeHeaderProps>;
  Hero: FC<ThemeBaseProps>;
  CategoryStrip: FC<ThemeBaseProps>;
  ProductCard: FC<ThemeProductCardProps>;
  ProductGridSection: FC<ThemeGridSectionProps>;
  ProductPage: FC<ThemeProductPageProps>;
  Footer: FC<ThemeFooterProps>;
  /** Optional extra chrome (e.g. Linen's mobile tab bar). */
  MobileNav?: FC<ThemeBaseProps>;
}

export type ThemeStyle = CSSProperties & Record<`--st-${string}`, string>;
