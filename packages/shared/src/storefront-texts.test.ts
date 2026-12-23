import { describe, expect, it } from 'vitest';
import {
  STOREFRONT_TEXTS,
  STOREFRONT_TEXT_MAP,
  getStorefrontText,
  getStorefrontTextsByGroup,
  getStorefrontTextsByTheme,
  validateStorefrontTextValue,
  storefrontTextKeySchema,
  STOREFRONT_TEXT_GROUPS,
  type StorefrontTextEntry,
} from './storefront-texts';

describe('storefront text catalog', () => {
  it('كل مفتاح فريد في الكتالوج', () => {
    const keys = STOREFRONT_TEXTS.map((e) => e.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('كل مفتاح يمكن استرجاعه عبر getStorefrontText', () => {
    for (const entry of STOREFRONT_TEXTS) {
      expect(getStorefrontText(entry.key, 'ar')).toBe(entry.defaultAr);
      expect(getStorefrontText(entry.key, 'en')).toBe(entry.defaultEn);
    }
  });

  it('مفتاح غير معروف يُرجع undefined', () => {
    expect(getStorefrontText('storefront.unknown.key', 'ar')).toBeUndefined();
  });

  it('التصفية حسب المجموعة تعمل', () => {
    for (const group of STOREFRONT_TEXT_GROUPS) {
      const entries = getStorefrontTextsByGroup(group);
      expect(entries.length).toBeGreaterThan(0);
      for (const e of entries) {
        expect(e.group).toBe(group);
      }
    }
  });

  it('كل إدخال له وصف عربي وقيم افتراضية غير فارغة', () => {
    for (const entry of STOREFRONT_TEXTS) {
      expect(entry.descriptionAr.length).toBeGreaterThan(0);
      expect(entry.defaultAr.length).toBeGreaterThan(0);
      expect(entry.defaultEn.length).toBeGreaterThan(0);
    }
  });
});

describe('validateStorefrontTextValue', () => {
  it('يقبل القيمة الصالحة ضمن الحد الأقصى', () => {
    const result = validateStorefrontTextValue('storefront.product.addToCart', 'أضف إلى السلة', 'ar');
    expect(result.ok).toBe(true);
  });

  it('يرفض HTML', () => {
    const result = validateStorefrontTextValue('storefront.product.addToCart', '<b>أضف</b>', 'ar');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('HTML_NOT_ALLOWED');
  });

  it('يرفض javascript:', () => {
    const result = validateStorefrontTextValue('storefront.product.addToCart', 'javascript:alert(1)', 'ar');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('JS_SCHEME_NOT_ALLOWED');
  });

  it('يرفض تجاوز الطول الأقصى', () => {
    const result = validateStorefrontTextValue('storefront.product.addToCart', 'أ'.repeat(50), 'ar');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('MAX_LENGTH_EXCEEDED:40');
  });

  it('يرفض متغير غير مسموح', () => {
    const result = validateStorefrontTextValue(
      'storefront.checkout.orderPlacedBody',
      'شكرًا {name}! الرابط {unknown}',
      'ar',
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('UNKNOWN_PLACEHOLDER:unknown');
  });

  it('يرفض مفتاح غير معروف', () => {
    const result = validateStorefrontTextValue('storefront.unknown.key', 'نص', 'ar');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('UNKNOWN_STOREFRONT_TEXT_KEY');
  });

  it('يقبل المتغيرات المسموحة فقط', () => {
    const result = validateStorefrontTextValue(
      'storefront.checkout.orderPlacedBody',
      'شكرًا {name}! أرسلنا تفاصيل الطلب إلى {email}.',
      'ar',
    );
    expect(result.ok).toBe(true);
  });

  it('يحتاج المتغيرات المطلوبة', () => {
    const result = validateStorefrontTextValue(
      'storefront.checkout.orderPlacedBody',
      'شكرًا!',
      'ar',
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('MISSING_REQUIRED_PLACEHOLDER:name');
  });
});

describe('storefrontTextKeySchema (Zod)', () => {
  it('يقبل مفتاحًا صالحًا', () => {
    expect(storefrontTextKeySchema.parse('storefront.cart.empty')).toBe('storefront.cart.empty');
  });

  it('يرفض مفتاحًا غير معروف', () => {
    expect(() => storefrontTextKeySchema.parse('storefront.unknown.key')).toThrow();
  });
});
