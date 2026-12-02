// Run with the index.html extracted from the downloadable ZIP.
const { readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const { strict: assert } = require('node:assert');
const { chromium, expect } = require('playwright/test');
const t = require('../src/locales/profile-it.json');
const w = require('../src/locales/week-it.json');
const demo = require('../src/locales/demo-it.json');

async function verify() {
  const html = await readFile(process.argv[2]);
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html');
    response.end(html);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1160, height: 800 } });
    const errors = [];
    const resources = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (/^https?:/.test(request.url())) resources.push(request.url()); });
    const url = 'http://127.0.0.1:' + server.address().port + '/';
    await page.goto(url);
    await page.context().setOffline(true);
    await page.evaluate(() => document.fonts.ready);
    const button = name => page.getByRole('button', { name, exact: true });
    const next = () => page.locator('button[type="submit"]').click();
    const pick = async (option) => { await page.getByLabel(t[option], { exact: true }).check(); await next(); };
    await expect(page.getByRole('heading', { name: t.goal })).toBeVisible();
    await expect(page.locator('#journal-history-heading, #demo-heading, #workout-timer-heading')).toHaveCount(0);
    if (process.env.SCREENSHOT_PATH) await page.screenshot({path: process.env.SCREENSHOT_PATH});
    await page.setViewportSize({ width: 360, height: 800 });
    await next();
    await expect(page.getByRole('alert')).toHaveText(t.needAnswer);
    await pick('strength');
    await expect(page.getByRole('heading', { name: t.strengthFocus })).toBeVisible();
    await page.getByRole('button', { name: new RegExp(t.back) }).click();
    await expect(page.getByLabel(t.strength, { exact: true })).toBeChecked();
    await pick('general'); await pick('starting'); await pick('noneFamiliar'); await pick('aerobicNone');
    await page.getByRole('spinbutton').fill('8'); await next(); await expect(page.getByRole('alert')).toBeVisible();
    await page.getByRole('spinbutton').fill('2'); await next(); await pick('canSpace');
    await page.getByRole('spinbutton').fill('20'); await next(); await pick('home'); await pick('bodyweight');
    await pick('floorYes');
    await expect(page.getByRole('heading', {name: t.mySpace})).toBeVisible();
    await expect(page.locator('.profile-metrics dd')).toHaveText(['2','20',t.home]);
    await expect(page.locator('.space-home')).toContainText(t.homeOverview);
    await button(t.showNotes).click();
    await page.getByRole('textbox').fill('Preferisco il giovedì');
    await button(t.dismiss).click(); await button(t.myWeek).click();
    await expect(page.getByText(w.bridge, { exact: true }).first()).toBeVisible();
    await expect(page.locator('.space-home')).toContainText(w.bridge);
    await expect(page.getByRole('button', { name: w.startSession })).toHaveCount(0);
    await button(t.myNotes).click(); await expect(page.getByRole('textbox')).toHaveValue('Preferisco il giovedì');
    await button(t.edit).click();
    for (let i = 0; i < 9; i++) await next();
    await pick('floorNo');
    await expect(page.locator('.space-home')).toContainText(w.floorUnavailable);
    await page.setViewportSize({ width: 320, height: 740 });
    await page.getByRole('combobox').selectOption('de');
    await page.emulateMedia({ colorScheme: 'dark' });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const gym = await browser.newPage({ viewport: { width: 360, height: 800 } });
    gym.on('pageerror', error => errors.push(error.message));
    await gym.goto(url);
    const advance = () => gym.locator('button[type="submit"]').click();
    const select = async (...options) => {
      for (const option of options) await gym.getByLabel(t[option], { exact: true }).check();
      await advance();
    };
    await select('muscle'); await select('chestFocus'); await select('regular');
    await select('squat', 'press', 'row');
    await gym.getByRole('spinbutton').fill('2'); await advance(); await select('canSpace');
    await gym.getByRole('spinbutton').fill('30'); await advance(); await select('gym');
    await select('barbell', 'dumbbells', 'machine'); await select('noAvoidPreference');

    const first = gym.getByRole('region', { name: new RegExp(w.dayA) });
    const second = gym.getByRole('region', { name: new RegExp(w.dayB) });
    await second.getByText(w.changeExercise, { exact: true }).click();
    await expect(second).toContainText(demo.machineMovement);
    await expect(second.getByText(w.bench, { exact: true })).toBeVisible();
    await second.getByRole('button', { name: w.applyMachine, exact: true }).click();
    await expect(second.getByText(w.machine, { exact: true })).toBeVisible();
    await expect(first.getByText(w.bench, { exact: true })).toBeVisible();
    await expect(second.getByText(w.row, { exact: true })).toBeVisible();
    await expect(second).toContainText(w.baseDuration.replace('{minutes}', '28,5'));
    if (process.env.PLAN_SCREENSHOT_PATH) await gym.screenshot({path: process.env.PLAN_SCREENSHOT_PATH, fullPage: true});
    const edit = () => gym.getByRole('button', { name: t.edit, exact: true }).click();
    const keepAnswers = async count => {
      for (let question = 0; question < count; question++) await advance();
    };
    await edit();
    await keepAnswers(6);
    await gym.getByRole('spinbutton').fill('35');
    await advance();
    await keepAnswers(3);
    await expect(gym.locator('.profile-metrics dd')).toHaveText(['2', '35', t.gym]);
    await expect(second.getByText(w.machine, { exact: true })).toBeVisible();

    await second.getByText(w.changeExercise, { exact: true }).click();
    await second.getByRole('button', { name: w.restoreBench, exact: true }).click();
    await expect(second.getByText(w.bench, { exact: true })).toBeVisible();
    await second.getByText(w.changeExercise, { exact: true }).click();
    await second.getByRole('button', { name: w.applyMachine, exact: true }).click();
    await edit();
    await keepAnswers(9);
    await select('avoidMachinePress');
    await expect(second.getByText(w.bench, { exact: true })).toBeVisible();
    await expect(gym.getByText(w.changeExercise, { exact: true })).toHaveCount(0);

    await edit();
    await keepAnswers(9);
    await select('noAvoidPreference');
    await expect(second.getByText(w.changeExercise, { exact: true })).toBeVisible();
    await expect(second.getByText(w.bench, { exact: true })).toBeVisible();
    await gym.close();
    assert.deepEqual(errors, []);
    assert.deepEqual(resources, [url]);
    console.log('OK portable questionnaire, back, branching, validation, personal space, help, notes and offline resources');
  } finally {
    await browser.close();
    server.close();
  }
}
verify().catch(error => { console.error(error); process.exitCode = 1; });
