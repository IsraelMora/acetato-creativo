import { expect, test } from '@playwright/test';

test('brand entrance, scroll reveals and desktop parallax animate and settle', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const starts: string[] = [];
    document.addEventListener('animationstart', (event) => starts.push(event.animationName));
    (window as Window & { animationStarts?: string[] }).animationStarts = starts;
  });
  await page.goto('./', { waitUntil: 'domcontentloaded' });

  const bars = page.locator('[data-motion-bars] span');
  const logo = page.locator('.monogram');
  await expect
    .poll(() =>
      page.evaluate(() => (window as Window & { animationStarts?: string[] }).animationStarts),
    )
    .toContain('brand-line');
  await expect.poll(() => logo.evaluate((element) => element.getAnimations().length)).toBe(0);
  await expect
    .poll(() => bars.last().evaluate((element) => element.getAnimations().length))
    .toBe(0);

  const photo = page.locator('.hero-photo');
  await page.mouse.wheel(0, 450);
  await expect
    .poll(() => photo.evaluate((element: HTMLElement) => element.style.transform))
    .not.toBe('');
  await expect
    .poll(() =>
      photo.evaluate((element) => {
        const transform = getComputedStyle(element).transform;
        return transform !== 'none' && new DOMMatrixReadOnly(transform).m42 > 0;
      }),
    )
    .toBe(true);

  const card = page.locator('[data-service]').first().locator('..');
  await card.evaluate((element) =>
    element.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await expect
    .poll(() => card.evaluate((element: HTMLElement) => element.style.transform))
    .not.toBe('');
  await expect
    .poll(() => card.evaluate((element: HTMLElement) => element.style.transform))
    .toBe('');
  await expect(card).toHaveCSS('opacity', '1');
  expect(errors).toEqual([]);
});

test('changing motion preference stops in-flight movement and restores artwork', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const bar = page.locator('[data-motion-bars] span').first();
  await expect
    .poll(() => bar.evaluate((element) => element.getAnimations().length))
    .toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => bar.evaluate((element) => element.getAnimations().length)).toBe(0);
  await expect(page.locator('.monogram')).toHaveCSS('opacity', '1');
  await page.waitForLoadState('load');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.mouse.wheel(0, 100);
  const card = page.locator('[data-service]').first().locator('..');
  await card.evaluate((element) =>
    element.scrollIntoView({ behavior: 'instant', block: 'center' }),
  );
  await expect
    .poll(() => card.evaluate((element: HTMLElement) => element.style.transform))
    .not.toBe('');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect
    .poll(() => card.evaluate((element: HTMLElement) => element.style.transform))
    .toBe('');
  await expect(card).toHaveCSS('opacity', '1');
});

test('mobile entry keeps the scroll engine off the initial critical request path', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const motionRequests: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (/\/(?:motion|ScrollTrigger)\.[\w-]+\.js$/.test(path)) motionRequests.push(path);
  });
  await page.goto('./', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(motionRequests).toEqual([]);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => motionRequests.length).toBe(2);
  expect(motionRequests.some((path) => /\/motion\./.test(path))).toBe(true);
  expect(motionRequests.some((path) => /\/ScrollTrigger\./.test(path))).toBe(true);
});

test('initial reduced motion skips the animation engine and leaves content usable', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const scripts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
  });
  await page.goto('./', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('.monogram')).toHaveCSS('opacity', '1');
  const card = page.getByRole('link', { name: 'Diseño gráfico', exact: true });
  await card.click();
  await expect(page.getByLabel('Mensaje')).toHaveValue(
    'Hola, me interesa el servicio de Diseño gráfico.',
  );
  expect(scripts.filter((path) => /\/(?:motion|ScrollTrigger)\.[\w-]+\.js$/.test(path))).toEqual(
    [],
  );
});

