import { describe, expect, it } from 'vitest';
import { buildWhatsAppLink, normalizeIraqiPhone } from './whatsapp';

describe('buildWhatsAppLink', () => {
  it('converts a local Iraqi number to international format', () => {
    expect(buildWhatsAppLink('07712345678', 'Hello')).toBe(
      'https://wa.me/9647712345678?text=Hello',
    );
  });

  it('keeps an already-international Iraqi number', () => {
    expect(buildWhatsAppLink('9647712345678', 'Hello')).toBe(
      'https://wa.me/9647712345678?text=Hello',
    );
  });

  it('accepts 00-prefixed and formatted numbers', () => {
    expect(normalizeIraqiPhone('009647712345678')).toBe('9647712345678');
    expect(normalizeIraqiPhone('+964 771 234 5678')).toBe('9647712345678');
    expect(normalizeIraqiPhone('077-1234-5678')).toBe('9647712345678');
  });

  it('returns null for an empty phone', () => {
    expect(buildWhatsAppLink('', 'Hello')).toBeNull();
    expect(buildWhatsAppLink('   ', 'Hello')).toBeNull();
  });

  it('returns null for an invalid phone', () => {
    expect(buildWhatsAppLink('123', 'Hello')).toBeNull();
  });

  it('URL-encodes an Arabic message', () => {
    const link = buildWhatsAppLink('07712345678', 'مرحبا بالعالم');
    expect(link).not.toBeNull();
    const text = link!.split('?text=')[1]!;
    expect(decodeURIComponent(text)).toBe('مرحبا بالعالم');
    expect(text).not.toContain(' ');
  });
});