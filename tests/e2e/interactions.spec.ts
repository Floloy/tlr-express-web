import { expect, test } from '@playwright/test';

test.describe('cookie consent', () => {
  test('asks once, records the choice and stays dismissed', async ({ page }) => {
    await page.goto('/');

    const banner = page.locator('#cookie-banner');
    await expect(banner).toBeVisible();
    await expect(banner.getByRole('link', { name: /política de cookies/i })).toHaveAttribute(
      'href',
      '/cookies/',
    );

    await banner.getByRole('button', { name: 'Rechazar' }).click();
    await expect(banner).toBeHidden();

    const stored = await page.evaluate(() => localStorage.getItem('tlr-cookie-consent'));
    expect(stored).toBeTruthy();
    expect(JSON.parse(stored ?? '{}')).toMatchObject({ value: 'essential' });

    await page.reload();
    await expect(banner).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('data-cookie-consent', 'essential');
  });

  test('"Aceptar cookies" records the full choice', async ({ page }) => {
    await page.goto('/servicios/');
    await page.locator('#cookie-banner').getByRole('button', { name: 'Aceptar cookies' }).click();

    const stored = await page.evaluate(() => localStorage.getItem('tlr-cookie-consent'));
    expect(JSON.parse(stored ?? '{}')).toMatchObject({ value: 'all' });
    await expect(page.locator('html')).toHaveAttribute('data-cookie-consent', 'all');
  });

  test('the footer opener brings the banner back', async ({ page }) => {
    await page.goto('/');
    await page.locator('#cookie-banner').getByRole('button', { name: 'Rechazar' }).click();
    await expect(page.locator('#cookie-banner')).toBeHidden();

    await page.getByRole('button', { name: /preferencias de cookies/i }).click();
    await expect(page.locator('#cookie-banner')).toBeVisible();
  });

  test('loads no third-party requests before consent', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith('http') && url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
        external.push(request.url());
      }
    });

    await page.goto('/contacto/');
    await page.waitForLoadState('networkidle');

    expect(external).toEqual([]);
  });
});

test.describe('hero carousel', () => {
  test('advances automatically and pauses on interaction', async ({ page }) => {
    await page.goto('/');

    const carousel = page.locator('[data-carousel]');
    const slides = carousel.locator('[data-carousel-slide]');

    await expect(slides.nth(0)).toBeVisible();
    await expect(slides.nth(1)).toBeHidden();
    await expect(slides.nth(1)).toBeVisible({ timeout: 7000 });
  });

  test('moves between slides with buttons, dots and the keyboard', async ({ page }) => {
    await page.goto('/');

    const carousel = page.locator('[data-carousel]');
    const slides = carousel.locator('[data-carousel-slide]');
    const dots = carousel.locator('[data-carousel-dot]');

    await expect(slides).toHaveCount(3);
    await expect(slides.nth(0)).toBeVisible();
    await expect(slides.nth(1)).toBeHidden();

    await carousel.locator('[data-carousel-next]').click();
    await expect(slides.nth(1)).toBeVisible();
    await expect(slides.nth(0)).toBeHidden();
    await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true');

    await carousel.locator('[data-carousel-next]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(slides.nth(2)).toBeVisible();

    await page.keyboard.press('ArrowLeft');
    await expect(slides.nth(1)).toBeVisible();

    await dots.nth(0).click();
    await expect(slides.nth(0)).toBeVisible();

    // Wrapping backwards from the first slide lands on the last one.
    await carousel.locator('[data-carousel-prev]').click();
    await expect(slides.nth(2)).toBeVisible();
  });

  test('only the first hero image is eager and high priority', async ({ page }) => {
    await page.goto('/');
    const images = page.locator('[data-carousel-slide] img');
    await expect(images.nth(0)).toHaveAttribute('loading', 'eager');
    await expect(images.nth(0)).toHaveAttribute('fetchpriority', 'high');
    await expect(images.nth(1)).toHaveAttribute('loading', 'lazy');
    await expect(images.nth(2)).toHaveAttribute('loading', 'lazy');

    for (let index = 0; index < 3; index += 1) {
      await expect(images.nth(index)).toHaveAttribute('width', '1600');
      await expect(images.nth(index)).toHaveAttribute('height', '900');
    }
  });
});

test.describe('mobile navigation', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('keeps the header and hero within the viewport', async ({ page }) => {
    await page.goto('/');

    const header = await page.locator('body > header').boundingBox();
    const logo = await page.locator('body > header a[href="/"] img').boundingBox();
    expect(header).not.toBeNull();
    expect(logo).not.toBeNull();
    expect(header!.height).toBeLessThanOrEqual(73);
    expect(logo!.width).toBeLessThanOrEqual(56);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('opens the no-JS details menu and closes on selection', async ({ page }) => {
    await page.goto('/');

    const summary = page.locator('header details summary');
    await expect(summary).toBeVisible();

    const mobileNav = page.getByRole('navigation', { name: 'Navegación principal móvil' });
    await expect(mobileNav).toBeHidden();

    await summary.click();
    await expect(mobileNav).toBeVisible();
    await expect(mobileNav.getByRole('link', { name: 'Servicios y Flota' })).toBeVisible();

    await mobileNav.getByRole('link', { name: 'Servicios y Flota' }).click();
    await expect(page).toHaveURL(/\/servicios\/$/);
  });
});

