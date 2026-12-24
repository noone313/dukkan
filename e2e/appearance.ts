// FIX: shared isolation for specs that mutate aura's appearance/themeOptions.
// Each spec snapshots the original settings in beforeAll and restores them in afterAll.
// A lock file makes these specs run one at a time across workers, while other specs stay parallel.
import { expect, test, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { THEME_OPTION_SCHEMAS, themeOptionDefaults, type ThemeId } from '../packages/shared/src/themes/registry';

export const OWNER_EMAIL = 'owner@aura.dev';
export const OWNER_PASSWORD = 'Merchant@1234';
const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:3000';
const LOCK_PATH = path.join(os.tmpdir(), 'dukkan-e2e-appearance.lock');
const AUTH_PATH = path.join(os.tmpdir(), 'dukkan-e2e-owner-auth.json');
const AUTH_LOCK_PATH = path.join(os.tmpdir(), 'dukkan-e2e-owner-auth.lock');
// Refresh well before the 15-minute access token expires so a cached session never dies mid-spec.
const AUTH_TTL_MS = 5 * 60_000;

interface CachedAuth {
  at: number;
  cookies: Awaited<ReturnType<BrowserContext['cookies']>>;
}

function readAuth(): CachedAuth | null {
  try {
    const data = JSON.parse(fs.readFileSync(AUTH_PATH, 'utf8')) as CachedAuth;
    return Array.isArray(data.cookies) ? data : null;
  } catch {
    return null;
  }
}

function writeAuth(auth: CachedAuth) {
  try {
    fs.writeFileSync(AUTH_PATH, JSON.stringify(auth));
  } catch {
    /* cache is optional */
  }
}

// Derived from the shared schema registry so a new theme needs no edit here.
const THEME_OPTION_DEFAULTS: Record<string, Record<string, unknown>> = Object.fromEntries(
  (Object.keys(THEME_OPTION_SCHEMAS) as ThemeId[]).map((id) => [id, themeOptionDefaults(id)]),
);

const APPEARANCE_KEYS = [
  'theme',
  'themeOptions',
  'primaryColor',
  'accentColor',
  'radiusStyle',
  'motionLevel',
  'fontAr',
  'fontEn',
  'logoUrl',
  'heroTitleAr',
  'heroTitleEn',
  'heroSubtitleAr',
  'heroSubtitleEn',
  'heroImageUrl',
  'announcementAr',
  'announcementEn',
  'sectionsOrder',
  'hiddenSections',
  'whatsappTemplates',
  'webhookUrl',
  'metaTitleAr',
  'metaTitleEn',
] as const;

// Serialize cache refresh across workers so a cold/expired cache produces one login, not N.
async function withAuthLock<T>(fn: () => Promise<T>): Promise<T> {
  const deadline = Date.now() + 45_000;
  for (;;) {
    try {
      const fd = fs.openSync(AUTH_LOCK_PATH, 'wx');
      fs.writeSync(fd, String(process.pid));
      fs.closeSync(fd);
      try {
        return await fn();
      } finally {
        try {
          fs.unlinkSync(AUTH_LOCK_PATH);
        } catch {
          /* already gone */
        }
      }
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err;
      try {
        if (Date.now() - fs.statSync(AUTH_LOCK_PATH).mtimeMs > 30_000) fs.unlinkSync(AUTH_LOCK_PATH);
      } catch {
        /* lock vanished, retry */
      }
      if (Date.now() > deadline) throw new Error('Timed out waiting for auth cache lock');
      await new Promise((r) => setTimeout(r, 150));
    }
  }
}

// Login via the API and cache the session cookies across specs/workers.
// The API allows 10 logins per minute per IP, so repeated UI logins under parallel workers hit 429.
export async function authenticate(context: BrowserContext) {
  const tryCached = async () => {
    const cached = readAuth();
    if (!cached || Date.now() - cached.at >= AUTH_TTL_MS) return false;
    await context.addCookies(cached.cookies);
    const me = await context.request.get('/api/auth/me');
    return me.ok();
  };
  if (await tryCached()) return;
  await withAuthLock(async () => {
    if (await tryCached()) return;
    let res = await context.request.post('/api/auth/login', {
      data: { email: OWNER_EMAIL, password: OWNER_PASSWORD },
    });
    if (res.status() === 429) {
      await new Promise((r) => setTimeout(r, 61_000));
      res = await context.request.post('/api/auth/login', {
        data: { email: OWNER_EMAIL, password: OWNER_PASSWORD },
      });
    }
    expect(res.ok(), `owner login failed: ${res.status()} ${await res.text()}`).toBeTruthy();
    writeAuth({ at: Date.now(), cookies: await context.cookies() });
  });
}

export async function loginAsOwner(page: Page) {
  await authenticate(page.context());
}

export async function auraStoreId(request: APIRequestContext): Promise<string> {
  const me = await (await request.get('/api/auth/me')).json();
  const store = me.user?.stores?.find((s: { slug: string }) => s.slug === 'aura');
  expect(store, 'seed store aura must exist for owner@aura.dev').toBeTruthy();
  return store.id as string;
}

// Pick the highest-stock simple (no variants) product so specs running in parallel cannot
// drain it or land on a product whose default variant is sold out.
export async function pickPurchasableProduct(
  request: APIRequestContext,
  options: { requireImage?: boolean } = {},
): Promise<{ slug: string; stock: number }> {
  const list = await (await request.get('/api/storefront/aura/products?limit=48')).json();
  let best: { slug: string; stock: number } | undefined;
  for (const p of list.items as { slug: string; stock: number; images?: string[] }[]) {
    if (p.stock <= 0) continue;
    if (/^(abandoned|e2e|cod-settlement|test)-/.test(p.slug)) continue;
    if (options.requireImage && !p.images?.length) continue;
    if (best && p.stock <= best.stock) continue;
    const detail = await (await request.get(`/api/storefront/aura/products/${p.slug}`)).json();
    if ((detail.variants ?? []).length === 0) best = { slug: p.slug, stock: p.stock };
  }
  expect(best, 'aura needs an in-stock product without variants').toBeTruthy();
  return best!;
}

// Click add-to-cart and wait for the cart POST before asserting the header badge,
// so the assertion never races the request/revalidation.
export async function addToCart(page: Page, buttonName = 'أضف إلى السلة') {
  const response = page.waitForResponse(
    (res) => res.url().includes('/cart/items') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: buttonName }).first().click();
  expect((await response).status()).toBe(201);
  await expect(page.locator('[data-cart-target]').first()).toContainText(/[1-9]/, { timeout: 10_000 });
}

