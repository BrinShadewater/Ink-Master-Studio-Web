import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { parsePngFile } from '../../editor/pngFile';

const artwork = fileURLToPath(new URL('../../docs/examples/night-shift.png', import.meta.url));

test('downloads a local 300 DPI Standard Tee PNG from the production build', async ({
  baseURL, context, page,
}, testInfo) => {
  test.setTimeout(120_000);
  if (!baseURL) throw new Error('The production preview URL is required.');
  const origin = new URL(baseURL).origin;
  const blockedRequests: string[] = [];
  const browserErrors: string[] = [];
  page.on('pageerror', error => browserErrors.push(error.message));
  await context.route('**/*', async route => {
    const request = route.request();
    const { origin: requestOrigin, pathname } = new URL(request.url());
    const method = request.method();
    if (requestOrigin === origin && method === 'GET' && !pathname.startsWith('/api/')) {
      await route.continue();
      return;
    }
    blockedRequests.push(`${method} ${requestOrigin}${pathname}`);
    await route.abort();
  });
  await context.routeWebSocket(/.*/, async socket => {
    const { origin: socketOrigin, pathname } = new URL(socket.url());
    blockedRequests.push(`WebSocket ${socketOrigin}${pathname}`);
    await socket.close();
  });

  const response = await page.goto('/editor');
  expect(response?.ok()).toBe(true);
  await expect(page.locator('script[type="module"][src^="/assets/"]')).toHaveCount(1);
  const picker = page.getByLabel('Import artwork file', { exact: true });
  await picker.setInputFiles({
    name: 'unsupported.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'),
  });
  const unsupported = page.getByText('Choose a PNG, JPEG, or WebP image.', { exact: true });
  await expect(unsupported).toBeVisible();
  await picker.setInputFiles(artwork);
  await expect(page.getByLabel('Design canvas', { exact: true })).toBeVisible();
  await expect(unsupported).toBeHidden();

  await page.getByRole('button', { name: 'Product', exact: true }).click();
  await page.getByRole('button', { name: 'Standard front', exact: true }).click();
  await page.getByRole('button', { name: 'Create print-ready PNG', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Print-ready PNG', exact: true });
  await dialog.getByRole('radio', { name: /Standard Tee/ }).check();
  await dialog.getByRole('button', { name: 'Create PNG', exact: true }).click();
  await expect(dialog.getByText('Ready to print', { exact: true })).toBeVisible({ timeout: 90_000 });

  const downloadPromise = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Download PNG', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/-standard-tee\.png$/);
  const file = testInfo.outputPath('standard-tee.png');
  await download.saveAs(file);
  const bytes = await readFile(file);
  expect(parsePngFile(bytes)).toMatchObject({
    width: 3000,
    height: 3600,
    bitDepth: 8,
    colorType: 6,
    pixelsPerMeterX: 11811,
    pixelsPerMeterY: 11811,
    resolutionUnit: 1,
    resolutionChunkCount: 1,
  });

  const alpha = await page.evaluate(async base64 => {
    const png = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
    const image = await createImageBitmap(new Blob([png], { type: 'image/png' }));
    const canvas = new OffscreenCanvas(image.width, image.height);
    const drawing = canvas.getContext('2d');
    if (!drawing) throw new Error('The PNG could not be inspected.');
    drawing.drawImage(image, 0, 0);
    const alphaAt = (x: number, y: number) => drawing.getImageData(x, y, 1, 1).data[3];
    return {
      corner: alphaAt(0, 0),
      center: alphaAt(Math.floor(image.width / 2), Math.floor(image.height / 2)),
    };
  }, bytes.toString('base64'));

  expect(alpha).toEqual({ corner: 0, center: 255 });
  expect(browserErrors).toEqual([]);
  expect(blockedRequests).toEqual([]);
});
