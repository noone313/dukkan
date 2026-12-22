// FIX: E2E test for Food RTL/LTR, themeOptions preview, purchase flow, and save/apply + API validation
import { expect, test } from '@playwright/test';
import { appearanceIsolation, auraStoreId, loginAsOwner } from './appearance';

appearanceIsolation();

test('food renders RTL/LTR, previews options, and completes product-to-cart flow', async ({ page }) => {
  await page.goto('/ar/s/aura?preview=1&theme=food');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const home = page.getByTestId('food-home');
  await expect(home).toBeVisible();
  await expect(home).toHaveAttribute('data-menu-layout', 'grid');
  await expect(home).toHaveAttribute('data-price-style', 'badge');
  await expect(home).toHaveAttribute('data-show-category-tabs', 'true');
  await expect(page.getByTestId('food-category-tabs')).toBeVisible();
  await expect(page.locator('[data-testid="food-price-badge"]').first()).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  // Preview params are derived from the shared schema and apply on first render
  await page.goto('/ar/s/aura?preview=1&theme=food&menuLayout=list&showCategoryTabs=false&priceStyle=inline');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(home).toHaveAttribute('data-menu-layout', 'list');
  await expect(home).toHaveAttribute('data-price-style', 'inline');
  await expect(home).toHaveAttribute('data-show-category-tabs', 'false');
  await expect(page.getByTestId('food-category-tabs')).toHaveCount(0);
  await expect(page.locator('[data-testid="food-price-inline"]').first()).toBeVisible();

  await page.goto('/ar/s/aura/products?preview=1&theme=food&menuLayout=list&showCategoryTabs=false');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const listing = page.getByTestId('food-listing');
  await expect(listing).toHaveAttribute('data-menu-layout', 'list');
  await expect(page.getByTestId('food-category-tabs')).toHaveCount(0);
  const cols = await page
    .getByTestId('food-grid')
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length);
  expect(cols).toBe(1);

  await page.goto('/en/s/aura?preview=1&theme=food');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('food-home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  const list = await (await page.request.get('/api/storefront/aura/products?limit=48')).json();
  // Pick the highest-stock simple product so parallel specs draining stock cannot make this flaky.
  let purchasable: { slug: string; stock: number } | undefined;
  for (const p of list.items as { slug: string; stock: number }[]) {
    if (p.stock <= 0) continue;
    if (purchasable && p.stock <= purchasable.stock) continue;
    const detail = await (await page.request.get(`/api/storefront/aura/products/${p.slug}`)).json();
    if ((detail.variants ?? []).length === 0) purchasable = p;
  }
  expect(purchasable, 'aura needs an in-stock product without variants').toBeTruthy();
  await page.goto(`/ar/s/aura/p/${purchasable!.slug}?preview=1&theme=food`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const product = page.getByTestId('food-product');
  await expect(product).toBeVisible();
  await expect(product).toHaveAttribute('data-price-style', 'badge');
  await expect(page.locator('h1').first()).toBeVisible();

  const addResponse = page.waitForResponse(
    (res) => res.url().includes('/cart/items') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'أضف إلى السلة' }).first().click();
  expect((await addResponse).status()).toBe(201);
  await expect(page.locator('[data-cart-target]').first()).toContainText(/[1-9]/, { timeout: 10_000 });
});

test('merchant saves food themeOptions and storefront applies them', async ({ page }) => {
  await loginAsOwner(page);
  const storeId = await auraStoreId(page.request);

  // Security check: API rejects invalid food options and unknown keys
  for (const bad of [
    { menuLayout: 'evil' },
    { showCategoryTabs: 'yes' },
    { priceStyle: 'huge' },
    { hacker: true },
  ]) {
    const res = await page.request.patch('/api/merchant/settings', {
      headers: { 'x-store-id': storeId },
      data: { appearance: { themeOptions: { food: bad } } },
    });
    expect(res.status(), JSON.stringify(bad)).toBe(400);
  }

  await page.goto('/ar/dashboard/appearance?store=aura');
  await page.getByRole('button', { name: /Food/ }).click();
  await expect(page.getByTestId('food-options-card')).toBeVisible();
  await page.getByLabel('شكل قائمة الطعام').selectOption('list');
  await page.getByLabel('إظهار تبويبات الأقسام').uncheck();
  await page.getByLabel('شكل عرض السعر').selectOption('inline');
  const savePromise = page.waitForResponse(
    (res) => res.url().includes('/api/merchant/settings') && res.request().method() === 'PATCH',
  );
  await page.getByRole('button', { name: 'حفظ' }).click();
  const saveRes = await savePromise;
  expect(saveRes.ok(), `${saveRes.status()}: ${await saveRes.text()}`).toBeTruthy();

  await page.goto('/ar/s/aura');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const home = page.getByTestId('food-home');
  await expect(home).toHaveAttribute('data-menu-layout', 'list');
  await expect(home).toHaveAttribute('data-show-category-tabs', 'false');
  await expect(home).toHaveAttribute('data-price-style', 'inline');
  await expect(page.getByTestId('food-category-tabs')).toHaveCount(0);
  await expect(page.locator('[data-testid="food-price-inline"]').first()).toBeVisible();

  await page.goto('/ar/s/aura/products');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const listing = page.getByTestId('food-listing');
  await expect(listing).toHaveAttribute('data-menu-layout', 'list');
  await expect(listing).toHaveAttribute('data-price-style', 'inline');
  const cols = await page
    .getByTestId('food-grid')
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length);
  expect(cols).toBe(1);
});
