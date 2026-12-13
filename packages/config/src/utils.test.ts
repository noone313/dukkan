import { describe, expect, it } from 'vitest';
import { canTransition, nextStatuses } from './orders';
import { parseCsv, toCsv } from './csv';
import { makeSlug, slugify } from './slug';
import { parsePage } from './pagination';

describe('order transitions', () => {
  it('allows the happy path', () => {
    expect(canTransition('pending', 'paid')).toBe(true);
    expect(canTransition('paid', 'processing')).toBe(true);
    expect(canTransition('processing', 'shipped')).toBe(true);
    expect(canTransition('shipped', 'delivered')).toBe(true);
  });
  it('forbids skipping ahead or leaving terminal states', () => {
    expect(canTransition('pending', 'shipped')).toBe(false);
    expect(canTransition('delivered', 'pending')).toBe(false);
    expect(canTransition('cancelled', 'paid')).toBe(false);
  });
  it('exposes next statuses', () => {
    expect(nextStatuses('shipped')).toEqual(['delivered']);
  });
});

describe('csv', () => {
  it('round-trips quoted values', () => {
    const rows = [
      ['name', 'price', 'notes'],
      ['عطر "غالي"', '1200', 'line1\nline2'],
      ['simple', '3.5', ''],
    ];
    const parsed = parseCsv(toCsv(rows));
    expect(parsed[1]?.[0]).toBe('عطر "غالي"');
    expect(parsed[1]?.[2]).toBe('line1\nline2');
    expect(parsed[2]?.[1]).toBe('3.5');
  });
});

describe('slug', () => {
  it('slugifies latin text', () => {
    expect(slugify('  Winter Jacket — Blue! ')).toBe('winter-jacket-blue');
  });
  it('falls back for non-latin', () => {
    expect(makeSlug('عطر')).toMatch(/^item-/);
  });
});

describe('pagination', () => {
  it('clamps values', () => {
    expect(parsePage('0', '9999')).toEqual({ page: 1, limit: 100, offset: 0 });
    expect(parsePage('3', '10').offset).toBe(20);
  });
});
