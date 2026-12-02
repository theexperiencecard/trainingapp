// Production-browser regression. Run npm run build first. Uses the environment's Playwright.
const assert = require('node:assert/strict');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { chromium, expect } = require('playwright/test');
const it = require('../src/locales/journal-it.json');
const chart = require('../src/locales/chart-it.json');
const shell = require('../src/locales/it.json');
const demo = require('../src/locales/demo-it.json');
const timer = require('../src/locales/timer-it.json');
const weekLabels = require('../src/locales/week-it.json');
const profileLabels = require('../src/locales/profile-it.json');

const journal = page => page.getByRole('region', { name: it.heading, exact: true });
const button = (scope, text) => scope.getByRole('button', { name: text, exact: true });
const field = (scope, text) => scope.getByLabel(text, { exact: true });
const choice = (scope, text) => scope.getByRole('combobox', { name: text });
const history = page => journal(page).locator('ol > li');

async function edit(page, index, name, value) {
  await button(history(page).nth(index), it.edit).click();
  const form = journal(page).getByRole('group', { name: it.correct });
  await choice(form, it.field).selectOption(name);
  if (name === 'status') await choice(form, it.status).selectOption(value);
  else await field(form, it[name]).fill(value);
}

async function saveEdit(page) {
  await button(journal(page), it.save).click();
  await expect(journal(page).getByText(it.saved, { exact: true })).toBeVisible();
}

async function snapshot(page) {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('trainingapp-synthetic-journal');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(['sets', 'sessions', 'operations']);
      const sets = tx.objectStore('sets').getAll();
      const sessions = tx.objectStore('sessions').getAll();
      const operationCount = tx.objectStore('operations').count();
      tx.oncomplete = () => {
        db.close();
        resolve({ sets: sets.result, sessions: sessions.result, operationCount: operationCount.result });
      };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }));
}

