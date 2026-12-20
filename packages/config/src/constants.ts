export const LOCALES = ['ar', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ar';

export const THEME_IDS = ['meridian', 'gallery', 'market', 'journal', 'boutique'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const CURRENCIES = ['IQD', 'USD'] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export const ORDER_STATUSES = [
  'pending',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PRODUCT_STATUSES = ['draft', 'active', 'archived'] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const MEMBER_ROLES = ['merchant_owner', 'merchant_staff'] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export const STORE_STATUSES = ['pending', 'active', 'suspended'] as const;
export type StoreStatus = (typeof STORE_STATUSES)[number];

export const PLANS = {
  free: { maxProducts: 25, maxStaff: 1, label: 'Free' },
  pro: { maxProducts: null, maxStaff: null, label: 'Pro' },
} as const;
export type PlanId = keyof typeof PLANS;

export const FONTS = {
  cairo: { label: 'Cairo', variable: '--font-cairo', script: 'ar' },
  tajawal: { label: 'Tajawal', variable: '--font-tajawal', script: 'ar' },
  plex: { label: 'IBM Plex Sans Arabic', variable: '--font-plex', script: 'ar' },
  inter: { label: 'Inter', variable: '--font-inter', script: 'latin' },
  space: { label: 'Space Grotesk', variable: '--font-space', script: 'latin' },
  playfair: { label: 'Playfair Display', variable: '--font-playfair', script: 'latin' },
} as const;
export type FontKey = keyof typeof FONTS;

export const HOME_SECTIONS = ['hero', 'categories', 'featured', 'newArrivals'] as const;
export type HomeSection = (typeof HOME_SECTIONS)[number];
