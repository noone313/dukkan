import type { ThemeId } from '@dukkan/shared';

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface Paged<T> {
  items: T[];
  meta: PageMeta;
}

export interface DashboardData {
  days: number;
  revenue: number;
  orders: number;
  customers: number;
  conversion: number;
  visits: number;
  chart: { date: string; revenue: number; orders: number }[];
  topProducts: { productId: string; nameAr: string; nameEn: string; qty: number; revenue: number }[];
  recentOrders: OrderRow[];
  lowStock: { id: string; nameAr: string; nameEn: string; stock: number; images: string[] }[];
}

export interface OrderRow {
  id: string;
  number: number;
  trackingCode: string;
  email: string;
  phone: string;
  shippingName: string;
  status: string;
  paymentMethod?: string;
  paymentStatus?: string;
  total: string;
  currency: string;
  createdAt: string;
  itemCount?: number;
}

export interface OrderDetailData {
  order: {
    id: string;
    number: number;
    trackingCode: string;
    email: string;
    phone: string;
    shippingName: string;
    address: { city: string; street: string; notes?: string };
    status: string;
    paymentMethod: 'card' | 'cod';
    paymentStatus: string;
    subtotal: string;
    discount: string;
    shippingFee: string;
    total: string;
    currency: string;
    couponCode: string | null;
    notes: string | null;
    createdAt: string;
    updatedAt: string;
  };
  customer: { id: string; email: string; name: string; phone: string | null } | null;
  items: {
    id: string;
    productId: string | null;
    productSlug: string | null;
    nameAr: string;
    nameEn: string;
    sku: string;
    unitPrice: string;
    qty: number;
    total: string;
  }[];
  events: { id: string; type: string; message: string; actor: string; createdAt: string }[];
  payments: { id: string; provider: string; status: string; amount: string; reference: string; createdAt: string }[];
  shipments: { id: string; carrier: string; trackingNumber: string; status: string; createdAt: string }[];
  nextStatuses: string[];
  store: { name: string; slug: string; contactPhone: string | null; currency: string };
  whatsappTemplates: Partial<
    Record<'pending' | 'processing' | 'shipped' | 'delivered', { ar: string; en: string }>
  >;
}

export interface ProductRow {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  sku: string;
  price: string;
  salePrice: string | null;
  stock: number;
  status: 'draft' | 'active' | 'archived';
  isFeatured: boolean;
  images: string[];
  categoryId: string | null;
  categoryNameAr?: string | null;
  categoryNameEn?: string | null;
  createdAt: string;
}

export interface VariantRow {
  id?: string;
  nameAr: string;
  nameEn: string;
  sku?: string | null;
  price: string | number | null;
  stock: number;
}

export interface ProductDetail extends ProductRow {
  descriptionAr: string | null;
  descriptionEn: string | null;
  seoTitleAr: string | null;
  seoTitleEn: string | null;
  seoDescriptionAr: string | null;
  seoDescriptionEn: string | null;
  variants: VariantRow[];
}

export interface CategoryRow {
  id: string;
  parentId: string | null;
  slug: string;
  nameAr: string;
  nameEn: string;
  imageUrl: string | null;
  sortOrder: number;
  productCount?: number;
}

export interface CouponRow {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: string;
  minSubtotal: string;
  maxUses: number | null;
  usedCount: number;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
}

export interface PageRow {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  isPublished: boolean;
}

export interface ShippingRow {
  id: string;
  nameAr: string;
  nameEn: string;
  fee: string;
  isActive: boolean;
  sortOrder: number;
}

export interface PaymentMethodRow {
  id: string;
  type: 'card' | 'cod';
  nameAr: string;
  nameEn: string;
  isActive: boolean;
}

export interface StaffRow {
  id: string;
  userId: string;
  email: string;
  name: string;
  role: 'merchant_owner' | 'merchant_staff';
  createdAt: string;
}

export interface CustomerRow {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  hasAccount: boolean;
  createdAt: string;
  ordersCount: number;
  totalSpent: string;
}