async function verify() {
  const { preview } = await import('vite');
  const profile = await mkdtemp(join(tmpdir(), 'training-journal-'));
  const server = await preview({ logLevel: 'silent', preview: { host: '127.0.0.1', port: 0 } });
  const url = 'http://127.0.0.1:' + server.httpServer.address().port;
  const errors = [];
  async function launch() {
    const ctx = await chromium.launchPersistentContext(profile, {
      executablePath: process.env.CHROMIUM_PATH,
      viewport: { width: 360, height: 800 },
      timezoneId: 'Pacific/Kiritimati',
    });
    ctx.setDefaultTimeout(7000);
    ctx.on('weberror', error => errors.push(String(error.error())));
    return ctx;
  }

  let ctx;
  try {
    ctx = await launch();
    let page = ctx.pages()[0];
    await page.goto(url + '?view=lab');
    await expect(page.getByText(shell.offlineReady, { exact: true })).toBeVisible();
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await ctx.setOffline(true);
    await field(journal(page), it.kg).fill('42,5');
    await field(journal(page), it.reps).fill('10');
    await field(journal(page), it.rir).fill('');
    await button(journal(page), it.add).click();
    await expect(history(page)).toHaveCount(1);
    const first = await snapshot(page);
    assert.equal(first.sets[0].rir, null);
    assert.equal(first.sets[0].kg, 42.5);
    assert.equal(first.sets[0].unit, 'kg');
    const day = await page.evaluate(created => new Intl.DateTimeFormat('sv-SE').format(new Date(created)), first.sets[0].createdAt);
    assert.equal(first.sessions[0].actualDay, day);
    assert.equal(first.operationCount, 1);

    await ctx.close();
    ctx = await launch();
    await ctx.setOffline(true);
    page = ctx.pages()[0];
    await page.goto(url + '?view=lab');
    await expect(history(page)).toHaveCount(1);
    assert.deepEqual(await snapshot(page), first);
    console.log('OK offline write and complete browser restart with the same record and local date');

    // Inject a quota failure after the set write, on the last store in the same transaction.
    await page.evaluate(() => {
      const original = IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add = function (...args) {
        if (this.name !== 'operations') return original.apply(this, args);
        IDBObjectStore.prototype.add = original;
        throw new DOMException('Test write failure', 'QuotaExceededError');
      };
    });
    await choice(journal(page), it.exercise).selectOption('machine');
    await field(journal(page), it.kg).fill('25');
    await field(journal(page), it.reps).fill('10');
    await button(journal(page), it.add).click();
    await expect(journal(page).getByText(it.writeError, { exact: true })).toBeVisible();
    await expect(journal(page).getByText(it.saved, { exact: true })).toHaveCount(0);
    assert.deepEqual(await snapshot(page), first);
    await button(journal(page), it.add).click();
    await expect(history(page)).toHaveCount(2);
    assert.equal((await snapshot(page)).operationCount, 2);
    await choice(page, chart.exercise).selectOption('bench');
    await expect(page.locator('.journal-chart')).toContainText('425 kg');
    await choice(page, chart.exercise).selectOption('machine');
    await expect(page.locator('.journal-chart')).toContainText('250 kg');
    console.log('OK atomic rollback, retry, separate equipment volumes');

    const second = await ctx.newPage();
    await second.goto(url + '?view=lab');
    await expect(history(second)).toHaveCount(2);
    await edit(page, 1, 'reps', '9');
    await edit(second, 1, 'kg', '27,5');
    await saveEdit(page);
    await saveEdit(second);
    await expect(history(page).nth(1)).toContainText('27,5 kg × 9');
    await edit(page, 1, 'kg', '30');
    await edit(second, 1, 'kg', '32,5');
    await saveEdit(page);
    await button(journal(second), it.save).click();
    await expect(journal(second).getByText(it.conflict, { exact: true })).toBeVisible();
    assert.equal((await snapshot(second)).sets.find(set => set.exercise === 'machine').kg, 30);
    await button(journal(second), it.apply).click();
    await expect(history(page).nth(1)).toContainText('32,5 kg × 9');
    console.log('OK independent edits merge and overlapping edits require explicit resolution');

    await edit(second, 1, 'reps', '8');
    await edit(page, 1, 'status', 'voided');
    await saveEdit(page);
    await button(journal(second), it.save).click();
    await expect(journal(second).getByText(it.statusConflict, { exact: false })).toBeVisible();
    await button(journal(second), it.keep).click();
    await expect(history(second).nth(1)).toContainText(it.voided);
    await edit(page, 1, 'status', 'completed');
    await saveEdit(page);
    await expect(history(second).nth(1)).toContainText('32,5 kg × 9');
    console.log('OK void vs concurrent edit, preservation and restoration');

    await choice(journal(page), it.exercise).selectOption('bench');
    await field(journal(page), it.kg).fill('');
    await field(journal(page), it.reps).fill('1');
    await button(journal(page), it.add).click();
    await expect(history(page)).toHaveCount(3);
    await choice(page, chart.exercise).selectOption('bench');
    await expect(page.locator('.journal-chart')).toContainText(chart.unknown);
    const missingLoad = (await snapshot(page)).sets.find(set => set.kg === null);
    assert.equal(missingLoad.reps, 1);
    console.log('OK missing load preserves the set and does not appear as zero volume');

    const guided = page.getByRole('region', { name: demo.heading, exact: true });
    await page.getByText(shell.example, { exact: true }).click();
    await button(guided, demo.start).click();
    await expect(guided).toContainText(it.lastSet);
    await expect(guided).toContainText(it.unknownLoad);
    await expect(button(guided, it.copyLoad)).toHaveCount(0);
    await field(guided, it.reps).fill('0');
    await button(guided, demo.recordFirst).click();
    await expect(guided.getByRole('alert')).toHaveText(it.invalid);
    await field(guided, it.kg).fill('37,5');
    await field(guided, it.reps).fill('8');
    await field(guided, it.rir).fill('2');
    await button(guided, demo.recordFirst).click();
    await expect(guided).toContainText('300 kg');
    await expect(history(second)).toHaveCount(4);
    await button(guided, it.copyLoad).click();
    await expect(field(guided, it.kg)).toHaveValue('37,5');
    await expect(field(guided, it.reps)).toHaveValue('12');
    await expect(field(guided, it.rir)).toHaveValue('');
    await guided.getByRole('link', { name: demo.openTimer }).click();
    await expect(page.locator('#workout-timer-heading')).toBeFocused();
    await field(page, timer.duration).fill('30');
    await button(page, timer.startCountdown).click();
    await expect(page.getByRole('timer')).toBeVisible();

    await choice(guided, demo.choice).selectOption('today');
    await expect(field(guided, it.kg)).toHaveValue('25');
    await button(guided, it.copyLoad).click();
    await expect(field(guided, it.kg)).toHaveValue('32,5');
    await button(history(second).filter({ hasText: '32,5 kg × 9' }), it.edit).click();
    const correction = journal(second).getByRole('group', { name: it.correct });
    await choice(correction, it.field).selectOption('kg');
    await field(correction, it.kg).fill('31,5');
    await saveEdit(second);
    await expect(guided).toContainText('31,5 kg × 9');
    await expect(field(guided, it.kg)).toHaveValue('32,5');
    await field(guided, it.kg).fill('');
    await field(guided, it.reps).fill('9');
    const beforeRetry = await snapshot(page);
    await page.evaluate(() => {
      const original = IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add = function (...args) {
        if (this.name !== 'operations') return original.apply(this, args);
        IDBObjectStore.prototype.add = original;
        throw new DOMException('Test write failure', 'QuotaExceededError');
      };
    });
    await button(guided, demo.recordSecond).click();
    await expect(guided.getByRole('alert')).toHaveText(demo.saveError);
    assert.deepEqual(await snapshot(page), beforeRetry);
    await expect(field(guided, it.reps)).toBeDisabled();
    await button(guided, demo.retry).click();
    await expect(guided.getByRole('heading', { name: demo.complete })).toBeVisible();
    await button(history(second).filter({ hasText: '37,5 kg × 8' }), it.edit).click();
    await choice(correction, it.field).selectOption('reps');
    await field(correction, it.reps).fill('7');
    await saveEdit(second);
    await expect(guided).toContainText('262,5 kg');
    await guided.getByRole('link', { name: demo.openJournal }).click();
    await expect(page.locator('#journal-history-heading')).toBeFocused();
    await expect(history(page)).toHaveCount(5);
    await page.reload();
    await expect(history(page)).toHaveCount(5);
    const afterWorkout = await snapshot(page);
    assert.equal(afterWorkout.operationCount, beforeRetry.operationCount + 2);
    assert.ok(afterWorkout.sets.some(set => set.exercise === 'bench' && set.kg === 37.5 && set.reps === 7 && set.rir === 2));
    assert.ok(afterWorkout.sets.some(set => set.exercise === 'machine' && set.kg === null && set.reps === 9 && set.rir === null));
    console.log('OK guided workout, timer, equipment change, write retry and persisted history');

    const profileForm = page.locator('.profile-questionnaire');
    const advanceProfile = button(profileForm, profileLabels.next);
    await advanceProfile.click();
    await expect(field(profileForm, profileLabels.goal)).toBeFocused();
    await expect(field(profileForm, profileLabels.days)).toHaveCount(0);
    await field(profileForm, profileLabels.goal).selectOption('muscle');
    await field(profileForm, profileLabels.muscleFocus).selectOption('chestFocus');
    await field(profileForm, profileLabels.experience).selectOption('starting');
    await field(profileForm, profileLabels.noneFamiliar).check();
    await advanceProfile.click();
    await expect(profileForm.getByRole('heading', { name: new RegExp(profileLabels.step2) })).toBeFocused();
    await button(profileForm, profileLabels.back).click();
    await expect(field(profileForm, profileLabels.muscleFocus)).toHaveValue('chestFocus');
    await advanceProfile.click();
    await field(profileForm, profileLabels.days).fill('1');
    await field(profileForm, profileLabels.minutes).fill('5');
    await advanceProfile.click();
    await field(profileForm, profileLabels.setting).selectOption('gym');
    await field(profileForm, profileLabels.machine).check();
    const movementsToAvoid = profileForm.getByRole('group', { name: profileLabels.avoid, exact: true });
    await field(movementsToAvoid, profileLabels.avoidBench).check();
    await button(profileForm, profileLabels.review).click();
    await page.getByText(shell.example, { exact: true }).click();
    await expect(guided).toContainText(demo.machinePlan);
    await expect(guided).toContainText(demo.duration.replace('{minutes}', '5,5'));
    await expect(guided.getByRole('status')).toHaveText(demo.timeConflict.replace('{available}', '5'));
    await expect(button(guided, demo.start)).toHaveCount(0);
    await button(profileForm, profileLabels.edit).click();
    await field(profileForm, profileLabels.minutes).fill('6');
    await button(profileForm, profileLabels.review).click();
    await button(guided, demo.start).click();
    await button(guided, demo.recordFirst).click();
    await expect(history(page)).toHaveCount(6);
    await expect(choice(guided, demo.choice)).toHaveCount(0);

    await button(profileForm, profileLabels.edit).click();
    await field(profileForm, profileLabels.bodyweight).check();
    await button(profileForm, profileLabels.review).click();
    await button(guided, demo.recordSecond).click();
    await expect(history(page)).toHaveCount(7);
    await expect(guided).toContainText(demo.noCompatibleExercise);
    await expect(button(guided, demo.restart)).toHaveCount(0);
    const previousIds = new Set(afterWorkout.sets.map(set => set.id));
    const newSets = (await snapshot(page)).sets.filter(set => !previousIds.has(set.id));
    assert.deepEqual(newSets.map(set => set.exercise), ['machine', 'machine']);
    console.log('OK the confirmed profile limits exercise choices and checks time without changing a workout already underway');

    await button(profileForm, profileLabels.edit).click();
    await field(profileForm, profileLabels.goal).selectOption('strength');
    await field(profileForm, profileLabels.strengthFocus).selectOption('benchFocus');
    await field(profileForm, profileLabels.experience).selectOption('regular');
    const familiar = profileForm.getByRole('group', { name: profileLabels.familiar, exact: true });
    for (const move of ['squat', 'row', 'press']) await field(familiar, profileLabels[move]).check();
    await field(profileForm, profileLabels.days).fill('2');
    await field(profileForm, profileLabels.spacing).selectOption('canSpace');
    await field(profileForm, profileLabels.minutes).fill('30');
    await field(profileForm, profileLabels.barbell).check();
    await field(profileForm, profileLabels.dumbbells).check();
    await field(movementsToAvoid, profileLabels.noAvoidPreference).check();
    await button(profileForm, profileLabels.review).click();
    const week = profileForm.getByRole('region', { name: weekLabels.heading });
    await week.getByText(weekLabels.open, { exact: true }).click();
    await expect(week.getByRole('heading', { name: weekLabels.dayB + ' · 26,5 min' })).toBeVisible();
    await expect(week.getByText(weekLabels.trapBar, { exact: true })).toBeVisible();
    await button(profileForm, profileLabels.edit).click();
    await field(profileForm, profileLabels.strengthFocus).selectOption('gobletFocus');
    await button(profileForm, profileLabels.review).click();
    await expect(week.getByText(weekLabels.focus, { exact: true })).toBeVisible();
    await expect(week.getByText(weekLabels.trapBar, { exact: true })).toHaveCount(0);
    await expect(history(page)).toHaveCount(7);
    console.log('OK weekly plan preview follows movement priority and leaves the journal intact');

    await choice(journal(page), it.exercise).selectOption('row');
    await field(journal(page), it.reps).fill('11');
    await button(journal(page), it.add).click();
    await expect(history(page)).toHaveCount(8);
    await choice(page, chart.exercise).selectOption('row');
    await expect(page.locator('.journal-chart')).toContainText('220 kg');
    const row = (await snapshot(page)).sets.find(set => set.exercise === 'row');
    assert.equal(row.convention, 'total-both-dumbbells');
    assert.equal(row.kg, 20);
    console.log('OK the two dumbbells are recorded once at their combined load, in their own history');

    await button(profileForm, profileLabels.edit).click();
    await field(profileForm, profileLabels.strengthFocus).selectOption('benchFocus');
    await field(profileForm, profileLabels.machine).check();
    await button(profileForm, profileLabels.review).click();
    await week.getByText(weekLabels.open, { exact: true }).click();
    const startSession = button(week, weekLabels.startSession);
    const activeSession = page.locator('section[aria-labelledby="week-example-heading"]');

    await ctx.setOffline(true);
    await startSession.nth(1).click();
    await expect(activeSession.getByRole('heading')).toBeFocused();
    await expect(activeSession.getByRole('heading')).toHaveText(weekLabels.dayB);
    await expect(activeSession).toContainText('26,5 min');
    await button(activeSession, weekLabels.closeSession).click();
    await expect(activeSession).toHaveCount(0);
    await expect(week.getByRole('heading', { name: new RegExp(weekLabels.dayB) })).toBeFocused();
    await startSession.nth(0).click();
    await expect(startSession).toHaveCount(0);

    const beforeSession = await snapshot(page);
    for (const [index, [exercise, reps]] of [
      ['bench', 8], ['machine', 10], ['goblet', 10], ['goblet', 9], ['row', 12], ['row', 11],
    ].entries()) {
      await expect(activeSession).toContainText(weekLabels.setProgress
        .replace('{current}', String(index + 1)).replace('{total}', '6'));
      if (index === 1) {
        await choice(activeSession, demo.choice).selectOption('machine');
        await expect(activeSession).toContainText(demo.machineTradeoff);
        await choice(activeSession, demo.choice).selectOption('bench');
        await expect(field(activeSession, it.reps)).toHaveValue('8');
        await choice(activeSession, demo.choice).selectOption('machine');
      }
      await expect(activeSession.getByText(it[exercise], { exact: true })).toBeVisible();
      await expect(field(activeSession, it.reps)).toHaveValue(String(reps));
      await button(activeSession, it.add).click();
    }
    await expect(activeSession.getByRole('heading')).toHaveText(weekLabels.sessionComplete);
    await activeSession.getByRole('link', { name: demo.openJournal }).click();
    await expect(page.locator('#journal-history-heading')).toBeFocused();
    await button(activeSession, weekLabels.closeSession).click();
    await button(profileForm, profileLabels.edit).click();
    await field(profileForm, profileLabels.goal).selectOption('muscle');
    await field(profileForm, profileLabels.muscleFocus).selectOption('chestFocus');
    await button(profileForm, profileLabels.review).click();
    await week.getByText(weekLabels.open, { exact: true }).click();
    await startSession.first().click();
    const beforeMuscle = await snapshot(page);
    for (let index = 0; index < 7; index++) {
      if (index === 1) {
        await button(activeSession, weekLabels.endEarly).click();
        await expect(activeSession.getByRole('heading')).toHaveText(weekLabels.partialSummary);
        await activeSession.getByRole('link', { name: demo.openJournal }).click();
        const journalHeading = page.locator('#journal-history-heading');
        await expect(journalHeading).toBeFocused();
        await journalHeading.locator('+ p').getByRole('link', { name: new RegExp(weekLabels.resumeSession) }).click();
        await expect(activeSession.getByRole('heading')).toBeFocused();
        await expect(activeSession).toContainText(weekLabels.savedProgress.replace('{count}', '1').replace('{total}', '8'));
        await expect(activeSession).toContainText('480 kg');
        await button(activeSession, weekLabels.resumeSession).click();
        await choice(activeSession, demo.choice).selectOption('machine');
        await expect(activeSession).toContainText('30,5 min');
        await expect(activeSession).toContainText(weekLabels.overBudget.replace('{minutes}', '30'));
        await field(activeSession, weekLabels.omitCable).check();
        await expect(activeSession).toContainText('28,25 min');
      }
      await button(activeSession, it.add).click();
    }
    await expect(activeSession).toContainText(weekLabels.shortSummary);
    await expect(activeSession.getByText('250 kg', { exact: false })).toBeVisible();
    await expect(activeSession.getByText('120 kg', { exact: false })).toBeVisible();
    const muscleRows = (await snapshot(page)).sets.filter(set => !beforeMuscle.sets.some(old => old.id === set.id));
    assert.deepEqual(muscleRows.sort((a,b) => a.position - b.position).map(set => set.exercise),
      ['bench', 'machine', 'goblet', 'goblet', 'row', 'row', 'cable']);
    await button(activeSession, weekLabels.closeSession).click();
    const plannedPresses = choice(week, weekLabels.pressForDay);
    await plannedPresses.nth(1).selectOption('machine');
    await expect(plannedPresses.first()).toHaveValue('bench');
    const dayB = week.getByRole('region', { name: new RegExp(weekLabels.dayB) });
    await expect(dayB).toContainText(demo.machineMovement);
    await expect(dayB.getByRole('listitem').first()).toContainText(weekLabels.machine);
    await startSession.nth(1).click();
    const beforeChangedDay = (await snapshot(page)).sets;
    for (const reps of ['9', '8']) {
      await expect(activeSession.locator('form strong')).toHaveText(it.machine);
      await expect(field(activeSession, it.kg)).toHaveValue('');
      await expect(field(activeSession, it.reps)).toHaveValue('');
      await field(activeSession, it.kg).fill('18');
      await field(activeSession, it.reps).fill(reps);
      await button(activeSession, it.add).click();
    }
    await button(activeSession, weekLabels.endEarly).click();
    await expect(activeSession).toContainText('306 kg');
    await button(activeSession, weekLabels.closeSession).click();
    await plannedPresses.nth(1).selectOption('bench');
    await expect(dayB.getByRole('listitem').first()).toContainText(weekLabels.bench);
    const changedDayRows = (await snapshot(page)).sets.filter(set => !beforeChangedDay.some(old => old.id === set.id));
    assert.deepEqual(changedDayRows.sort((a,b) => a.position - b.position).map(set => [set.exercise, set.kg, set.reps]),
      [['machine', 18, 9], ['machine', 18, 8]]);
    console.log('OK day B can change both planned sets and restore bench without rewriting M1 history');
    await page.reload();
    await expect(history(page)).toHaveCount(23);
    const existingIds = new Set(beforeSession.sets.map(set => set.id));
    const newSession = (await snapshot(page)).sets.filter(set => !existingIds.has(set.id) && ![...muscleRows, ...changedDayRows].some(row => row.id === set.id));
    assert.deepEqual(newSession.sort((a, b) => a.position - b.position).map(set => [set.exercise, set.kg, set.reps]), [
      ['bench', 40, 8], ['machine', 25, 10], ['goblet', 16, 10], ['goblet', 16, 9], ['row', 20, 12], ['row', 20, 11],
    ]);
    console.log('OK the questionnaire opens either strength session and all six ordered sets survive an offline reload');

    await page.clock.setFixedTime(new Date('2031-01-08T12:00:00Z'));
    await choice(journal(page), it.exercise).selectOption('trapBar');
    await button(journal(page), it.add).click();
    await expect(history(page)).toHaveCount(24);
    await choice(journal(page), it.week).selectOption('2031-01-06');
    await expect(history(page)).toHaveCount(1);
    await expect(page.locator('.journal-chart')).toContainText('400 kg');
    await choice(journal(page), it.week).selectOption('');
    await expect(history(page)).toHaveCount(24);
    console.log('OK selecting a journal week filters both recorded sets and the equipment chart');

    for (const locale of ['de', 'en', 'it']) {
      const translated = require('../src/locales/journal-' + locale + '.json');
      await page.locator('.language-picker select').selectOption(locale);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.getByRole('heading', { name: translated.heading, exact: true })).toBeVisible();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    assert.deepEqual(errors, []);
    console.log('OK Italian, German and English at 360 px; no uncaught page errors');
  } finally {
    if (ctx) await ctx.close();
    await new Promise(resolve => server.httpServer.close(resolve));
    await rm(profile, { recursive: true, force: true });
  }
}

verify().catch(error => { console.error(error); process.exitCode = 1; });
