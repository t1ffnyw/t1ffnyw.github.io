import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import sharp from 'sharp';

const PAGES = ['/', '/projects/full-story/', '/personal/cafe/'];
const SIZES = [
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1360, height: 860 },
  { width: 1920, height: 1080 },
];
const PHONE = SIZES[0];

/** The art isn't in the repository, so tests that need the painting skip, and say so. */
async function needsPainting(page: Page) {
  const missing = (await page.locator('.hero .frame img').count()) === 0;
  const reason = 'no painting: add hero art to src/assets/art or src/assets/local';
  if (missing) console.warn(`SKIPPED "${test.info().title}", ${reason}`);
  test.skip(missing, reason);
}

const channel = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const luminance = (r: number, g: number, b: number) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const WINE = luminance(0x65, 0x1d, 0x31);

/** Contrast of the wine text color against the darkest 1% of what is inside the box. */
async function contrastBehind(box: Locator) {
  const { data } = await sharp(await box.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixels = [];
  for (let i = 0; i < data.length; i += 3) pixels.push(luminance(data[i], data[i + 1], data[i + 2]));
  pixels.sort((a, b) => a - b);
  return (pixels[Math.floor(pixels.length / 100)] + 0.05) / (WINE + 0.05);
}

for (const size of SIZES) {
  test.describe(`${size.width}px wide`, () => {
    test.use({ viewport: size });

    for (const path of PAGES) {
      test.describe(path, () => {
        test.beforeEach(async ({ page }) => {
          await page.goto(path);
        });

        test('never scrolls sideways', async ({ page }) => {
          expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        });

        test('no accessibility problems', async ({ page }) => {
          expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        });

        test('keyboard focus is visible', async ({ page }) => {
          await page.keyboard.press('Tab');
          expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).not.toBe('none');
        });
      });
    }

    test('name is readable over the painting', async ({ page }) => {
      await page.goto('/');
      await needsPainting(page);
      await page.locator('.hero .frame img').evaluate((img: HTMLImageElement) => img.decode());
      // Transparent text keeps every box where it was, leaving only what is behind it.
      await page.addStyleTag({ content: '.hero h1, .hero p, .hero .top > span { color: transparent !important }' });
      for (const selector of ['h1', '.hero p', '.hero .top > span'])
        expect(await contrastBehind(page.locator(selector)), selector).toBeGreaterThanOrEqual(4.5);
    });

    // The cafe page's main photo is the first picture in its article.
    test('the main photo asks for the width it is shown at', async ({ page }) => {
      await page.goto('/personal/cafe/');
      const { shown, asked } = await page
        .locator('article > img')
        .first()
        .evaluate((img: HTMLImageElement) => {
          // The browser's own reading of `sizes`: the first condition that matches wins.
          const length = img.sizes
            .split(/,(?![^(]*\))/)
            .map((part) => part.trim().match(/^(?:(\([^)]*\))\s+)?(.+)$/)!)
            .find(([, condition]) => !condition || matchMedia(condition).matches)![2];
          const probe = document.body.appendChild(document.createElement('div'));
          probe.style.width = length;
          const asked = probe.getBoundingClientRect().width;
          probe.remove();
          return { shown: img.getBoundingClientRect().width, asked };
        });
      expect(Math.abs(asked - shown)).toBeLessThanOrEqual(2);
    });
  });
}

test.describe('phone', () => {
  test.use({ viewport: PHONE });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('phone puts the painting above the name', async ({ page }) => {
    await needsPainting(page);
    const frame = (await page.locator('.hero .frame').boundingBox())!;
    const h1 = (await page.locator('h1').boundingBox())!;
    expect(frame.y).toBeLessThan(h1.y);
    // A band of its own across the whole screen, not a background behind the name.
    expect(frame.x).toBe(0);
    expect(frame.width).toBe(PHONE.width);
    expect(Math.abs(frame.height - PHONE.height * 0.46)).toBeLessThanOrEqual(1);
    expect(frame.y + frame.height).toBeLessThanOrEqual(h1.y);
  });

  test('the painting band has no side fade', async ({ page }) => {
    await needsPainting(page);
    const mask = await page.locator('.hero .frame').evaluate((el) => getComputedStyle(el).maskImage);
    expect(mask).toMatch(/^linear-gradient\(rgb/);
    expect(mask).not.toContain('radial-gradient');
  });

  test('top links can be tapped over the painting', async ({ page }) => {
    for (const link of await page.getByRole('navigation', { name: 'Profiles' }).getByRole('link').all()) {
      const box = (await link.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      // Nothing lies on top of the link.
      expect(await link.evaluate((a) => {
        const r = a.getBoundingClientRect();
        return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === a;
      })).toBe(true);
    }
  });

  test('sides are 20px, flowers sit above their sections, photos are 88px', async ({ page }) => {
    const heading = page.locator('#projects h2');
    expect((await heading.boundingBox())!.x).toBe(20);
    const photo = page.locator('#personal li .photo img').first();
    await expect(photo).toHaveCSS('width', '88px');
    await expect(photo).toHaveCSS('height', '88px');
    // Flowers, like the painting, aren't in the repository.
    for (const section of await page.locator('section:has(.flower)').all()) {
      const flower = (await section.locator('.flower img').boundingBox())!;
      expect(flower.height).toBe(150);
      expect(flower.y + flower.height).toBeLessThanOrEqual((await section.locator('h2').boundingBox())!.y);
    }
  });
});

test.describe('phone entry page', () => {
  test.use({ viewport: PHONE });

  test('the title has the full width, with the flower above it', async ({ page }) => {
    await page.goto('/personal/cafe/');
    const header = (await page.locator('article header').boundingBox())!;
    const h1 = (await page.locator('h1').boundingBox())!;
    expect(h1.width).toBe(PHONE.width - 40);
    // Flowers aren't in the repository.
    for (const flower of await page.locator('img.flower').all()) {
      const box = (await flower.boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(header.y);
    }
  });
});
