import { expect, test } from '@playwright/test';

test('entry page has the story, links, and a way back', async ({ page }) => {
  await page.goto('/projects/full-story/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Full story');
  await expect(page.getByRole('link', { name: 'See it live' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Code' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to Projects' }).click();
  await expect(page).toHaveURL(/\/#projects$/);
});

test('photos have descriptions', async ({ page }) => {
  await page.goto('/personal/cafe/');
  await expect(page.locator('article img').first()).toHaveAttribute('alt', /.+/);
});

test('a photo can be kept to the main page', async ({ page }) => {
  await page.goto('/personal/small-photo/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Small photo only');
  await expect(page.locator('article img')).toHaveCount(0);
  await page.goto('/');
  await expect(page.locator('#personal a[href="/personal/small-photo/"] img')).toHaveCount(1);
});

test('no page for short entries or drafts', async ({ page }) => {
  for (const p of ['/projects/short/', '/projects/hidden/'])
    expect((await page.goto(p))!.status()).toBe(404);
});

test('entry page is titled and described after the entry', async ({ page }) => {
  await page.goto('/projects/full-story/');
  await expect(page).toHaveTitle('Full story · Tiffany');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    'A made-up project with everything filled in.',
  );
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.locator('main footer')).toHaveCount(0);
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'GitHub' })).toBeVisible();
});

test('links are underlined, not marked by color alone', async ({ page }) => {
  await page.goto('/projects/full-story/');
  await expect(page.getByRole('link', { name: 'See it live' })).toHaveCSS('text-decoration-line', 'underline');
});

test('photos are resized copies, never the original file', async ({ page }) => {
  await page.goto('/personal/cafe/');
  const images = page.locator('article img');
  await expect(images).not.toHaveCount(0);
  for (const img of await images.all()) {
    await expect(img).toHaveAttribute('src', /\.webp$/);
    // The fixture photo is 1600px wide, more than any column needs.
    expect(Number(await img.getAttribute('width'))).toBeLessThanOrEqual(1200);
  }
});

test('the 404 page points home', async ({ page }) => {
  await page.goto('/nope/');
  await expect(page.locator('main')).toContainText("This page isn't here.");
  await expect(page.getByRole('contentinfo')).toBeVisible();
  await page.getByRole('link', { name: 'Back home' }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
});
