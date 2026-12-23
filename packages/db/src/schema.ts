import { sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

// ---------- enums ----------
export const memberRoleEnum = pgEnum('member_role', ['merchant_owner', 'merchant_staff']);
export const storeStatusEnum = pgEnum('store_status', ['pending', 'active', 'suspended']);
export const planEnum = pgEnum('plan', ['free', 'pro']);
export const orderStatusEnum = pgEnum('order_status', [
  'pending',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
]);
export const productStatusEnum = pgEnum('product_status', ['draft', 'active', 'archived']);
export const couponTypeEnum = pgEnum('coupon_type', ['percent', 'fixed']);
export const paymentMethodEnum = pgEnum('payment_method', ['card', 'cod']);
export const abandonedCartStatusEnum = pgEnum('abandoned_cart_status', [
  'open',
  'recovered',
  'ordered',
  'dismissed',
]);

// ---------- users & stores ----------
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  isSuperAdmin: boolean('is_super_admin').notNull().default(false),
  // FIX(A11): bumped on logout / password reset so old access and refresh tokens stop working.
  tokenVersion: integer('token_version').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const stores = pgTable(
  'stores',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    status: storeStatusEnum('status').notNull().default('pending'),
    plan: planEnum('plan').notNull().default('free'),
    currency: text('currency').notNull().default('IQD'),
    defaultLocale: text('default_locale').notNull().default('ar'),
    contactEmail: text('contact_email'),
    contactPhone: text('contact_phone'),
    domain: text('domain'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('stores_status_idx').on(t.status)],
);

export const storeMembers = pgTable(
  'store_members',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: memberRoleEnum('role').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('store_members_store_user_uq').on(t.storeId, t.userId),
    index('store_members_user_idx').on(t.userId),
  ],
);

export const WHATSAPP_TEMPLATE_KEYS = ['pending', 'processing', 'shipped', 'delivered', 'abandoned'] as const;
export type WhatsAppTemplateKey = (typeof WHATSAPP_TEMPLATE_KEYS)[number];
export interface WhatsAppTemplateText {
  ar: string;
  en: string;
}
export type WhatsAppTemplates = Partial<Record<WhatsAppTemplateKey, WhatsAppTemplateText>>;

