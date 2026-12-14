// Generates the theme review matrix under docs/screenshots/.
// Usage: node scripts/screenshots.mjs [--only=atelier] [--locale=ar]
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3000';
const THEMES = [
  { id: 'atelier', store: 'aura', preview: false, product: 'cambodian-oud', category: 'perfumes' },
  { id: 'linen', store: 'sahara', preview: false, product: 'small-rug', category: 'decor' },
  { id: 'obsidian', store: 'maison', preview: false, product: 'heritage-watch', category: 'leather' },
  { id: 'meridian', store: 'aura', preview: true, product: 'cambodian-oud', category: 'perfumes' },
];
const PREVIEW_QS = '&color=%231d3557&accent=%239c7c46&fontAr=plex&fontEn=manrope';
const DEVICES = [
  { id: 'desktop', viewport: { width: 1440, height: 950 }, mobile: false },
  { id: 'mobile', viewport: { width: 390, height: 844 }, mobile: true },
];
const PAGES = ['home', 'category', 'product', 'cart', 'checkout'];

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const only = args.only;
const onlyLocale = args.locale;

await mkdir('docs/screenshots', { recursive: true });
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'chrome' });

for (const theme of THEMES) {
  if (only && theme.id !== only) continue;
  for (const locale of ['ar', 'en']) {
    if (onlyLocale && locale !== onlyLocale) continue;
    for (const device of DEVICES) {
      const context = await browser.newContext({
        viewport: device.viewport,
        locale: locale === 'ar' ? 'ar-IQ' : 'en-US',
        isMobile: device.mobile,
        deviceScaleFactor: device.mobile ? 2 : 1,
      });
      const page = await context.newPage();
      const errors = [];
      page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
      page.on('pageerror', (err) => errors.push(String(err)));

      const qs = theme.preview ? `?preview=1&theme=${theme.id}${PREVIEW_QS}` : '';
      const base = `/${locale}/s/${theme.store}`;
      const home = `${base}${qs}`;

      // Seed a cart line through the API so cart/checkout screenshots are meaningful.
      await page.goto(`${BASE}${home}`, { waitUntil: 'load' });
      const api = page.request;
      const products = await api.get(`${BASE}/api/storefront/${theme.store}/products?limit=1`);
      if (products.ok()) {
        const body = await products.json();
        const item = body.items?.[0];
        if (item) {
          const added = await api.post(`${BASE}/api/storefront/${theme.store}/cart/items`, {
            data: { productId: item.id, qty: 1 },
          });
          if (!added.ok()) console.log(`  ⚠ cart seed failed: ${added.status()} ${await added.text()}`);
          const cart = await api.get(`${BASE}/api/storefront/${theme.store}/cart`);
          const count = cart.ok() ? (await cart.json()).count : -1;
          if (count < 1) console.log(`  ⚠ cart not seeded (count=${count})`);
        }
      }

      const targets = {
        home,
        category: `${base}/c/${theme.category}${qs}`,
        product: `${base}/p/${theme.product}${qs}`,
        cart: `${base}/cart${qs}`,
        checkout: `${base}/checkout${qs}`,
      };
      for (const pageName of PAGES) {
        const url = targets[pageName];
        await page.goto(`${BASE}${url}`, { waitUntil: 'load' });
        await page.locator('.storefront').waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
        await page.waitForTimeout(650);
        await page.evaluate(async () => {
          const step = Math.round(window.innerHeight * 0.8);
          for (let y = 0; y < document.body.scrollHeight; y += step) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 90));
          }
          window.scrollTo(0, 0);
        });
        await page.waitForTimeout(900);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (overflow > 2) errors.push(`horizontal-overflow:${pageName}:${overflow}px`);
        await page.screenshot({
          path: `docs/screenshots/${theme.id}-${locale}-${pageName}-${device.id}.png`,
          fullPage: true,
        });
        console.log(`✓ ${theme.id}/${locale}/${device.id}/${pageName}${errors.length ? ` (${errors.length} issues)` : ''}`);
      }
      if (errors.length) {
        console.log(`  ⚠ ${theme.id}/${locale}/${device.id}: ${errors.slice(0, 4).join(' | ')}`);
      }
      await context.close();
    }
  }
}

await browser.close();
console.log('Screenshots written to docs/screenshots/');
