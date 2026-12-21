import { expect, test } from '@playwright/test';
import { appearanceIsolation, auraStoreId, loginAsOwner } from './appearance';

appearanceIsolation();

test('bazaar renders RTL/LTR, fits 390px and completes product-to-cart', async ({ page }) => {
  await page.goto('/ar/s/aura?preview=1&theme=bazaar');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('bazaar-home')).toBeVisible();
  await expect(page.locator('[data-testid="hero"]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  await page.goto('/en/s/aura?preview=1&theme=bazaar');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('bazaar-home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ar/s/aura?preview=1&theme=bazaar');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);

  await page.goto('/ar/s/aura/products?preview=1&theme=bazaar');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('bazaar-listing')).toBeVisible();

  const list = await (await page.request.get('/api/storefront/aura/products?limit=48')).json();
  const purchasable = (list.items as { slug: string; stock: number }[]).find((item) => item.stock > 0);
  expect(purchasable, 'aura needs at least one in-stock product').toBeTruthy();
  await page.goto(`/ar/s/aura/p/${purchasable!.slug}?preview=1&theme=bazaar`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('bazaar-product')).toBeVisible();

  const add = page.getByRole('button', { name: 'أضف إلى السلة' }).first();
  const variants = page.locator('fieldset button[aria-pressed]');
  for (let index = 0; index < (await variants.count()); index += 1) {
    await variants.nth(index).click();
    if (await add.isEnabled()) break;
  }
  expect(await add.isEnabled()).toBeTruthy();
  await add.click();
  await expect(page.locator('[data-cart-target]').first()).toContainText(/[1-9]/, { timeout: 8000 });
});

test('merchant saves bazaar themeOptions and storefront applies them', async ({ page }) => {
  await loginAsOwner(page);
  const storeId = await auraStoreId(page.request);

  for (const bad of [
    { gridColumns: '1' },
    { cardStyle: 'evil' },
    { headerTone: 'dark' },
    { showFilters: 'yes' },
    { hacker: true },
  ]) {
    const res = await page.request.patch('/api/merchant/settings', {
      headers: { 'x-store-id': storeId },
      data: { appearance: { themeOptions: { bazaar: bad } } },
    });
    expect(res.status(), JSON.stringify(bad)).toBe(400);
  }

  await page.goto('/ar/dashboard/appearance?store=aura');
  await page.getByRole('button', { name: /Bazaar/ }).click();
  await expect(page.getByTestId('bazaar-options-card')).toBeVisible();
  await page.getByLabel('عدد أعمدة الشبكة').selectOption('2');
  await page.getByLabel('إظهار شريط الفلاتر').uncheck();
  await page.getByLabel('شكل بطاقة المنتج').selectOption('outline');
  await page.getByLabel('لون الترويسة').selectOption('light');
  const savePromise = page.waitForResponse(
    (res) => res.url().includes('/api/merchant/settings') && res.request().method() === 'PATCH',
  );
  await page.getByRole('button', { name: 'حفظ' }).click();
  const saveRes = await savePromise;
  expect(saveRes.ok(), `${saveRes.status()}: ${await saveRes.text()}`).toBeTruthy();

  await page.goto('/ar/s/aura');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const home = page.getByTestId('bazaar-home');
  await expect(home).toHaveAttribute('data-grid-columns', '2');
  await expect(home).toHaveAttribute('data-card-style', 'outline');
  await expect(home).toHaveAttribute('data-header-tone', 'light');
  await expect(page.getByTestId('bazaar-header')).toHaveAttribute('data-header-tone', 'light');
  await expect(page.locator('[data-testid="product-card"][data-card-style="outline"]').first()).toBeVisible();

  await page.goto('/ar/s/aura/products');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const listing = page.getByTestId('bazaar-listing');
  await expect(listing).toHaveAttribute('data-show-filters', 'false');
  await expect(page.getByTestId('bazaar-sidebar')).toHaveCount(0);
});