export const storeSettings = pgTable('store_settings', {
  storeId: uuid('store_id')
    .primaryKey()
    .references(() => stores.id, { onDelete: 'cascade' }),
  theme: text('theme').notNull().default('meridian'),
  // FIX: added themeOptions jsonb column for per-theme appearance settings (e.g. meridian productView/showFilters/showReviews)
  themeOptions: jsonb('theme_options').$type<Record<string, Record<string, unknown>>>().notNull().default({}),
  whatsappTemplates: jsonb('whatsapp_templates').$type<WhatsAppTemplates>().notNull().default({}),
  primaryColor: text('primary_color').notNull().default('#1d3557'),
  accentColor: text('accent_color'),
  radiusStyle: text('radius_style').notNull().default('soft'),
  motionLevel: text('motion_level').notNull().default('full'),
  fontAr: text('font_ar').notNull().default('notoNaskh'),
  fontEn: text('font_en').notNull().default('inter'),
  logoUrl: text('logo_url'),
  heroTitleAr: text('hero_title_ar'),
  heroTitleEn: text('hero_title_en'),
  heroSubtitleAr: text('hero_subtitle_ar'),
  heroSubtitleEn: text('hero_subtitle_en'),
  heroImageUrl: text('hero_image_url'),
  announcementAr: text('announcement_ar'),
  announcementEn: text('announcement_en'),
  sectionsOrder: jsonb('sections_order')
    .$type<string[]>()
    .notNull()
    .default(['hero', 'categories', 'featured', 'newArrivals']),
  hiddenSections: jsonb('hidden_sections')
    .$type<string[]>()
    .notNull()
    .default([]),
  webhookUrl: text('webhook_url'),
  metaTitleAr: text('meta_title_ar'),
  metaTitleEn: text('meta_title_en'),
  metaDescriptionAr: text('meta_description_ar'),
  metaDescriptionEn: text('meta_description_en'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const storeTextOverrides = pgTable('store_text_overrides', {
  id: uuid('id').primaryKey().defaultRandom(),
  storeId: uuid('store_id')
    .notNull()
    .references(() => stores.id, { onDelete: 'cascade' }),
  locale: text('locale').notNull().$type<'ar' | 'en'>(),
  key: text('key').notNull(),
  value: text('value').notNull(),
  updatedBy: uuid('updated_by')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('store_text_overrides_store_idx').on(t.storeId),
  // unique index is created in the migration SQL directly
]);


export const passwordResetTokens = pgTable('password_reset_tokens', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  token: text('token').notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ---------- catalog ----------
export const categories = pgTable(
  'categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id'),
    slug: text('slug').notNull(),
    nameAr: text('name_ar').notNull(),
    nameEn: text('name_en').notNull(),
    imageUrl: text('image_url'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('categories_store_slug_uq').on(t.storeId, t.slug),
    index('categories_store_idx').on(t.storeId, t.parentId),
  ],
);

export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    slug: text('slug').notNull(),
    nameAr: text('name_ar').notNull(),
    nameEn: text('name_en').notNull(),
    descriptionAr: text('description_ar').notNull().default(''),
    descriptionEn: text('description_en').notNull().default(''),
    sku: text('sku').notNull().default(''),
    price: numeric('price', { precision: 12, scale: 2 }).notNull(),
    salePrice: numeric('sale_price', { precision: 12, scale: 2 }),
    stock: integer('stock').notNull().default(0),
    status: productStatusEnum('status').notNull().default('draft'),
    isFeatured: boolean('is_featured').notNull().default(false),
    images: jsonb('images').$type<string[]>().notNull().default([]),
    seoTitleAr: text('seo_title_ar'),
    seoTitleEn: text('seo_title_en'),
    seoDescriptionAr: text('seo_description_ar'),
    seoDescriptionEn: text('seo_description_en'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('products_store_slug_uq').on(t.storeId, t.slug),
    index('products_store_idx').on(t.storeId, t.status),
    index('products_category_idx').on(t.storeId, t.categoryId),
    index('products_created_idx').on(t.storeId, t.createdAt),
  ],
);

export const productVariants = pgTable(
  'product_variants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    nameAr: text('name_ar').notNull(),
    nameEn: text('name_en').notNull(),
    sku: text('sku').notNull().default(''),
    price: numeric('price', { precision: 12, scale: 2 }),
    stock: integer('stock').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('variants_product_idx').on(t.productId)],
);

// ---------- customers ----------
export const customers = pgTable(
  'customers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    name: text('name').notNull(),
    phone: text('phone'),
    passwordHash: text('password_hash'),
    acceptsMarketing: boolean('accepts_marketing').notNull().default(false),
    tokenVersion: integer('token_version').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('customers_store_email_uq').on(t.storeId, t.email),
    index('customers_store_idx').on(t.storeId),
  ],
);

export const customerAddresses = pgTable(
  'customer_addresses',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'cascade' }),
    label: text('label').notNull().default('Home'),
    city: text('city').notNull(),
    street: text('street').notNull(),
    phone: text('phone'),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('addresses_customer_idx').on(t.customerId)],
);

// ---------- carts ----------
export const carts = pgTable(
  'carts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    token: uuid('token').notNull().unique(),
    customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('carts_store_idx').on(t.storeId)],
);

export const cartItems = pgTable(
  'cart_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cartId: uuid('cart_id')
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'cascade' }),
    qty: integer('qty').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('cart_items_cart_idx').on(t.cartId)],
);

// ---------- coupons / pages / methods ----------
export const coupons = pgTable(
  'coupons',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    type: couponTypeEnum('type').notNull(),
    value: numeric('value', { precision: 12, scale: 2 }).notNull(),
    minSubtotal: numeric('min_subtotal', { precision: 12, scale: 2 }).notNull().default('0'),
    maxUses: integer('max_uses'),
    usedCount: integer('used_count').notNull().default(0),
    startsAt: timestamp('starts_at', { withTimezone: true }),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('coupons_store_code_uq').on(t.storeId, t.code),
    index('coupons_store_idx').on(t.storeId),
  ],
);

export const pages = pgTable(
  'pages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    titleAr: text('title_ar').notNull(),
    titleEn: text('title_en').notNull(),
    bodyAr: text('body_ar').notNull().default(''),
    bodyEn: text('body_en').notNull().default(''),
    isPublished: boolean('is_published').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('pages_store_slug_uq').on(t.storeId, t.slug)],
);

export const shippingMethods = pgTable(
  'shipping_methods',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    nameAr: text('name_ar').notNull(),
    nameEn: text('name_en').notNull(),
    fee: numeric('fee', { precision: 12, scale: 2 }).notNull().default('0'),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('shipping_store_idx').on(t.storeId)],
);

