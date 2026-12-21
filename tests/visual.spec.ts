import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';

const sections = [
  ['01-navegacion', 'header'],
  ['02-portada', '#inicio'],
  ['03-quienes-somos', '#nosotros > div:first-child'],
  ['04-mision-vision-valores', '#valores'],
  ['05-servicios', '#servicios'],
  ['06-equipo', '[aria-labelledby="team-heading"]'],
  ['07-contacto', '#contacto'],
  ['08-footer', 'footer'],
] as const;

for (const [width, height] of [
  [390, 844],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
]) {
  test(`visual regression by section at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images, async (image) => {
          if (!image.getClientRects().length) return;
          image.loading = 'eager';
          await image.decode();
        }),
      );
    });
    for (const [name, selector] of sections) {
      await expect.soft(page.locator(selector)).toHaveScreenshot(`${name}-${width}.png`, {
        animations: 'disabled',
        caret: 'hide',
        stylePath: resolve(import.meta.dirname, 'visual-snapshot.css'),
        maxDiffPixelRatio: 0.003,
      });
    }
  });
}
