import { expect, test } from '@playwright/test';

const pages = [
  { path: '/', heading: /Entrega a tiempo/i },
  { path: '/nosotros/', heading: /Sobre Nosotros/i },
  { path: '/servicios/', heading: /Servicios y flota/i },
  { path: '/contacto/', heading: /Contacto y sedes/i },
  { path: '/privacidad/', heading: /Política de privacidad/i },
  { path: '/terminos/', heading: /Términos y condiciones/i },
  { path: '/cookies/', heading: /Política de cookies/i },
];

for (const { path } of pages) {
  test.describe(`page ${path}`, () => {
    test('renders valid document metadata', async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);

      await expect(page.locator('html')).toHaveAttribute('lang', /^es/);

      const title = (await page.title()).trim();
      expect(title.length).toBeGreaterThan(10);
      expect(title).toMatch(/TLR Express/);

      const description = await page
        .locator('head meta[name="description"]')
        .getAttribute('content');
      expect(description?.trim().length ?? 0).toBeGreaterThan(40);

      const canonical = await page.locator('head link[rel="canonical"]').getAttribute('href');
      expect(canonical).toMatch(/^https?:\/\//);

      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('body > header')).toHaveCount(1);
      await expect(page.locator('body > footer')).toHaveCount(1);
    });

    test('has no console errors or failed same-origin requests', async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('requestfailed', (request) => {
        const url = request.url();
        if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
          errors.push(`request failed: ${url} (${request.failure()?.errorText ?? 'unknown'})`);
        }
      });

      await page.goto(path);
      await page.waitForLoadState('networkidle');
      expect(errors).toEqual([]);
    });

    test('fits the viewport without horizontal scroll', async ({ page }) => {
      await page.goto(path);
      const overflow = await page.evaluate(() => {
        const doc = document.documentElement;
        return doc.scrollWidth - doc.clientWidth;
      });
      expect(overflow).toBeLessThanOrEqual(1);
    });
  });
}

test('every internal link resolves', async ({ page, request }) => {
  const seen = new Set<string>();

  for (const { path } of pages) {
    await page.goto(path);
    const hrefs = await page.locator('a[href]').evaluateAll((anchors) =>
      anchors.map((anchor) => (anchor as HTMLAnchorElement).getAttribute('href') ?? ''),
    );

    for (const href of hrefs) {
      if (!href.startsWith('/') || href.startsWith('//')) continue;
      const pathname = href.split('#')[0]?.split('?')[0];
      if (!pathname) continue;
      seen.add(pathname);
    }
  }

  expect(seen.size).toBeGreaterThan(0);

  for (const pathname of [...seen].sort()) {
    const response = await request.get(pathname);
    expect(response.status(), `GET ${pathname}`).toBeLessThan(400);
  }
});

test('404 page renders the not-found experience', async ({ page }) => {
  const response = await page.goto('/esta-pagina-no-existe/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: /inicio/i }).first()).toBeVisible();
});

test('the former complaints page is not published', async ({ request }) => {
  const response = await request.get('/libro-de-reclamaciones/');
  expect(response.status()).toBe(404);
});

test('JSON-LD blocks are present and parseable', async ({ page }) => {
  await page.goto('/');

  const blocks = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((nodes) => nodes.map((node) => node.textContent ?? ''));

  expect(blocks.length).toBeGreaterThan(0);
  for (const block of blocks) {
    expect(() => JSON.parse(block)).not.toThrow();
  }

  const types = blocks
    .flatMap((block) => {
      const parsed = JSON.parse(block) as unknown;
      return Array.isArray(parsed) ? parsed : [parsed];
    })
    .map((data) => (data as { '@type'?: string | string[] })['@type'])
    .flatMap((type) => (Array.isArray(type) ? type : [type]));
  expect(types).toContain('Organization');
  expect(types).toContain('WebSite');
});

test('robots.txt and sitemap are published', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain('Sitemap:');

  const sitemap = await request.get('/sitemap-index.xml');
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain('<sitemapindex');
});