test('presentation slide transitions remain interruptible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  await page.getByRole('link', { name: 'Ver presentación corporativa' }).click();
  const dialog = page.getByRole('dialog', { name: 'Presentación corporativa' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#presentation-caption')).toContainText('2 de 5');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#presentation-caption')).toContainText('3 de 5');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('#presentation-image')).toHaveCSS('opacity', '1');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('link', { name: 'Ver presentación corporativa' })).toBeFocused();
});

test('a native hero asset waits until it can actually be seen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 330 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./', { waitUntil: 'networkidle' });
  const monogram = page.locator('.monogram');
  expect(await monogram.evaluate((element) => element.hasAttribute('data-motion-entered'))).toBe(
    false,
  );
  await monogram.evaluate((element) =>
    element.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await expect
    .poll(() => monogram.evaluate((element) => element.hasAttribute('data-motion-entered')))
    .toBe(true);
  await expect
    .poll(() => monogram.evaluate((element) => element.getAnimations().length))
    .toBeGreaterThan(0);
});

test('offscreen reveals wait, pause when leaving, and resume upon returning', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  await page.mouse.wheel(0, 100);
  await expect
    .poll(() =>
      page.locator('.hero-photo').evaluate((element: HTMLElement) => element.style.transform),
    )
    .not.toBe('');
  const panel = page.locator('[data-motion-reveal="panel"]').first();
  expect(await panel.evaluate((element: HTMLElement) => element.style.transform)).toBe('');
  await panel.evaluate((element) =>
    element.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await expect
    .poll(() => panel.evaluate((element: HTMLElement) => element.style.transform))
    .not.toBe('');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect
    .poll(() => panel.evaluate((element) => element.getBoundingClientRect().top))
    .toBeGreaterThan(844);
  await expect
    .poll(async () => {
      const before = await panel.evaluate((element: HTMLElement) => element.style.transform);
      await page.waitForTimeout(240);
      const after = await panel.evaluate((element: HTMLElement) => element.style.transform);
      return before !== '' && before === after;
    })
    .toBe(true);
  await panel.evaluate((element) =>
    element.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await expect
    .poll(() => panel.evaluate((element: HTMLElement) => element.style.transform))
    .toBe('');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await panel.evaluate((element) =>
    element.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await page.waitForTimeout(180);
  expect(await panel.evaluate((element: HTMLElement) => element.style.transform)).toBe('');
});

test('depth layers follow desktop scrolling while edge artwork stays attached', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  await page.mouse.wheel(0, 100);
  const selectors = [
    '.pen-art',
    'img[src$="values-lines.svg"]',
    'img[src$="services-wide.webp"]',
    '.team-arrows.left',
    '.team-arrows.right',
    '.footer-art',
  ];
  for (const selector of selectors) {
    const layer = page.locator(selector);
    await expect
      .poll(() => layer.evaluate((element: HTMLElement) => element.style.transform))
      .not.toBe('');
    const [first, second] = await layer.evaluate((element) => {
      const scene = element.closest('[data-motion-scene]') ?? element;
      const rect = scene.getBoundingClientRect();
      const top = rect.top + scrollY;
      const bottom = rect.bottom + scrollY;
      const maxScroll = document.documentElement.scrollHeight - innerHeight;
      const start = Math.max(0, top - innerHeight);
      const end = Math.min(maxScroll, bottom - (element.matches('.footer-art') ? innerHeight : 0));
      return [start + (end - start) * 0.15, start + (end - start) * 0.85];
    });
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), first);
    await page.waitForTimeout(700);
    const initial = await layer.evaluate((element) => getComputedStyle(element).transform);
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), second);
    await expect
      .poll(() => layer.evaluate((element) => getComputedStyle(element).transform), {
        message: selector,
      })
      .not.toBe(initial);
  }
  await page.evaluate(() =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
  );
  const edgeDistances = await page.evaluate(() => {
    const left = (selector: string) =>
      document.querySelector(selector)!.getBoundingClientRect().left;
    const right = (selector: string) =>
      innerWidth - document.querySelector(selector)!.getBoundingClientRect().right;
    return [
      left('.pen-art'),
      right('img[src$="values-lines.svg"]'),
      left('img[src$="services-wide.webp"]'),
      right('img[src$="services-wide.webp"]'),
      right('.footer-art'),
    ];
  });
  for (const distance of edgeDistances) expect(Math.abs(distance)).toBeLessThanOrEqual(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1440);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect
    .poll(() =>
      page.locator('.footer-art').evaluate((element: HTMLElement) => element.style.transform),
    )
    .toBe('');
});

