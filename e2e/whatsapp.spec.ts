import { expect, test } from '@playwright/test';

test('merchant can batch WhatsApp pending orders and open quick actions', async ({ page }) => {
  await page.goto('/ar/login');
  await page.locator('input[type="email"]').fill('owner@aura.dev');
  await page.locator('input[type="password"]').fill('Merchant@1234');
  await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
  await expect(page).toHaveURL(/\/ar\/dashboard/);

  await page.goto('/ar/dashboard/orders?store=aura');
  await page.getByRole('button', { name: 'إرسال لكل الطلبات المعلّقة' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('فتح في واتساب');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  const me = await (await page.request.get('/api/auth/me')).json();
  const store = me.user.stores.find((item: { slug: string }) => item.slug === 'aura');
  const list = await (
    await page.request.get('/api/merchant/orders?status=pending&limit=5', {
      headers: { 'x-store-id': store.id },
    })
  ).json();
  const order = list.items[0];
  expect(order).toBeTruthy();

  await page.goto(`/ar/dashboard/orders/${order.id}?store=aura`);
  await expect(page.getByText('واتساب سريع')).toBeVisible();
  await expect(page.getByLabel('نسخ تفاصيل الطلب كنص')).toBeVisible();
  await expect(page.locator('a[href*="wa.me"]')).toHaveCount(1);
});