export interface StoreSettingsData {
  store: {
    id: string;
    slug: string;
    name: string;
    currency: 'IQD' | 'USD';
    defaultLocale: 'ar' | 'en';
    contactEmail: string | null;
    contactPhone: string | null;
    domain: string | null;
    status: 'pending' | 'active' | 'suspended';
    plan: 'free' | 'pro';
  };
  settings: {
    theme: ThemeId;
    themeOptions?: Record<string, Record<string, unknown>>;
    primaryColor: string;
    accentColor: string | null;
    radiusStyle: 'sharp' | 'soft' | 'round';
    motionLevel: 'full' | 'reduced' | 'off';
    fontAr: string;
    fontEn: string;
    logoUrl: string | null;
    heroTitleAr: string | null;
    heroTitleEn: string | null;
    heroSubtitleAr: string | null;
    heroSubtitleEn: string | null;
    heroImageUrl: string | null;
    announcementAr: string | null;
    announcementEn: string | null;
    sectionsOrder: string[];
    hiddenSections: string[];
    whatsappTemplates: Partial<
      Record<'pending' | 'processing' | 'shipped' | 'delivered' | 'abandoned', { ar: string; en: string }>
    >;
    webhookUrl: string | null;
    metaTitleAr: string | null;
    metaTitleEn: string | null;
  };
  plan: { id: string; label: string; maxProducts: number | null; maxStaff: number | null };
  memberRole: string;
  membersCount: number;
}

export interface CategoryNode extends CategoryRow {
  children: CategoryNode[];
}

export interface ShopConfig {
  store: {
    id: string;
    slug: string;
    name: string;
    currency: string;
    defaultLocale: 'ar' | 'en';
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
    theme: ThemeId;
    themeOptions?: Record<string, Record<string, unknown>>;
    primaryColor: string;
    accentColor: string | null;
    radiusStyle: 'sharp' | 'soft' | 'round';
    motionLevel: 'full' | 'reduced' | 'off';
    fontAr: string;
    fontEn: string;
    sectionsOrder: string[];
    hiddenSections: string[];
  };
  categories: CategoryNode[];
  pages: { slug: string; titleAr: string; titleEn: string }[];
  shippingMethods: { id: string; nameAr: string; nameEn: string; fee: string }[];
  paymentMethods: { type: 'card' | 'cod'; nameAr: string; nameEn: string }[];
  textOverrides?: Record<string, Record<string, string>>;
}

export interface AbandonedCartItem {
  productId: string;
  variantId: string | null;
  nameAr: string;
  nameEn: string;
  qty: number;
  unitPrice: number;
}

export interface AbandonedCartRow {
  id: string;
  storeId: string;
  customerPhone: string;
  customerName: string | null;
  items: AbandonedCartItem[];
  subtotal: number;
  currency: string;
  status: 'open' | 'recovered' | 'ordered' | 'dismissed';
  lastActivityAt: string;
  createdAt: string;
  contactedAt: string | null;
  orderId: string | null;
  itemCount: number;
  isAbandoned: boolean;
}

export interface AbandonedCartPage {
  items: AbandonedCartRow[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface CodSettlementTotals {
  rowCount: number;
  matched: number;
  amountMismatch: number;
  notFound: number;
  duplicate: number;
  alreadySettled: number;
  collectedTotal: string;
  expectedTotal: string;
}

export interface CodSettlementLine {
  id?: string;
  settlementId: string;
  rowNumber: number;
  reference: string;
  referenceType: 'order_number' | 'tracking_code' | 'phone';
  collectedAmount: string | number;
  fileStatus: 'uploaded' | 'reviewed';
  deliveryFee: string | number | null;
  matchStatus: 'matched' | 'amount_mismatch' | 'not_found' | 'duplicate' | 'already_settled';
  orderId: string | null;
  expectedAmount: string | number | null;
  note: string | null;
}

export interface CodSettlement {
  id: string;
  storeId: string;
  courierName: string;
  fileName: string;
  fileHash: string;
  status: 'draft' | 'confirmed' | 'voided';
  totals: CodSettlementTotals;
  createdBy: string;
  createdAt: string;
  confirmedAt: string | null;
  voidedAt: string | null;
  voidedBy: string | null;
  voidReason: string | null;
}

export interface CodSettlementDetail {
  settlement: CodSettlement;
  lines: CodSettlementLine[];
}

export interface CodSettlementSummary {
  unsettledCodCount: number;
  unsettledCodTotal: string;
  deliveredCodCount: number;
}

export interface CodPreview {
  fileName: string;
  fileHash: string;
  fileSize: number;
  rowCount: number;
  columns: string[];
  rows: string[][];
}

export interface CodDraft {
  settlement: CodSettlement;
  lines: CodSettlementLine[];
  totals: CodSettlementTotals;
}

export interface StoreTextItem {
  key: string;
  group: string;
  descriptionAr: string;
  defaultAr: string;
  defaultEn: string;
  maxLength?: number;
  placeholders?: string[];
  multiline?: boolean;
  current: string | null;
  isOverridden: boolean;
  defaultValue: string;
}

export interface StoreTextsData {
  locale: string;
  storeId: string;
  count: number;
  items: StoreTextItem[];
}
