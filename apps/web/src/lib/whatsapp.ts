import { getMessages, type Locale } from '@dukkan/i18n';
import { buildWhatsAppLink } from '@dukkan/shared';
import { interpolate } from '@/lib/i18n';
import { fmtMoney } from '@/lib/format';

export const WHATSAPP_KEYS = ['pending', 'processing', 'shipped', 'delivered', 'abandoned'] as const;
export type WhatsAppKey = (typeof WHATSAPP_KEYS)[number];

export interface WhatsAppText {
  ar: string;
  en: string;
}

export type WhatsAppTemplates = Partial<Record<WhatsAppKey, WhatsAppText>>;

type TemplateCatalog = {
  dash: {
    whatsappTemplates: Record<WhatsAppKey, { label: string; ar: string; en: string }>;
  };
};

export function defaultWhatsappTemplates(locale: Locale): Record<WhatsAppKey, WhatsAppText> {
  const messages = getMessages(locale) as unknown as TemplateCatalog;
  const out = {} as Record<WhatsAppKey, WhatsAppText>;
  for (const key of WHATSAPP_KEYS) {
    const entry = messages.dash.whatsappTemplates[key];
    out[key] = { ar: entry.ar, en: entry.en };
  }
  return out;
}

export function resolveTemplates(input: WhatsAppTemplates | undefined, locale: Locale): Record<WhatsAppKey, WhatsAppText> {
  const base = defaultWhatsappTemplates(locale);
  const out = {} as Record<WhatsAppKey, WhatsAppText>;
  for (const key of WHATSAPP_KEYS) {
    const custom = input?.[key];
    out[key] = {
      ar: custom?.ar?.trim() || base[key].ar,
      en: custom?.en?.trim() || base[key].en,
    };
  }
  return out;
}

export function templateLabel(locale: Locale, key: WhatsAppKey): string {
  const messages = getMessages(locale) as unknown as TemplateCatalog;
  return messages.dash.whatsappTemplates[key].label;
}

/**
 * A2 dedicated tracking link. Falls back to the public order-status page for
 * legacy orders that do not have a tracking code yet.
 */
export function orderTrackingUrl(
  locale: Locale,
  storeSlug: string,
  order: { trackingCode?: string | null; number: number; email: string },
): string {
  const code = order.trackingCode?.trim();
  if (code) return `/${locale}/s/${storeSlug}/track/${encodeURIComponent(code)}`;
  return `/${locale}/s/${storeSlug}/order/${order.number}?email=${encodeURIComponent(order.email)}`;
}

export function productUrl(locale: Locale, storeSlug: string, productSlug: string | null | undefined): string | null {
  return productSlug ? `/${locale}/s/${storeSlug}/p/${productSlug}` : null;
}

export interface WhatsappOrder {
  number: number;
  trackingCode?: string | null;
  email: string;
  phone: string;
  shippingName: string;
  status: string;
  total: string;
  currency: string;
  items?: { productId: string | null; productSlug: string | null }[];
}

export interface WhatsappAction {
  key: WhatsAppKey;
  label: string;
  href: string;
  message: string;
}

export function whatsappAction(params: {
  locale: Locale;
  storeSlug: string;
  order: WhatsappOrder;
  templates: WhatsAppTemplates | undefined;
  shipment?: { trackingNumber?: string | null } | null;
}): WhatsappAction | null {
  const { locale, storeSlug, order, templates, shipment } = params;
  const key: WhatsAppKey | null =
    order.status === 'pending'
      ? 'pending'
      : order.status === 'paid' || order.status === 'processing'
        ? 'processing'
        : order.status === 'shipped'
          ? 'shipped'
          : order.status === 'delivered'
            ? 'delivered'
            : null;
  if (!key) return null;

  const resolved = resolveTemplates(templates, locale);
  const trackingUrl = orderTrackingUrl(locale, storeSlug, order);
  const product = order.items?.find((i) => i.productSlug);
  const vars: Record<string, string> = {
    name: order.shippingName,
    number: String(order.number),
    total: fmtMoney(order.total, order.currency, locale),
    currency: order.currency,
    tracking: shipment?.trackingNumber?.trim() || '—',
    trackingUrl,
    productUrl: product ? productUrl(locale, storeSlug, product.productSlug) ?? trackingUrl : trackingUrl,
  };
  const message = interpolate(resolved[key][locale], vars);
  const href = buildWhatsAppLink(order.phone, message);
  if (!href) return null;
  return { key, label: templateLabel(locale, key), href, message };
}