test('automatic movement has no overlapping parent or child reveal layers', async ({ page }) => {
  await page.goto('./');
  const duplicates = await page.evaluate(() => {
    const selector =
      '[data-motion-reveal], [data-motion-entry], [data-motion-depth], [data-motion-depth-compact]';
    return [...document.querySelectorAll(selector)]
      .filter((element) => {
        const reveal =
          element.hasAttribute('data-motion-reveal') || element.hasAttribute('data-motion-entry');
        const depth =
          element.hasAttribute('data-motion-depth') ||
          element.hasAttribute('data-motion-depth-compact');
        return (reveal && depth) || Boolean(element.parentElement?.closest(selector));
      })
      .map((element) => element.getAttribute('class') ?? element.tagName);
  });
  expect(duplicates).toEqual([]);
});

test('compact parallax stays inside the viewport while the hero photograph zooms', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  await page.mouse.wheel(0, 200);
  await page
    .locator('#nosotros')
    .evaluate((section) => section.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await expect
    .poll(() => page.locator('.hero-photo').evaluate((image: HTMLElement) => image.style.transform))
    .not.toBe('');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('presentation waves draw attention without compromising reduced motion or activation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  const button = page.getByRole('link', { name: 'Ver presentación corporativa' });
  await button.scrollIntoViewIfNeeded();
  const waves = button.locator('[data-presentation-wave]');
  await expect(button).toHaveAttribute('data-motion-visible', '');
  await expect(waves).toHaveCount(2);
  for (const wave of await waves.all()) {
    await expect(wave).toHaveAttribute('aria-hidden', 'true');
    await expect(wave).toHaveCSS('pointer-events', 'none');
    await expect(wave).toHaveCSS('animation-name', 'presentation-wave');
    await expect(wave).toHaveCSS('animation-iteration-count', '3');
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(button).not.toHaveAttribute('data-motion-visible');
  for (const wave of await waves.all()) {
    await expect(wave).toHaveCSS('animation-play-state', 'paused');
  }
  await button.scrollIntoViewIfNeeded();
  await expect(button).toHaveAttribute('data-motion-visible', '');
  await button.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const wave of await waves.all()) {
    await expect(wave).toHaveCSS('animation-name', 'none');
  }
});

test('the complete presentation button scales around its own center on hover', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  const button = page.getByRole('link', { name: 'Ver presentación corporativa' });
  await page.mouse.move(0, 0);
  await button.scrollIntoViewIfNeeded();
  await expect
    .poll(async () => {
      const before = await button.boundingBox();
      await page.waitForTimeout(180);
      const after = await button.boundingBox();
      return Math.abs(before!.y - after!.y);
    })
    .toBeLessThan(0.5);
  const measure = () =>
    button.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const art = element.closest('.pen-art')!.getBoundingClientRect();
      return {
        x: (bounds.left + bounds.width / 2 - art.left) / art.width,
        y: (bounds.top + bounds.height / 2 - art.top) / art.height,
        width: bounds.width / art.width,
      };
    });
  const initial = await measure();
  await button.hover();
  await expect.poll(async () => (await measure()).width / initial.width).toBeGreaterThan(1.08);
  const hovered = await measure();
  expect(hovered.x).toBeCloseTo(initial.x, 3);
  expect(hovered.y).toBeCloseTo(initial.y, 3);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(async () => (await measure()).width / initial.width).toBeCloseTo(1, 2);
});
