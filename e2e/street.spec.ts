// FIX: E2E test for Street RTL/LTR, marquee, purchase flow, and themeOptions save/apply + API validation
import { expect, test } from '@playwright/test';
import { appearanceIsolation, auraStoreId, loginAsOwner } from './appearance';

appearanceIsolation();

test('street renders RTL/LTR, previews options, and completes product-to-cart flow', async ({ page }) => {
  await page.goto('/ar/s/aura?preview=1&theme=street');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('street-home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByTestId('street-marquee')).toHaveAttribute('data-marquee', 'on');
  await expect(page.locator('[data-testid="street-marquee"] .st-marquee')).toHaveCount(1);

  // Preview params are derived from the shared schema and apply on first render
  await page.goto('/ar/s/aura?preview=1&theme=street&gridColumns=2&badgeStyle=tag&marquee=false');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const home = page.getByTestId('street-home');
  await expect(home).toHaveAttribute('data-grid-columns', '2');
  await expect(home).toHaveAttribute('data-badge-style', 'tag');
  await expect(home).toHaveAttribute('data-marquee', 'off');
  await expect(page.getByTestId('street-marquee')).toHaveAttribute('data-marquee', 'off');
  await expect(page.locator('[data-testid="street-marquee"] .st-marquee')).toHaveCount(0);

  await page.goto('/ar/s/aura/products?preview=1&theme=street&gridColumns=2');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('street-listing')).toHaveAttribute('data-grid-columns', '2');

  await page.goto('/en/s/aura?preview=1&theme=street');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('street-home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  const list = await (await page.request.get('/api/storefront/aura/products?limit=48')).json();
  let purchasable: { slug: string } | undefined;
  for (const p of list.items as { slug: string; stock: number }[]) {
    if (p.stock <= 0) continue;
    const detail = await (await page.request.get(`/api/storefront/aura/products/${p.slug}`)).json();
    if ((detail.variants ?? []).length === 0) {
      purchasable = p;
      break;
    }
  }
  expect(purchasable, 'aura needs an in-stock product without variants').toBeTruthy();
  await page.goto(`/ar/s/aura/p/${purchasable!.slug}?preview=1&theme=street`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('street-product')).toBeVisible();
  await expect(page.locator('h1').first()).toBeVisible();

  await page.getByRole('button', { name: 'أضف إلى السلة' }).first().click();
  await expect(page.locator('[data-cart-target]').first()).toContainText(/[1-9]/, { timeout: 8000 });
});

test('merchant saves street themeOptions and storefront applies them', async ({ page }) => {
  await loginAsOwner(page);
  const storeId = await auraStoreId(page.request);

  // Security check: API rejects invalid street options and unknown keys
  for (const bad of [
    { marquee: 'yes' },
    { gridColumns: '5' },
    { badgeStyle: 'evil' },
    { hacker: true },
  ]) {
    const res = await page.request.patch('/api/merchant/settings', {
      headers: { 'x-store-id': storeId },
      data: { appearance: { themeOptions: { street: bad } } },
    });
    expect(res.status(), JSON.stringify(bad)).toBe(400);
  }

  await page.goto('/ar/dashboard/appearance?store=aura');
  await page.getByRole('button', { name: /Street/ }).click();
  await expect(page.getByTestId('street-options-card')).toBeVisible();
  await page.getByLabel('شريط الإعلان المتحرك').uncheck();
  await page.getByLabel('عدد أعمدة الشبكة').selectOption('4');
  await page.getByLabel('شكل الملصق').selectOption('tag');
  const savePromise = page.waitForResponse(
    (res) => res.url().includes('/api/merchant/settings') && res.request().method() === 'PATCH',
  );
  await page.getByRole('button', { name: 'حفظ' }).click();
  const saveRes = await savePromise;
  expect(saveRes.ok(), `${saveRes.status()}: ${await saveRes.text()}`).toBeTruthy();

  // Home: marquee off, 4 columns, tag badges
  await page.goto('/ar/s/aura');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const home = page.getByTestId('street-home');
  await expect(home).toHaveAttribute('data-grid-columns', '4');
  await expect(home).toHaveAttribute('data-badge-style', 'tag');
  await expect(home).toHaveAttribute('data-marquee', 'off');
  await expect(page.getByTestId('street-marquee')).toHaveAttribute('data-marquee', 'off');
  await expect(page.locator('[data-testid="street-marquee"] .st-marquee')).toHaveCount(0);
  await expect(page.locator('[data-testid="product-card"][data-badge-style="tag"]').first()).toBeVisible();

  // Listing: 4 columns actually rendered on desktop
  await page.goto('/ar/s/aura/products');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('street-listing')).toHaveAttribute('data-grid-columns', '4');
  const cols = await page
    .getByTestId('street-grid')
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length);
  expect(cols).toBe(4);
});
