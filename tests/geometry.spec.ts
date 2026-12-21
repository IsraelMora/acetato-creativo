import { expect, test } from '@playwright/test';

// Measurements are from the recovered SVG's 1828.208 px coordinate system.
// Tolerances allow native text/control metrics while detecting displaced artwork and sections.
const sourceWidth = 1828.208;
const reference = [
  { selector: 'header', top: 0, tolerance: 6 },
  { selector: '#inicio', top: 142.2, height: 1086, tolerance: 12 },
  {
    selector: '#valores article:first-child img',
    left: 100,
    top: 1885,
    width: 225,
    height: 250,
    tolerance: 15,
  },
  {
    selector: '#valores article:nth-child(2) img',
    left: 100,
    top: 2184,
    width: 225,
    height: 250,
    tolerance: 15,
  },
  {
    selector: '#valores article:nth-child(3) img',
    left: 100,
    top: 2477,
    width: 225,
    height: 250,
    tolerance: 15,
  },
  {
    selector: '#servicios img[src$="services-wide.webp"]',
    left: 0,
    top: 3110,
    width: 1828,
    height: 1135,
    tolerance: 15,
  },
  {
    selector: '[aria-labelledby="team-heading"] li:first-child div.absolute',
    left: 66.6,
    top: 4768.2,
    width: 260.7,
    height: 134.2,
    tolerance: 24,
  },
  {
    selector: '[aria-labelledby="team-heading"] li:nth-child(3) div.absolute',
    left: 765.1,
    top: 4768.7,
    width: 300.8,
    height: 154.8,
    tolerance: 24,
  },
  {
    selector: '#contacto #name',
    left: 187.9,
    top: 5215.4,
    width: 476.9,
    height: 81.2,
    tolerance: 28,
  },
  { selector: 'footer address', left: 94.1, width: 789.5, tolerance: 22 },
];

test('desktop geometry stays within measured prototype tolerances', async ({ page }) => {
  const width = 1440;
  const scale = width / sourceWidth;
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  const header = await page.locator('header').boundingBox();
  expect(header).not.toBeNull();
  // The compact navbar is an intentional deviation from the original artboard.
  expect(header!.height).toBeLessThan(100);
  expect(header!.height).toBeGreaterThanOrEqual(70);
  const headerOffset = header!.height - 142.2 * scale;
  for (const item of reference) {
    const box = await page.locator(item.selector).boundingBox();
    expect(box, item.selector).not.toBeNull();
    if (!box) continue;
    for (const dimension of ['left', 'top', 'width', 'height'] as const) {
      if (item[dimension] === undefined) continue;
      const actual = dimension === 'left' ? box.x : dimension === 'top' ? box.y : box[dimension];
      const expected =
        item[dimension] * scale +
        (dimension === 'top' && item.selector !== 'header' ? headerOffset : 0);
      expect
        .soft(
          Math.abs(actual - expected),
          `${item.selector} ${dimension}: ${actual.toFixed(1)} vs ${expected.toFixed(1)} CSS px`,
        )
        .toBeLessThanOrEqual(item.tolerance);
    }
  }
});
