import fs from 'node:fs';
import path from 'node:path';
import { chromium, type Browser, type Page } from '@playwright/test';

const WEB = 'http://localhost:3000';
const LOCALE = 'ar';
const OUT = path.resolve('apps/web/public/marketing');

const THEMES = [
  'meridian',
  'gallery',
  'market',
  'journal',
  'boutique',
  'minimal',
  'food',
  'souq',
];

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const OG = { width: 1200, height: 630 };

function file(name: string) {
  return path.join(OUT, name);
}

async function ensureDir() {
  fs.mkdirSync(OUT, { recursive: true });
}

async function screenshot(page: Page, name: string, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport);
  await page.screenshot({ path: file(name), fullPage: false });
  console.log(`✔ ${name} (${viewport.width}x${viewport.height})`);
}

async function gotoStore(page: Page, slug: string, theme: string) {
  const url = `${WEB}/${LOCALE}/s/${encodeURIComponent(slug)}?preview=1&theme=${theme}`;
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
}

export async function main() {
  ensureDir();
  const browser: Browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const context = await browser.newContext({ locale: 'ar-AR', timezoneId: 'Asia/Baghdad' });
  const page = await context.newPage();

  // --- Merchant login (API first, then UI fallback) for dashboard screenshots ---
  let dashboardOk = false;
  try {
    const req = (context as any).request;
    if (req) {
      const resp = await req.post(`${WEB}/api/auth/login`, {
        data: { email: 'owner@aura.dev', password: 'Merchant@1234' },
      });
      dashboardOk = resp.ok();
      if (dashboardOk) console.log('✔ API merchant login OK');
    }
  } catch {
    /* fall through to UI login */
  }
  if (!dashboardOk) {
    try {
      await page.goto(`${WEB}/${LOCALE}/login`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);
      await page.fill('input[type="email"]', 'owner@aura.dev');
      await page.fill('input[type="password"]', 'Merchant@1234');
      await page.click('button[type="submit"]');
      await page.waitForURL(`**/${LOCALE}/dashboard`, { timeout: 15000 }).catch(() => {});
      dashboardOk = page.url().includes(`/${LOCALE}/dashboard`);
      if (dashboardOk) console.log('✔ UI merchant login OK');
    } catch (e) {
      console.log('✖ Merchant login failed — dashboard captures skipped:', (e as Error).message);
    }
  }

  // --- Store homepage: desktop + mobile for each theme ---
  for (const theme of THEMES) {
    await gotoStore(page, 'aura', theme);
    await screenshot(page, `store-aura-${theme}-desktop.png`, DESKTOP);
    await screenshot(page, `store-aura-${theme}-mobile.png`, MOBILE);
  }

  // --- Product page for a couple themes ---
  for (const theme of ['meridian', 'boutique']) {
    await gotoStore(page, 'aura', theme);
    await page.goto(`${WEB}/${LOCALE}/s/aura/p/demo-product`, {
      waitUntil: 'networkidle',
    });
    await page.waitForTimeout(500);
    await screenshot(page, `store-aura-product-${theme}-desktop.png`, DESKTOP);
    await screenshot(page, `store-aura-product-${theme}-mobile.png`, MOBILE);
  }

  // --- Dashboard screenshots ---
  if (dashboardOk) {
    const dashPages: [string, string][] = [
      ['dashboard-orders', `${WEB}/${LOCALE}/dashboard/orders`],
      ['dashboard-products', `${WEB}/${LOCALE}/dashboard/products`],
      ['dashboard-appearance', `${WEB}/${LOCALE}/dashboard/appearance`],
      ['dashboard-cod', `${WEB}/${LOCALE}/dashboard/cod-settlement`],
      ['dashboard-abandoned', `${WEB}/${LOCALE}/dashboard/abandoned-carts`],
    ];
    for (const [name, url] of dashPages) {
      try {
        await page.goto(url, { waitUntil: 'networkidle' });
        await page.waitForTimeout(600);
        await screenshot(page, `${name}-desktop.png`, DESKTOP);
        await screenshot(page, `${name}-mobile.png`, MOBILE);
      } catch (e) {
        console.log(`✖ ${name} failed:`, (e as Error).message);
      }
    }
  }

  // --- OG image: store desktop at 1200x630 ---
  await gotoStore(page, 'aura', 'meridian');
  await screenshot(page, 'og-1200x630.png', OG);

  await browser.close();
  console.log('\n✅ Captures written to', OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
