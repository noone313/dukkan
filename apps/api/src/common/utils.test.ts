import { describe, expect, it } from 'vitest';
import {
  buildCategoryTree,
  canManageSettings,
  isOwner,
  money,
  nestedCategoryIds,
  newToken,
  num,
  parseBool,
  roleLabel,
  sha256,
  webhookSignature,
  type CategoryRow,
} from './utils';

const row = (id: string, parentId: string | null, slug: string): CategoryRow => ({
  id,
  parentId,
  slug,
  nameAr: slug,
  nameEn: slug,
  imageUrl: null,
  sortOrder: 0,
});

describe('money', () => {
  it('rounds to two decimals', () => {
    expect(money(10.005)).toBe('10.01');
    expect(money(0.1 + 0.2)).toBe('0.30');
    expect(money(2)).toBe('2.00');
  });
});

describe('num', () => {
  it('parses drizzle string numerics', () => {
    expect(num('12.50')).toBe(12.5);
    expect(num(7)).toBe(7);
  });

  it('falls back to zero on null/invalid', () => {
    expect(num(null)).toBe(0);
    expect(num(undefined)).toBe(0);
    expect(num('abc')).toBe(0);
  });
});

describe('tokens and hashing', () => {
  it('sha256 matches the known vector', () => {
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('newToken returns hex of expected length', () => {
    const token = newToken(12);
    expect(token).toMatch(/^[0-9a-f]{24}$/);
    expect(newToken(12)).not.toBe(token);
  });

  it('webhookSignature matches RFC 4231 test case 2', () => {
    expect(webhookSignature('Jefe', 'what do ya want for nothing?')).toBe(
      '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
    );
  });
});

describe('roles', () => {
  it('owner and super admin pass owner checks', () => {
    expect(isOwner('merchant_owner')).toBe(true);
    expect(isOwner('super_admin')).toBe(true);
    expect(isOwner('merchant_staff')).toBe(false);
    expect(isOwner(undefined)).toBe(false);
  });

  it('settings are owner-only', () => {
    expect(canManageSettings('merchant_owner')).toBe(true);
    expect(canManageSettings('merchant_staff')).toBe(false);
  });

  it('labels non-owner roles as staff', () => {
    expect(roleLabel('merchant_owner')).toBe('merchant_owner');
    expect(roleLabel('merchant_staff')).toBe('merchant_staff');
    expect(roleLabel('super_admin')).toBe('merchant_staff');
  });
});

describe('category tree', () => {
  const rows = [row('1', null, 'root'), row('2', '1', 'child'), row('3', '2', 'grandchild'), row('4', null, 'other')];

  it('nests children under parents', () => {
    const tree = buildCategoryTree(rows);
    expect(tree.map((n) => n.slug)).toEqual(['root', 'other']);
    expect(tree[0]!.children[0]!.slug).toBe('child');
    expect(tree[0]!.children[0]!.children[0]!.slug).toBe('grandchild');
  });

  it('collects the whole subtree of a slug', () => {
    const tree = buildCategoryTree(rows);
    expect(nestedCategoryIds(tree, 'root')).toEqual(['1', '2', '3']);
    expect(nestedCategoryIds(tree, 'grandchild')).toEqual(['3']);
    expect(nestedCategoryIds(tree, 'missing')).toBeNull();
  });
});

describe('parseBool', () => {
  it('accepts common truthy forms only', () => {
    for (const v of [true, 'true', 1, '1']) expect(parseBool(v)).toBe(true);
    for (const v of [false, 'false', 0, '0', null, undefined, 'yes']) expect(parseBool(v)).toBe(false);
  });
});
