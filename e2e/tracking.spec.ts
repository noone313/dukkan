import { expect, test } from '@playwright/test';

test('public tracking page resolves an order by its tracking code', async ({ page, playwright }) => {
  const api = await playwright.request.newContext({ baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000' });
  const login = await api.post('/api/auth/login', {
    data: { email: 'owner@aura.dev', password: 'Merchant@1234' },
  });
  expect(login.ok()).toBeTruthy();
  const { user } = await login.json();
  const store = user.stores.find((s: { slug: string }) => s.slug === 'aura');
  const list = await (
    await api.get('/api/merchant/orders?limit=100', { headers: { 'x-store-id': store.id } })
  ).json();
  const order = [...list.items].reverse().find((o: { trackingCode?: string }) => o.trackingCode) ?? list.items[0];
  expect(order.trackingCode).toBeTruthy();

  await page.goto(`/ar/s/aura/track/${order.trackingCode}`);
  await expect(page.getByText(new RegExp(`#${order.number}`))).toBeVisible();
  await expect(page.getByText(order.trackingCode, { exact: true })).toBeVisible();
  await api.dispose();
});