export const paymentMethods = pgTable(
  'payment_methods',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    type: paymentMethodEnum('type').notNull(),
    nameAr: text('name_ar').notNull(),
    nameEn: text('name_en').notNull(),
    isActive: boolean('is_active').notNull().default(true),
  },
  (t) => [uniqueIndex('payment_methods_store_type_uq').on(t.storeId, t.type)],
);

export const abandonedCarts = pgTable(
  'abandoned_carts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    customerPhone: text('customer_phone').notNull(),
    customerName: text('customer_name'),
    items: jsonb('items').$type<
      Array<{
        productId: string;
        variantId: string | null;
        nameAr: string;
        nameEn: string;
        qty: number;
        unitPrice: number;
      }>
    >().notNull(),
    subtotal: numeric('subtotal', { precision: 12, scale: 2 }).notNull(),
    currency: text('currency').notNull(),
    recoveryTokenHash: text('recovery_token_hash'),
    recoveryExpiresAt: timestamp('recovery_expires_at', { withTimezone: true }),
    status: abandonedCartStatusEnum('status').notNull().default('open'),
    lastActivityAt: timestamp('last_activity_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    contactedAt: timestamp('contacted_at', { withTimezone: true }),
    orderId: uuid('order_id').references(() => orders.id, { onDelete: 'set null' }),
  },
  (t) => [
    uniqueIndex('abandoned_carts_recovery_token_hash_uq')
      .on(t.recoveryTokenHash)
      .where(sql`recovery_token_hash IS NOT NULL`),
    index('abandoned_carts_store_status_activity_idx').on(t.storeId, t.status, t.lastActivityAt),
    uniqueIndex('abandoned_carts_open_uq')
      .on(t.storeId, t.customerPhone)
      .where(sql`status = 'open'`),
  ],
);

export type CodSettlementTotals = {
  rowCount: number;
  matched: number;
  amountMismatch: number;
  notFound: number;
  duplicate: number;
  alreadySettled: number;
  collectedTotal: string;
  expectedTotal: string;
};

export const codSettlementStatusEnum = pgEnum('cod_settlement_status', ['draft', 'confirmed', 'voided']);
export const codReferenceTypeEnum = pgEnum('cod_reference_type', [
  'order_number',
  'tracking_code',
  'phone',
]);
export const codFileStatusEnum = pgEnum('cod_file_status', ['uploaded', 'reviewed']);
export const codMatchStatusEnum = pgEnum('cod_match_status', [
  'matched',
  'amount_mismatch',
  'not_found',
  'duplicate',
  'already_settled',
]);

export const codSettlements = pgTable(
  'cod_settlements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id').notNull().references(() => stores.id, { onDelete: 'cascade' }),
    courierName: text('courier_name').notNull(),
    fileName: text('file_name').notNull(),
    fileHash: text('file_hash').notNull(),
    status: codSettlementStatusEnum('status').notNull().default('draft'),
    totals: jsonb('totals').$type<CodSettlementTotals>().notNull().default(sql`{}'::jsonb`),
    createdBy: text('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    voidedAt: timestamp('voided_at', { withTimezone: true }),
    voidedBy: text('voided_by'),
    voidReason: text('void_reason'),
  },
  (t) => [
    index('cod_settlements_store_idx').on(t.storeId),
    index('cod_settlements_store_status_created_idx').on(t.storeId, t.status, t.createdAt),
    uniqueIndex('cod_settlements_store_file_hash_uq')
      .on(t.storeId, t.fileHash)
      .where(sql`status = 'confirmed'`),
  ],
);

export const codSettlementLines = pgTable(
  'cod_settlement_lines',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    settlementId: uuid('settlement_id')
      .notNull()
      .references(() => codSettlements.id, { onDelete: 'cascade' }),
    storeId: uuid('store_id').notNull().references(() => stores.id, { onDelete: 'cascade' }),
    rowNumber: integer('row_number').notNull(),
    reference: text('reference').notNull(),
    referenceType: codReferenceTypeEnum('reference_type').notNull(),
    collectedAmount: numeric('collected_amount', { precision: 12, scale: 2 }).notNull().default('0'),
    fileStatus: codFileStatusEnum('file_status').notNull().default('uploaded'),
    deliveryFee: numeric('delivery_fee', { precision: 12, scale: 2 }),
    matchStatus: codMatchStatusEnum('match_status').notNull(),
    orderId: uuid('order_id').references(() => orders.id, { onDelete: 'set null' }),
    expectedAmount: numeric('expected_amount', { precision: 12, scale: 2 }),
    note: text('note'),
  },
  (t) => [
    index('cod_settlement_lines_settlement_idx').on(t.settlementId),
    index('cod_settlement_lines_store_idx').on(t.storeId),
    index('cod_settlement_lines_order_idx').on(t.orderId),
    uniqueIndex('cod_settlement_lines_settlement_row_uq').on(t.settlementId, t.rowNumber),
  ],
);

