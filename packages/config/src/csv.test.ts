import { describe, expect, it } from 'vitest';
import { parseCsv, sanitizeCsvCell, toCsv } from './csv';

describe('CSV formula injection', () => {
  it('prefixes text cells that start with a formula character', () => {
    expect(sanitizeCsvCell('=1+1')).toBe("'=1+1");
    expect(sanitizeCsvCell('+cmd')).toBe("'+cmd");
    expect(sanitizeCsvCell('-2+3')).toBe("'-2+3");
    expect(sanitizeCsvCell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(sanitizeCsvCell('  =HYPERLINK("x")')).toBe("'  =HYPERLINK(\"x\")");
  });

  it('leaves normal text and numbers unchanged', () => {
    expect(sanitizeCsvCell('hello')).toBe('hello');
    expect(sanitizeCsvCell(-5)).toBe('-5');
    expect(sanitizeCsvCell(1200)).toBe('1200');
  });

  it('sanitizes exported rows while keeping valid CSV', () => {
    const csv = toCsv([
      ['name', 'price'],
      ['=cmd|calc', 10],
      ['a,b', -3],
    ]);
    expect(csv).toBe("name,price\r\n'=cmd|calc,10\r\n\"a,b\",-3");
    const parsed = parseCsv('a,b\n1,2');
    expect(parsed).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });
});
