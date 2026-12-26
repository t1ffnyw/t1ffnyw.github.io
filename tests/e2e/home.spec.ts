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

test('shows filled sections only, newest first', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Projects', 'Personal']);
  await expect(page.locator('#projects h3')).toHaveText(['Full story', 'Short', 'Two links']);
  await expect(page.getByText('Hidden draft')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('2026');
});

test('names go to the right place', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Full story' })).toHaveAttribute('href', '/projects/full-story/');
  await expect(page.getByRole('link', { name: 'Short' })).toHaveAttribute('href', /^https:/);
});

test('one main area, with the footer links outside it', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.locator('main footer')).toHaveCount(0);
  await expect(page.getByRole('contentinfo').getByRole('navigation', { name: 'Footer links' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Profiles' })).toBeVisible();
});

test('personal entries show their label, projects have none', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#personal li').first()).toContainText('café');
  await expect(page.locator('#projects .label')).toHaveCount(0);
});

test('a photo links to the page without being announced or focused twice', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'A made-up cafe' })).toHaveCount(1);
  const thumb = page.locator('#personal li', { hasText: 'A made-up cafe' }).locator('a:has(img)');
  await expect(thumb).toHaveAttribute('href', '/personal/cafe/');
  await expect(thumb).toHaveAttribute('tabindex', '-1');
  await expect(thumb).toHaveAttribute('aria-hidden', 'true');
  await expect(thumb.locator('img')).toHaveCSS('width', '112px');
  await expect(thumb.locator('img')).toHaveCSS('height', '112px');
});

test('an extra code link says which entry it belongs to', async ({ page }) => {
  await page.goto('/');
  const link = page.locator('#projects').getByRole('link', { name: /^Code\b.*Two links/ });
  await expect(link).toHaveText('Code');
  await expect(link).toHaveAttribute('href', 'https://example.com/two-code');
});
