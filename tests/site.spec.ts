import { expect, test } from '@playwright/test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core/axe.min.js');
const viewportWidths = [320, 390, 640, 768, 1024, 1280, 1440, 1920, 2560];

for (const width of viewportWidths) {
  test(`renders without clipping or broken images at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('./');
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images, async (image) => {
          if (image.getClientRects().length === 0) return;
          image.loading = 'eager';
          await image.decode();
        }),
      );
    });
    const layout = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      clippedHeadings: Array.from(document.querySelectorAll('h1, h2, h3'))
        .filter((heading) => heading.getClientRects().length > 0)
        .filter((heading) => {
          const el = heading as HTMLElement;
          const bounds = el.getBoundingClientRect();
          return (
            bounds.left < -1 || bounds.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 3
          );
        })
        .map((heading) => heading.textContent),
    }));
    const spacingIssues = await page.evaluate(() => {
      const issues: string[] = [];
      const visible = (element: Element) => element.getClientRects().length > 0;
      const content = document.querySelectorAll(
        'main h1, main h2, main h3, main a, #contact-form input, #contact-form textarea, #contact-form button, footer address',
      );
      for (const element of [...content].filter(visible)) {
        const bounds = element.getBoundingClientRect();
        const canvas = element.closest('main, footer')!.getBoundingClientRect();
        if (bounds.left < canvas.left + 15 || bounds.right > canvas.right - 15) {
          issues.push(`Insufficient edge spacing: ${element.id || element.textContent?.trim()}`);
        }
      }
      for (const card of document.querySelectorAll('[data-service]')) {
        const bounds = card.getBoundingClientRect();
        const icon = card.querySelector('img')!.getBoundingClientRect();
        const label = card.querySelector('span')!;
        const text = label.getBoundingClientRect();
        if (
          text.left < icon.right + 3 ||
          text.right > bounds.right - 8 ||
          text.top < bounds.top ||
          text.bottom > bounds.bottom ||
          label.scrollWidth > label.clientWidth + 1
        ) {
          issues.push(`Service card spacing: ${label.textContent?.trim()}`);
        }
      }
      const pairs = [
        ['#inicio a', '.hero-circles', 'vertical'],
        ['.monogram', 'img[src$="hero-arrows.svg"]', 'vertical'],
        ['#valores article:first-child', 'img[src$="values-lines.svg"]', 'horizontal'],
      ] as const;
      for (const [first, second, axis] of pairs) {
        const content = document.querySelector(first)!;
        const decoration = document.querySelector(second)!;
        if (!visible(decoration)) continue;
        const a = content.getBoundingClientRect();
        const b = decoration.getBoundingClientRect();
        const gap = axis === 'vertical' ? b.top - a.bottom : b.left - a.right;
        if (gap < 4) issues.push(`Decoration overlaps content: ${second}`);
      }
      const edgeArt = [
        ['.hero-background', 'left'],
        ['.pen-art', 'left'],
        ['.services-art', 'left'],
        ['.hero-circles', 'left'],
        ['img[src$="hero-arrows.svg"]', 'right'],
        ['img[src$="values-lines.svg"]', 'right'],
        ['img[src$="services-wide.webp"]', 'left'],
        ['img[src$="services-wide.webp"]', 'right'],
        ['.footer-art', 'right'],
      ] as const;
      for (const [selector, edge] of edgeArt) {
        const element = document.querySelector(selector)!;
        if (!visible(element)) continue;
        const bounds = element.getBoundingClientRect();
        const gap = edge === 'left' ? bounds.left : innerWidth - bounds.right;
        if (Math.abs(gap) > 2) issues.push(`Artwork detached from page edge: ${selector}`);
      }
      if (innerWidth >= 1024) {
        const artwork = document.querySelector('.pen-art')!.getBoundingClientRect();
        if (Math.abs(artwork.left) > 2)
          issues.push('Institutional artwork detached from left edge');
      }
      return issues;
    });
    expect(spacingIssues).toEqual([]);
    expect(layout.width).toBe(width);
    expect(layout.clippedHeadings).toEqual([]);
    expect(errors).toEqual([]);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Bienvenidos a tu Agencia Creativa',
    );
  });
}

test('mobile navigation opens, closes with Escape and follows section links', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const toggle = page.getByRole('button', { name: 'Abrir menú' });
  await toggle.click();
  await expect(page.locator('#main-menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#main-menu')).toBeHidden();
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.getByRole('link', { name: 'Servicios', exact: true }).click();
  await expect(page).toHaveURL(/#servicios$/);
  await expect(page.locator('#main-menu')).toBeHidden();
});

test('service links prefill the inquiry and preserve a custom message', async ({ page }) => {
  await page.goto('./');
  const message = page.getByLabel('Mensaje');
  await page.getByRole('link', { name: 'Diseño gráfico', exact: true }).click();
  await expect(message).toHaveValue('Hola, me interesa el servicio de Diseño gráfico.');
  await page.getByRole('link', { name: 'Impresión', exact: true }).click();
  await expect(message).toHaveValue('Hola, me interesa el servicio de Impresión.');
  await message.fill('Necesito cotizar una campaña.');
  await page.getByRole('link', { name: 'Branding', exact: true }).click();
  await expect(message).toHaveValue('Necesito cotizar una campaña.');
});

test('form shows validation errors in Spanish and clears them after correction', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'ENVIA', exact: true }).click();
  await expect(page.locator('#name-error')).toHaveText('Completa este campo.');
  await expect(page.locator('#name')).toBeFocused();
  await page.getByLabel('Nombre').fill('Cliente de prueba');
  await page.getByLabel('Correo', { exact: true }).fill('incorrecto');
  await page.getByLabel('Mensaje').fill('Solicito información de servicios.');
  await page.getByRole('button', { name: 'ENVIA', exact: true }).click();
  await expect(page.locator('#email-error')).toHaveText('Introduce un correo electrónico válido.');
  await page.getByLabel('Correo', { exact: true }).fill('cliente@example.com');
  await expect(page.locator('#email-error')).toBeHidden();
  expect(
    await page.locator('#contact-form').evaluate((form: HTMLFormElement) => form.checkValidity()),
  ).toBe(true);
});

test('original corporate presentation supports keyboard navigation and focus restoration', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const trigger = page.getByRole('link', { name: 'Ver presentación corporativa' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Presentación corporativa' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Anterior' })).toBeDisabled();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#presentation-caption')).toContainText('2 de 5');
  await dialog.getByRole('button', { name: 'Siguiente' }).click();
  await expect(page.locator('#presentation-caption')).toContainText('3 de 5');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

for (const width of [390, 1440]) {
  test(`automated accessibility checks at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    await page.addScriptTag({ path: axePath });
    const violations = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: typeof import('axe-core') }).axe;
      const report = await axe.run(document, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
        },
      });
      return report.violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map(({ target }) => target),
      }));
    });
    expect(violations).toEqual([]);
  });
}

