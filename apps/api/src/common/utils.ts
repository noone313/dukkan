import { createHash, createHmac, randomBytes } from 'node:crypto';
import { PLANS, type MemberRole } from '@dukkan/config';

export function newToken(bytes = 32): string {
  return randomBytes(bytes).toString('hex');
}

export function generateTrackingCode(): string {
  return randomBytes(8).toString('hex').toUpperCase();
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function webhookSignature(secret: string, body: string): string {
  return createHmac('sha256', secret).update(body).digest('hex');
}

export function money(n: number): string {
  return (Math.round(n * 100) / 100).toFixed(2);
}

export function num(v: string | number | null | undefined): number {
  if (v === null || v === undefined) return 0;
  const n = typeof v === 'number' ? v : parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

export function planLimits(plan: 'free' | 'pro') {
  return PLANS[plan];
}

export function isOwner(role: string | undefined): boolean {
  return role === 'merchant_owner' || role === 'super_admin';
}

export function canManageSettings(role: string | undefined): boolean {
  return isOwner(role);
}

export interface CategoryRow {
  id: string;
  parentId: string | null;
  slug: string;
  nameAr: string;
  nameEn: string;
  imageUrl: string | null;
  sortOrder: number;
}

export interface CategoryNode {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  imageUrl: string | null;
  children: CategoryNode[];
}

export function buildCategoryTree(rows: CategoryRow[]): CategoryNode[] {
  const byId = new Map<string, CategoryNode>();
  for (const row of rows) {
    byId.set(row.id, {
      id: row.id,
      slug: row.slug,
      nameAr: row.nameAr,
      nameEn: row.nameEn,
      imageUrl: row.imageUrl,
      children: [],
    });
  }
  const roots: CategoryNode[] = [];
  for (const row of rows) {
    const node = byId.get(row.id)!;
    if (row.parentId && byId.has(row.parentId)) {
      byId.get(row.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

export function nestedCategoryIds(tree: CategoryNode[], slug: string): string[] | null {
  const find = (nodes: CategoryNode[]): CategoryNode | null => {
    for (const n of nodes) {
      if (n.slug === slug) return n;
      const child = find(n.children);
      if (child) return child;
    }
    return null;
  };
  const node = find(tree);
  if (!node) return null;
  const ids: string[] = [];
  const walk = (n: CategoryNode) => {
    ids.push(n.id);
    n.children.forEach(walk);
  };
  walk(node);
  return ids;
}

export function parseBool(v: unknown): boolean {
  return v === true || v === 'true' || v === 1 || v === '1';
}

export function roleLabel(role: MemberRole | string): string {
  return role === 'merchant_owner' ? 'merchant_owner' : 'merchant_staff';
}

/**
 * Public storefront base URL, honoring the tenancy mode:
 * - path mode (default):  https://shop.example.com/ar/s/aura
 * - subdomain mode:       https://aura.shop.example.com
 */
export function storeBaseUrl(webUrl: string, slug: string, locale: string, subdomains: boolean): string {
  const trimmed = webUrl.replace(/\/$/, '');
  if (subdomains) {
    try {
      const u = new URL(trimmed);
      u.hostname = `${slug}.${u.hostname}`;
      return u.toString().replace(/\/$/, '');
    } catch {
      /* fall through to path mode */
    }
  }
  return `${trimmed}/${locale}/s/${slug}`;
}
