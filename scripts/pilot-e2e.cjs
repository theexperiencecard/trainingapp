// Run against index.html from the extracted pilot ZIP.
const { readFile, mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { createServer } = require('node:http');
const { chromium, expect } = require('playwright/test');
const t = require('../src/locales/profile-it.json');

async function verify() {
  const html = await readFile(process.argv[2]);
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html');
    response.end(html);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const folder = await mkdtemp(join(tmpdir(), 'trainingapp-pilot-'));
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
    const page = await context.newPage();
    const base = 'http://127.0.0.1:' + server.address().port;
    await page.goto(base);
    await page.context().setOffline(true);
    const button = name => page.getByRole('button', { name, exact: true });
    const field = page.locator('.pilot-add input');
    const add = async exercise => { await field.fill(exercise); await button(t.pilotAdd).click(); };
    await expect(page.getByRole('heading', { name: t.pilotTitle })).toBeVisible();
    await button('lunedì').click();
    await add('Panca · 3 × 8');
    await add('Rematore · 2 × 10');
    await page.getByRole('checkbox', { name: 'Rematore · 2 × 10' }).check();
    await button(t.pilotEdit.replace('{exercise}', 'Panca · 3 × 8')).click();
    await page.locator('.pilot-exercises form input').fill('Chest press · 3 × 8');
    await button(t.pilotSaveEdit).click();
    await expect(page.getByRole('checkbox', { name: 'Rematore · 2 × 10' })).toBeChecked();
    await button('giovedì').click();
    await add('Cammino · 20 min');

    const download = page.waitForEvent('download');
    await button(t.pilotDownload).click();
    const file = join(folder, 'scheda.md');
    await (await download).saveAs(file);

    // A second tab in the same browser context restores the local draft.
    await page.context().setOffline(false);
    const restored = await page.context().newPage();
    await restored.goto(base);
    const restoredButton = name => restored.getByRole('button', { name, exact: true });
    await restoredButton('lunedì').click();
    await expect(restored.getByRole('checkbox', { name: 'Chest press · 3 × 8' })).toBeVisible();
    await expect(restored.getByRole('checkbox', { name: 'Rematore · 2 × 10' })).toBeChecked();
    restored.once('dialog', dialog => dialog.accept());
    await restoredButton(t.pilotNewWeek).click();
    await expect(restored.getByRole('checkbox', { name: 'Rematore · 2 × 10' })).not.toBeChecked();
    await restored.close();

    await page.getByRole('checkbox', { name: 'Cammino · 20 min' }).check();
    await expect(page.getByRole('alert')).toHaveText(t.pilotStorageConflict);
    await page.reload();
    await button('lunedì').click();
    await expect(page.getByRole('checkbox', { name: 'Rematore · 2 × 10' })).not.toBeChecked();
    await button('giovedì').click();
    await expect(page.getByRole('checkbox', { name: 'Cammino · 20 min' })).not.toBeChecked();

    // A separate browser context can still recover everything from the backup.
    const reopened = await browser.newPage({ viewport: { width: 360, height: 800 } });
    await reopened.goto(base);
    await reopened.context().setOffline(true);
    await reopened.locator('input[type=file]').setInputFiles(file);
    await expect(reopened.getByText(t.pilotLoaded, { exact: true })).toBeVisible();
    await reopened.getByRole('button', { name: 'lunedì', exact: true }).click();
    await expect(reopened.getByRole('checkbox', { name: 'Chest press · 3 × 8' })).toBeVisible();
    await expect(reopened.getByRole('checkbox', { name: 'Rematore · 2 × 10' })).toBeChecked();
    await reopened.getByRole('button', { name: 'giovedì', exact: true }).click();
    await expect(reopened.getByRole('checkbox', { name: 'Cammino · 20 min' })).toBeVisible();

    await reopened.locator('input[type=file]').setInputFiles({
      name: 'diverso.txt', mimeType: 'text/plain', buffer: Buffer.from('file non valido'),
    });
    await expect(reopened.getByRole('alert')).toHaveText(t.pilotBadFile);
    await expect(reopened.getByRole('checkbox', { name: 'Cammino · 20 min' })).toBeVisible();
    const blocked = await browser.newPage();
    await blocked.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
    });
    await blocked.goto(base);
    await blocked.locator('.pilot-add input').fill('Mobilità · 5 min');
    await blocked.getByRole('button', { name: t.pilotAdd, exact: true }).click();
    await expect(blocked.getByRole('alert')).toHaveText(t.pilotStorageUnavailable);
    await expect(blocked.getByRole('button', { name: t.pilotDownload, exact: true })).toBeEnabled();

    if (process.env.PILOT_SCREENSHOT_PATH) {
      await page.getByRole('button', { name: 'lunedì', exact: true }).click();
      await page.screenshot({path: process.env.PILOT_SCREENSHOT_PATH, fullPage: true});
    }
    console.log('OK personal week, one exercise edit, check marks, local restore, fresh week, stale tab, blocked storage and backup import');
  } finally {
    await browser.close();
    server.close();
    await rm(folder, { recursive: true, force: true });
  }
}
verify().catch(error => { console.error(error); process.exitCode = 1; });
