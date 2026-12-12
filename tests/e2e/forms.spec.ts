import { expect, test, type Page } from '@playwright/test';

async function fillQuote(page: Page) {
  await page.locator('[name="docType"]').selectOption('RUC');
  await page.locator('[name="docNumber"]').fill('20481890919');
  await page.locator('[name="name"]').fill('Transportes Los Reyes');
  await page.locator('[name="phone"]').fill('+51 987 654 321');
  await page.locator('[name="email"]').fill('Compras@Example.PE');
  await page.locator('[name="cargoType"]').selectOption({ label: 'Carga paletizada' });
  await page.locator('[name="origin"]').fill('Callao');
  await page.locator('[name="destination"]').fill('Arequipa');
  await page.locator('[name="merchandise"]').fill('Cajas paletizadas de abarrotes');
  await page.locator('[name="consent"]').check();
}

const quoteUrl = '/contacto/#cotizacion';

test.describe('quote form', () => {
  test('blocks empty submissions and focuses the first invalid field', async ({ page }) => {
    await page.goto(quoteUrl);

    await page.locator('[data-quote-form] [data-submit]').click();

    await expect(page.locator('[data-quote-form] [data-field-error]').first()).toBeVisible();
    await expect(page.locator('[data-form-status]')).toHaveAttribute('role', 'alert');
    await expect(page.locator('[data-field="docType"]')).toContainText(/tipo de documento/i);
    await expect(page.locator('[name="consent"]')).toHaveAttribute('aria-invalid', 'true');

    await expect(page.locator('[name="docType"]')).toHaveAttribute('aria-invalid', 'true');
    const focused = await page.evaluate(() => document.activeElement?.getAttribute('name'));
    expect(focused).toBe('docType');

    // No success state is shown when validation fails.
    await expect(page.locator('[data-quote-success]')).toBeHidden();
  });

  test('submits normalized data and shows the server reference on success', async ({ page }) => {
    let received: Record<string, unknown> | null = null;

    await page.route('**/api/quote', async (route) => {
      received = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          reference: 'COT-2026-TEST0001',
          receivedAt: '2026-01-01T00:00:00.000Z',
        }),
      });
    });

    await page.goto(quoteUrl);
    await fillQuote(page);
    await page.locator('[data-quote-form] [data-submit]').click();

    await expect(page.locator('[data-quote-success]')).toBeVisible();
    await expect(page.locator('[data-quote-reference]')).toContainText('COT-2026-TEST0001');
    await expect(page.locator('[data-quote-form]')).toBeHidden();

    expect(received).not.toBeNull();
    expect(received).toMatchObject({
      docType: 'RUC',
      email: 'compras@example.pe',
      consent: true,
      origin: 'Callao',
      destination: 'Arequipa',
    });
  });

  test('lets the visitor send another request after success', async ({ page }) => {
    await page.route('**/api/quote', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, reference: 'COT-2026-AGAIN001' }),
      }),
    );

    await page.goto(quoteUrl);
    await fillQuote(page);
    await page.locator('[data-quote-form] [data-submit]').click();

    await expect(page.locator('[data-quote-success]')).toBeVisible();
    await page.getByRole('button', { name: /enviar otra solicitud/i }).click();

    await expect(page.locator('[data-quote-form]')).toBeVisible();
    await expect(page.locator('[data-quote-success]')).toBeHidden();
    await expect(page.locator('[name="name"]')).toBeVisible();
  });

  test('shows a field error returned by the server', async ({ page }) => {
    await page.route('**/api/quote', (route) =>
      route.fulfill({
        status: 422,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: false,
          errors: { email: 'El correo ya fue registrado.' },
        }),
      }),
    );

    await page.goto(quoteUrl);
    await fillQuote(page);
    await page.locator('[data-quote-form] [data-submit]').click();

    await expect(page.locator('[data-field="email"] [data-field-error]')).toHaveText(
      'El correo ya fue registrado.',
    );
    await expect(page.locator('[name="email"]')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('[data-quote-success]')).toBeHidden();
  });

  test('explains that the service is not enabled yet (503)', async ({ page }) => {
    await page.route('**/api/quote', (route) =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, error: 'Servicio no habilitado.' }),
      }),
    );

    await page.goto(quoteUrl);
    await fillQuote(page);
    await page.locator('[data-quote-form] [data-submit]').click();

    await expect(page.locator('[data-form-status]')).toHaveAttribute('role', 'alert');
    await expect(page.locator('[data-form-status]')).toContainText('Servicio no habilitado.');
    await expect(page.locator('[data-quote-form]')).toBeVisible();
    await expect(page.locator('[data-quote-success]')).toBeHidden();
  });

  test('communicates rate limiting without a fake success', async ({ page }) => {
    await page.route('**/api/quote', (route) =>
      route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, error: 'Demasiadas solicitudes.' }),
      }),
    );

    await page.goto(quoteUrl);
    await fillQuote(page);
    await page.locator('[data-quote-form] [data-submit]').click();

    await expect(page.locator('[data-form-status]')).toContainText('Demasiadas solicitudes.');
    await expect(page.locator('[data-quote-success]')).toBeHidden();
  });
});