test('presentation dialog passes automated accessibility checks', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.getByRole('link', { name: 'Ver presentación corporativa' }).click();
  await page.addScriptTag({ path: axePath });
  const violations = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: typeof import('axe-core') }).axe;
    const report = await axe.run(document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
      },
    });
    return report.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map(({ target }) => target),
    }));
  });
  expect(violations).toEqual([]);
});

test('initial page resources are served locally', async ({ page }) => {
  const external: string[] = [];
  const broken: string[] = [];
  const site = new URL(String(test.info().project.use.baseURL));
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (
      ['http:', 'https:'].includes(url.protocol) &&
      (url.origin !== site.origin || !url.pathname.startsWith(site.pathname))
    )
      external.push(url.href);
  });
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.origin === site.origin && response.status() >= 400) broken.push(url.href);
  });
  await page.goto('./', { waitUntil: 'networkidle' });
  expect(external).toEqual([]);
  expect(broken).toEqual([]);
});

test('keyboard navigation moves focus to the requested section', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: 'Saltar al contenido' });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toMatchAriaSnapshot(`
    - link "Acetato Creativo, inicio"
    - button "Cerrar menú" [expanded]
    - list:
      - listitem:
        - link "Inicio"
      - listitem:
        - link "Servicios"
      - listitem:
        - link "¿Quiénes somos?"
      - listitem:
        - link "Contáctanos"
  `);
  await page.getByRole('link', { name: 'Servicios', exact: true }).press('Enter');
  await expect(page.locator('#servicios')).toBeFocused();
  await page.getByRole('link', { name: 'Diseño gráfico', exact: true }).press('Enter');
  await expect(page.locator('#contacto')).toBeFocused();
});

