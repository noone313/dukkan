/**
 * Dukkan platform brand constants.
 *
 * The brand name/tagline are real (existing brand) and have safe defaults.
 * Contact (WhatsApp/email) and the demo store link are read from env and
 * hidden entirely when not configured — no invented values.
 */
export interface Brand {
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  taglineEn: string;
  logoTextAr: string;
  logoTextEn: string;
  /** WhatsApp country-less digits (e.g. 9647701234567) or undefined. */
  supportWhatsapp: string | undefined;
  supportEmail: string | undefined;
  /** Store slug to use as the live demo, or undefined. */
  demoStoreSlug: string | undefined;
}

export const brand: Brand = {
  nameAr: process.env.NEXT_PUBLIC_BRAND_NAME_AR ?? 'دكان',
  nameEn: process.env.NEXT_PUBLIC_BRAND_NAME_EN ?? 'Dukkan',
  taglineAr:
    process.env.NEXT_PUBLIC_BRAND_TAGLINE_AR ??
    'منصّة متجرك الإلكتروني — بسيطة، سريعة، وبالدفع عند الاستلام',
  taglineEn:
    process.env.NEXT_PUBLIC_BRAND_TAGLINE_EN ??
    'Your online store, simple and fast — with cash on delivery',
  logoTextAr: process.env.NEXT_PUBLIC_BRAND_LOGO_AR ?? 'دكان',
  logoTextEn: process.env.NEXT_PUBLIC_BRAND_LOGO_EN ?? 'Dukkan',
  supportWhatsapp: process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || undefined,
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || undefined,
  demoStoreSlug: process.env.NEXT_PUBLIC_DEMO_STORE_SLUG || undefined,
};

export function brandHasContact(): boolean {
  return Boolean(brand.supportWhatsapp || brand.supportEmail);
}

export function brandHasDemoStore(): boolean {
  return Boolean(brand.demoStoreSlug);
}

export function brandWhatsAppLink(message?: string): string | undefined {
  if (!brand.supportWhatsapp) return undefined;
  const phone = brand.supportWhatsapp.replace(/^\+/, '');
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${phone}${text}`;
}

export function brandMailto(subject?: string): string | undefined {
  if (!brand.supportEmail) return undefined;
  const subj = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  return `mailto:${brand.supportEmail}${subj}`;
}

export function brandDemoStoreUrl(locale: string): string | undefined {
  if (!brand.demoStoreSlug) return undefined;
  return `/${locale}/s/${brand.demoStoreSlug}`;
}

export const PLATFORM_YEAR = new Date().getFullYear();