// ---------- orders ----------
export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    number: integer('number').notNull(),
    trackingCode: text('tracking_code').notNull(),
    customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'set null' }),
    email: text('email').notNull(),
    phone: text('phone').notNull().default(''),
    shippingName: text('shipping_name').notNull(),
    address: jsonb('address')
      .$type<{ city: string; street: string; notes?: string }>()
      .notNull(),
    status: orderStatusEnum('status').notNull().default('pending'),
    paymentMethod: paymentMethodEnum('payment_method').notNull().default('cod'),
    paymentStatus: text('payment_status').notNull().default('pending'),
    subtotal: numeric('subtotal', { precision: 12, scale: 2 }).notNull(),
    discount: numeric('discount', { precision: 12, scale: 2 }).notNull().default('0'),
    shippingFee: numeric('shipping_fee', { precision: 12, scale: 2 }).notNull().default('0'),
    total: numeric('total', { precision: 12, scale: 2 }).notNull(),
    currency: text('currency').notNull().default('IQD'),
    couponCode: text('coupon_code'),
    notes: text('notes'),
    codSettledAt: timestamp('cod_settled_at', { withTimezone: true }),
    codSettlementId: uuid('cod_settlement_id').references(() => codSettlements.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('orders_store_number_uq').on(t.storeId, t.number),
    uniqueIndex('orders_store_tracking_uq').on(t.storeId, t.trackingCode),
    index('orders_store_created_idx').on(t.storeId, t.createdAt),
    index('orders_store_status_idx').on(t.storeId, t.status),
    index('orders_store_cod_settled_idx').on(t.storeId, t.status, t.codSettledAt),
    index('orders_email_idx').on(t.storeId, t.email),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
    variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'set null' }),
    nameAr: text('name_ar').notNull(),
    nameEn: text('name_en').notNull(),
    sku: text('sku').notNull().default(''),
    unitPrice: numeric('unit_price', { precision: 12, scale: 2 }).notNull(),
    qty: integer('qty').notNull(),
    total: numeric('total', { precision: 12, scale: 2 }).notNull(),
  },
  (t) => [index('order_items_order_idx').on(t.orderId)],
);

export const orderEvents = pgTable(
  'order_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    message: text('message').notNull().default(''),
    actor: text('actor').notNull().default('system'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('order_events_order_idx').on(t.orderId)],
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull(),
    status: text('status').notNull(),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    reference: text('reference').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('payments_order_idx').on(t.orderId)],
);

export const shipments = pgTable(
  'shipments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    carrier: text('carrier').notNull(),
    trackingNumber: text('tracking_number').notNull().default(''),
    status: text('status').notNull().default('created'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('shipments_order_idx').on(t.orderId)],
);

// ---------- platform ----------
export const media = pgTable(
  'media',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    key: text('key').notNull(),
    filename: text('filename').notNull(),
    mime: text('mime').notNull(),
    size: integer('size').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('media_store_idx').on(t.storeId)],
);

export const auditLog = pgTable(
  'audit_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id').references(() => stores.id, { onDelete: 'set null' }),
    actorId: uuid('actor_id'),
    actorEmail: text('actor_email').notNull().default('system'),
    action: text('action').notNull(),
    entity: text('entity').notNull().default(''),
    entityId: text('entity_id').notNull().default(''),
    meta: jsonb('meta').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [index('audit_store_idx').on(t.storeId), index('audit_created_idx').on(t.createdAt)],
);

export const emailLog = pgTable(
  'email_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    to: text('to').notNull(),
    subject: text('subject').notNull(),
    html: text('html').notNull().default(''),
    status: text('status').notNull().default('logged'),
    error: text('error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('email_log_created_idx').on(t.createdAt)],
);

export const apiKeys = pgTable(  'api_keys',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    keyHash: text('key_hash').notNull().unique(),
    prefix: text('prefix').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  },
  (t) => [index('api_keys_store_idx').on(t.storeId)],
);