test('selecting a service clears a previous empty-message error', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.getByRole('button', { name: 'ENVIA', exact: true }).click();
  await expect(page.locator('#message-error')).toBeVisible();
  await page.getByRole('link', { name: 'Diseño gráfico', exact: true }).click();
  await expect(page.locator('#message-error')).toBeHidden();
  await expect(page.getByLabel('Mensaje')).not.toHaveAttribute('aria-invalid', 'true');
});

test('reduced motion is respected and principal touch targets are 48px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe(
    'auto',
  );
  const selectors = [
    '#menu-toggle',
    '#inicio a',
    '[data-service]',
    '#contact-form button',
    'footer .contact-icon',
  ];
  for (const selector of selectors) {
    for (const target of await page.locator(selector).all()) {
      const bounds = await target.boundingBox();
      expect(bounds, selector).not.toBeNull();
      if (bounds) {
        expect(bounds.width, `${selector} width`).toBeGreaterThanOrEqual(48);
        expect(bounds.height, `${selector} height`).toBeGreaterThanOrEqual(48);
      }
    }
  }
});

test('valid contact form opens the agency WhatsApp with the complete inquiry', async ({ page }) => {
  await page.route('https://wa.me/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<html><title>WhatsApp (test)</title></html>',
    }),
  );
  await page.goto('./');
  await expect(page.locator('#contact-form label')).toHaveText([
    'Nombre',
    'Correo',
    'Teléfono',
    'Mensaje',
  ]);
  await expect(page.locator('#contact-form button')).toHaveText('ENVIA');
  await page.getByLabel('Nombre').fill('María Gómez');
  await page.getByLabel('Correo', { exact: true }).fill('maria@example.com');
  await page.getByLabel('Teléfono', { exact: true }).fill('+58 412 1234567');
  await page.getByLabel('Mensaje').fill('Necesito cotizar diseño & impresión.\nGracias.');
  await page.getByRole('button', { name: 'ENVIA', exact: true }).click();
  await expect(page).toHaveURL(/^https:\/\/wa\.me\/584123238068\?text=/);
  expect(new URL(page.url()).searchParams.get('text')).toBe(
    'Hola, Acetato Creativo.\n\nNombre: María Gómez\nCorreo: maria@example.com\nTeléfono: +58 412 1234567\n\nNecesito cotizar diseño & impresión.\nGracias.',
  );
});

test.describe('navigation without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('links remain accessible without horizontal overflow', async ({ page }) => {
    for (const width of [280, 320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('./');
      await expect(page.getByRole('link', { name: 'Servicios', exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });
});

test('mobile navigation closes on outside click and desktop resize', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const toggle = page.locator('#menu-toggle');
  await toggle.click();
  await page.locator('main').click({ position: { x: 20, y: 470 } });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#main-menu')).toBeHidden();
});

test('doubling text size keeps headings and controls inside narrow viewports', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [280, 320, 390]) {
    await page.setViewportSize({ width, height: 400 });
    await page.goto('./');
    const layout = await page.evaluate(async () => {
      document.documentElement.style.fontSize = '200%';
      document.body.getBoundingClientRect();
      await document.fonts.ready;
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      return {
        width: document.documentElement.scrollWidth,
        clipped: [
          ...document.querySelectorAll<HTMLElement>('h1, h2, h3, button, label, input, textarea'),
        ]
          .filter(
            (element) =>
              element.getClientRects().length && element.scrollWidth > element.clientWidth + 3,
          )
          .map((element) => element.textContent?.trim()),
      };
    });
    expect(layout.width).toBe(width);
    expect(layout.clipped).toEqual([]);
  }
});

