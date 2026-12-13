import { describe, expect, it } from 'vitest';
import { formatMoney, roundMoney, toNumber } from './money';

describe('money', () => {
  it('rounds to cents', () => {
    expect(roundMoney(10.005)).toBe(10.01);
    expect(roundMoney(3.333)).toBe(3.33);
  });
  it('parses numeric strings', () => {
    expect(toNumber('12.50')).toBe(12.5);
    expect(toNumber(undefined)).toBe(0);
  });
  it('formats IQD without decimals', () => {
    expect(formatMoney(25000, 'IQD', 'en')).toContain('25,000');
  });
  it('formats USD with decimals', () => {
    expect(formatMoney(19.9, 'USD', 'en')).toContain('19.90');
  });
});
