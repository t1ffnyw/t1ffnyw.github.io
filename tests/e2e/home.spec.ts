import { expect, test } from '@playwright/test';

test('opening shows who this is', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Hello,\s*I'm Tiffany/);
  await expect(page.locator('.hero')).toHaveCSS('background-color', 'rgb(248, 230, 228)');
  await expect(page.getByRole('link', { name: 'GitHub' }).first()).toHaveAttribute('href', 'https://github.com/t1ffnyw');
  await expect(page.getByRole('link', { name: 'LinkedIn' }).first()).toHaveAttribute('href', 'https://www.linkedin.com/in/tiffany-wei109/');
});

test('opening survives a failed image load', async ({ page }) => {
  await page.route('**/*.{jpg,jpeg,png,webp,avif}', (r) => r.abort());
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.getByText(/I'm currently studying/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'GitHub' }).first()).toBeVisible();
});