test('decorative heading labels and words remain fully visible across breakpoints', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [280, 320, 390, 768, 1024, 1100, 1280, 1440, 1828, 1920, 2560, 3440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    const issues = await page.evaluate(async () => {
      await document.fonts.ready;
      const issues: string[] = [];
      if (innerWidth >= 768) {
        const agency = document.querySelector('#hero-heading strong')!;
        const range = document.createRange();
        range.selectNodeContents(agency);
        if (range.getClientRects().length !== 1) issues.push('Hero title wraps on desktop');
      }
      for (const heading of document.querySelectorAll('main h1, main h2, main h3')) {
        const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const node = walker.currentNode;
          const text = node.textContent ?? '';
          for (const word of text.matchAll(/\p{L}{3,}/gu)) {
            const range = document.createRange();
            range.setStart(node, word.index);
            range.setEnd(node, word.index + word[0].length);
            const rects = [...range.getClientRects()];
            if (rects.length !== 1) issues.push(`Broken word: ${word[0]}`);
            for (const rect of rects) {
              if (rect.left < -1 || rect.right > innerWidth + 1)
                issues.push(`Word outside viewport: ${word[0]}`);
              for (
                let ancestor = node.parentElement;
                ancestor && ancestor !== document.body;
                ancestor = ancestor.parentElement
              ) {
                const style = getComputedStyle(ancestor);
                const bounds = ancestor.getBoundingClientRect();
                if (
                  (['hidden', 'clip'].includes(style.overflowX) &&
                    (rect.left < bounds.left - 2 || rect.right > bounds.right + 2)) ||
                  (['hidden', 'clip'].includes(style.overflowY) &&
                    (rect.top < bounds.top - 4 || rect.bottom > bounds.bottom + 4))
                )
                  issues.push(`Clipped word: ${word[0]}`);
              }
            }
          }
        }
      }
      return issues;
    });
    expect(issues, `Viewport: ${width}px`).toEqual([]);
  }
});

test('menus and presentation controls reflow on narrow screens and enlarged text', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const zoom of [100, 200]) {
    await page.setViewportSize({ width: 280, height: 400 });
    await page.goto('./');
    await page.evaluate(async (zoom) => {
      document.documentElement.style.fontSize = `${zoom}%`;
      document.body.getBoundingClientRect();
      await document.fonts.ready;
    }, zoom);
    await page.locator('#menu-toggle').click();
    await expect
      .poll(() =>
        page.locator('#main-menu').evaluate((menu) => menu.scrollWidth - menu.clientWidth),
      )
      .toBe(0);
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: 'Ver presentación corporativa' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect
      .poll(() => dialog.evaluate((element) => element.scrollWidth - element.clientWidth))
      .toBe(0);
    await dialog.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.locator('#presentation-caption')).toContainText('2 de 5');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  }
});

test('footer contact details share an aligned text column', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [280, 390, 768, 1440, 1828, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);
    const columns = await page
      .locator('footer .contact-value')
      .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().left));
    expect(Math.max(...columns) - Math.min(...columns)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test('typographic hierarchy remains readable and proportional on compact and wide screens', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [390, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    const sizes = await page.evaluate(async () => {
      await document.fonts.ready;
      const size = (selector: string) =>
        parseFloat(getComputedStyle(document.querySelector(selector)!).fontSize);
      return {
        hero: size('#hero-heading'),
        heading: size('#valores article h3'),
        body: size('#valores article p'),
        control: size('[data-service] span'),
        action: size('#contact-form button'),
        label: size('#contact-form label'),
      };
    });
    expect(sizes.body).toBeGreaterThanOrEqual(16);
    expect(sizes.body).toBeLessThanOrEqual(24);
    expect(sizes.heading).toBeGreaterThan(sizes.body);
    expect(sizes.hero).toBeGreaterThan(sizes.heading);
    expect(sizes.control).toBeGreaterThanOrEqual(14);
    expect(sizes.label).toBeGreaterThanOrEqual(16);
    expect(sizes.action).toBeGreaterThanOrEqual(sizes.label);
  }
});

