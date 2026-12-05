import { test, expect, Page } from '@playwright/test';
import * as path from 'path';

// screenshots for the reviewer go to AI_DLC_EVIDENCE_DIR when set, never into the repository
const screenshot = (page: Page, name: string) =>
  page.screenshot({
    path: path.join(process.env.AI_DLC_EVIDENCE_DIR || test.info().outputDir, name),
    fullPage: true
  });

// the backend started by playwright.config.ts
const BACKEND_API = 'http://localhost:19966/petclinic/api';

const vetNames = (page: Page) => page.locator('table tbody tr td:first-child');

// the backend does not guarantee an order, so compare sorted texts
const sortedTexts = async (locator: ReturnType<Page['locator']>) => (await locator.allTextContents()).map(t => t.trim()).sort();

test.describe('Veterinarians page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/vets');
    await expect(page.getByRole('heading', { name: 'Veterinarians' })).toBeVisible();
    // the initial list has loaded
    await expect(vetNames(page)).toHaveCount(6);
  });

  test('offers "All" and the specialties of the backend', async ({ page }) => {
    const filter = page.getByLabel('Specialty');
    await expect(filter).toBeVisible();
    await expect(filter).toHaveValue('');
    await expect(filter.locator('option')).toHaveCount(4);
    await expect(filter.locator('option').first()).toHaveText('All');
    expect(await sortedTexts(filter.locator('option'))).toEqual(['All', 'dentistry', 'radiology', 'surgery']);

    // the filter sits above the table
    const filterBox = await filter.boundingBox();
    const tableBox = await page.locator('table').boundingBox();
    expect(filterBox!.y + filterBox!.height).toBeLessThanOrEqual(tableBox!.y);

    await screenshot(page, 'vets-all.png');
  });

  test('shows only the vets of the chosen specialty, and everyone for "All"', async ({ page }) => {
    const request = page.waitForRequest(r => r.url().endsWith('/petclinic/api/vets?specialty=radiology'));
    await page.getByLabel('Specialty').selectOption('radiology');
    await request;

    await expect(vetNames(page)).toHaveCount(2);
    expect(await sortedTexts(vetNames(page))).toEqual(['Helen Leary', 'Henry Stevens']);
    await screenshot(page, 'vets-radiology.png');

    await page.getByLabel('Specialty').selectOption({ label: 'All' });
    await expect(vetNames(page)).toHaveCount(6);
    await expect(page.getByText('No veterinarians with this specialty')).toHaveCount(0);
  });

  test('replaces the table with a message when no vet has the specialty', async ({ page, request }) => {
    // every seeded specialty has a vet: add one without any through the real API
    const created = await request.post(`${BACKEND_API}/specialties`, { data: { name: 'astrology' } });
    expect(created.status()).toBe(201);
    const { id } = await created.json();
    try {
      await page.reload();
      await expect(page.getByLabel('Specialty').locator('option')).toHaveCount(5);

      await page.getByLabel('Specialty').selectOption('astrology');

      await expect(page.getByText('No veterinarians with this specialty')).toBeVisible();
      await expect(page.locator('table')).toHaveCount(0);
      await screenshot(page, 'vets-no-match.png');
    } finally {
      await request.delete(`${BACKEND_API}/specialties/${id}`);
    }
  });
});
