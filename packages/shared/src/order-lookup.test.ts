import { describe, expect, it } from 'vitest';
import { STOREFRONT_CUSTOMER_ACCOUNTS_ENABLED, nameMatchesOrder, nameTokens, normalizeArabicName } from './order-lookup';
import { normalizeIraqiPhone } from './whatsapp';

describe('normalizeArabicName', () => {
  it('removes Arabic diacritics and tatweel', () => {
    expect(normalizeArabicName('مُحَمَّد')).toBe('محمد');
    expect(normalizeArabicName('عـــلي')).toBe('علي');
  });

  it('unifies alef forms and maps ى to ي and ة to ه', () => {
    expect(normalizeArabicName('أحمد إبراهيم آدم')).toBe('احمد ابراهيم ادم');
    expect(normalizeArabicName('مصطفى')).toBe('مصطفي');
    expect(normalizeArabicName('فاطمة')).toBe('فاطمه');
  });

  it('collapses spaces and lower-cases Latin letters', () => {
    expect(normalizeArabicName('  Ali   HASSAN  ')).toBe('ali hassan');
  });
});

describe('nameMatchesOrder', () => {
  it('matches an exact name after normalization', () => {
    expect(nameMatchesOrder('أحمد محمد', 'احمد مُحَمَّد')).toBe(true);
  });

  it('tolerates hamza, ta marbuta and alef maqsura differences', () => {
    expect(nameMatchesOrder('فاطمة أحمد', 'فاطمه احمد')).toBe(true);
    expect(nameMatchesOrder('مصطفى علي', 'مصطفي')).toBe(true);
  });

  it('allows a single entered word and extra words in the order name', () => {
    expect(nameMatchesOrder('Ali Hassan Kadhim', 'ali')).toBe(true);
    expect(nameMatchesOrder('علي حسن كاظم', 'حسن')).toBe(true);
  });

  it('rejects when any entered word is missing from the order name', () => {
    expect(nameMatchesOrder('Ali Hassan', 'Ali Kadhim')).toBe(false);
    expect(nameMatchesOrder('علي حسن', 'علي كاظم')).toBe(false);
  });

  it('rejects a different name', () => {
    expect(nameMatchesOrder('محمد علي', 'احمد')).toBe(false);
  });

  it('rejects empty input or input with no word of 2+ characters', () => {
    expect(nameMatchesOrder('Ali Hassan', '')).toBe(false);
    expect(nameMatchesOrder('Ali Hassan', '   ')).toBe(false);
    expect(nameMatchesOrder('Ali Hassan', 'a')).toBe(false);
    expect(nameTokens('a ب')).toEqual([]);
  });
});

describe('phone normalization for lookup', () => {
  it('treats local and international Iraqi formats as the same number', () => {
    expect(normalizeIraqiPhone('07701234567')).toBe('9647701234567');
    expect(normalizeIraqiPhone('+964 770 123 4567')).toBe('9647701234567');
    expect(normalizeIraqiPhone('009647701234567')).toBe('9647701234567');
    expect(normalizeIraqiPhone('07701234567')).toBe(normalizeIraqiPhone('+9647701234567'));
  });

  it('returns null for invalid or empty input', () => {
    expect(normalizeIraqiPhone('')).toBeNull();
    expect(normalizeIraqiPhone('12345')).toBeNull();
    expect(normalizeIraqiPhone('not-a-phone')).toBeNull();
  });
});

describe('storefront customer accounts flag', () => {
  it('is disabled in the storefront UI', () => {
    expect(STOREFRONT_CUSTOMER_ACCOUNTS_ENABLED).toBe(false);
  });
});