test('compact navbar preserves navigation icon and touch target sizes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await expect
    .poll(() => page.locator('header').evaluate((header) => header.getBoundingClientRect().height))
    .toBeLessThan(80);
  await page.locator('#menu-toggle').click();
  for (const link of await page.locator('#main-menu .nav-link').all()) {
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    expect((await link.locator('img').boundingBox())!.height).toBe(25);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect
    .poll(() => page.locator('header').evaluate((header) => header.getBoundingClientRect().height))
    .toBeLessThan(100);
  for (const link of await page.locator('#main-menu .nav-link').all()) {
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    expect((await link.locator('img').boundingBox())!.height).toBe(25);
  }
});

test('service and team grids reflow when the text size increases', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const services = page.locator('#servicios ul');
  const members = page.locator('[aria-labelledby="team-heading"] li');
  await expect
    .poll(() =>
      services.evaluate(
        (element) => getComputedStyle(element).gridTemplateColumns.split(' ').length,
      ),
    )
    .toBe(2);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  await expect
    .poll(() =>
      services.evaluate(
        (element) => getComputedStyle(element).gridTemplateColumns.split(' ').length,
      ),
    )
    .toBe(1);
  await expect
    .poll(async () => {
      const first = await members.nth(0).boundingBox();
      const second = await members.nth(1).boundingBox();
      return second!.y - first!.y;
    })
    .toBeGreaterThan(100);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('wide services retain the original artwork proportions and card arrangement', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [1280, 1440, 1828, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);
    const artwork = await page.locator('.services-wide-art').boundingBox();
    expect(artwork!.x).toBeCloseTo(0, 0);
    expect(artwork!.width).toBeCloseTo(width, 0);
    expect(artwork!.height / artwork!.width).toBeCloseTo(1135 / 1828, 2);
    const cards = await page.locator('[data-service]').evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, top: rect.top, bottom: rect.bottom };
      }),
    );
    expect(cards).toHaveLength(8);
    expect(cards[0].left).toBeGreaterThan(width * 0.4);
    expect(cards[1].left).toBeGreaterThan(cards[0].left);
    expect(cards[2].top).toBeGreaterThan(cards[0].bottom);
  }
});

test('the contact title and its accent label stay aligned without a large gap', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [1024, 1440, 1828, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);
    const alignment = await page.locator('.contact-title-line').evaluate((line) => {
      const word = line.querySelector('.contact-outline')!.getBoundingClientRect();
      const label = line.querySelector('.contact-label')!.getBoundingClientRect();
      return { gap: label.left - word.right, baseline: Math.abs(label.bottom - word.bottom) };
    });
    expect(alignment.gap, `${width}px`).toBeGreaterThanOrEqual(0);
    expect(alignment.gap, `${width}px`).toBeLessThanOrEqual(11);
    expect(alignment.baseline).toBeLessThanOrEqual(1);
  }
});

test('Dorian Cardozo is centered in the team at every responsive layout', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [
    280, 320, 390, 480, 639, 640, 768, 900, 1024, 1100, 1279, 1280, 1440, 1828, 1920, 2560,
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    await expect
      .poll(
        () =>
          page.locator('.team-director').evaluate((director) => {
            const card = director.getBoundingClientRect();
            const team = director.parentElement!.getBoundingClientRect();
            return Math.abs(card.left + card.width / 2 - team.left - team.width / 2);
          }),
        { message: `Director centered at ${width}px` },
      )
      .toBeLessThanOrEqual(1);
    await expect(page.locator('.team-director h3')).toHaveText('Dorian Cardozo');
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  await expect
    .poll(() =>
      page.locator('.team-director').evaluate((director) => {
        const card = director.getBoundingClientRect();
        const team = director.parentElement!.getBoundingClientRect();
        return Math.abs(card.left + card.width / 2 - team.left - team.width / 2);
      }),
    )
    .toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