async function snapshotAppearance(request: APIRequestContext, storeId: string) {
  const res = await request.get('/api/merchant/settings', { headers: { 'x-store-id': storeId } });
  expect(res.ok(), `GET settings failed: ${res.status()}`).toBeTruthy();
  const body = (await res.json()) as { settings: Record<string, unknown> };
  const out: Record<string, unknown> = {};
  for (const key of APPEARANCE_KEYS) {
    if (body.settings[key] !== undefined && body.settings[key] !== null) out[key] = body.settings[key];
  }
  return out;
}

export async function acquireAppearanceLock(): Promise<() => Promise<void>> {
  // Theme specs serialize on this lock; scale the queue deadline with the number of themes
  // instead of a fixed number so a full THEME_IDS run never times out waiting for the lock.
  const themeCount = Object.keys(THEME_OPTION_SCHEMAS).length;
  const deadline = Date.now() + 8_000 + themeCount * 20_000;
  for (;;) {
    try {
      const fd = fs.openSync(LOCK_PATH, 'wx');
      fs.writeSync(fd, String(process.pid));
      fs.closeSync(fd);
      return async () => {
        try {
          fs.unlinkSync(LOCK_PATH);
        } catch {
          /* already gone */
        }
      };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err;
      try {
        // Stale lock from a crashed run
        if (Date.now() - fs.statSync(LOCK_PATH).mtimeMs > 120_000) {
          fs.unlinkSync(LOCK_PATH);
          continue;
        }
      } catch {
        /* lock vanished, retry */
      }
      if (Date.now() > deadline) throw new Error('Timed out waiting for appearance test lock');
      await new Promise((r) => setTimeout(r, 250));
    }
  }
}

/**
 * Call once at the top of a spec file that changes aura's appearance.
 * Serializes the file's tests and wraps the whole file in lock + snapshot/restore.
 */
export function appearanceIsolation() {
  test.describe.configure({ mode: 'serial' });
  let release: (() => Promise<void>) | null = null;
  let context: BrowserContext | null = null;
  let storeId = '';
  let snapshot: Record<string, unknown> | null = null;

  test.beforeAll(async ({ browser }) => {
    // Every theme spec queues on this lock, so the hook must outlast the whole queue.
    const themeCount = Object.keys(THEME_OPTION_SCHEMAS).length;
    test.setTimeout(Math.max(180_000, themeCount * 25_000));
    release = await acquireAppearanceLock();
    context = await browser.newContext({ baseURL: BASE_URL });
    await authenticate(context);
    storeId = await auraStoreId(context.request);
    snapshot = await snapshotAppearance(context.request, storeId);
  });

  test.afterAll(async () => {
    try {
      if (context && storeId && snapshot) {
        // Re-authenticate in case the access token expired while the file waited on the lock.
        await authenticate(context);
        // The API merges themeOptions per theme, so restoring the snapshot alone would keep
        // options a test wrote for a theme that was absent from the snapshot. Reset every theme
        // to its snapshot value or to schema defaults.
        const originalOptions = (snapshot.themeOptions ?? {}) as Record<string, unknown>;
        const themeOptions: Record<string, unknown> = {};
        for (const [themeId, defaults] of Object.entries(THEME_OPTION_DEFAULTS)) {
          themeOptions[themeId] = originalOptions[themeId] ?? defaults;
        }
        const res = await context.request.patch('/api/merchant/settings', {
          headers: { 'x-store-id': storeId },
          data: { appearance: { ...snapshot, themeOptions } },
        });
        expect(res.ok(), `restore settings failed: ${res.status()} ${await res.text()}`).toBeTruthy();
      }
    } finally {
      await context?.close();
      if (release) await release();
    }
  });
}
