import { test as base, expect } from '@playwright/test';

// F40 · il percorso predefinito resta senza tralcio anche dopo il ritiro della prova floreale.
const test = base.extend({
  health: [async ({ page }, use) => {
    const issues = [];
    page.on('pageerror', error => issues.push(error.message));
    page.on('console', message => { if (message.type() === 'error' && !message.location().url.includes('/__rsvp')) issues.push(message.text()); });
    page.on('requestfailed', request => { if (!request.url().includes('/__rsvp')) issues.push(`Richiesta fallita: ${request.url()}`); });
    await use(issues);
    expect(issues, 'Nessun errore JavaScript o asset fallito').toEqual([]);
  }, { auto: true }],
});

test('INV-PERF-001 F34 · senza cornice niente tralcio (F40) e non esiste nulla della ghirlanda né dei fiori sul bordo', async ({ page }, info) => {
  test.skip(info.project.name !== 'ios-webkit');
  const seen = [];
  page.on('request', request => { if (/\/cornice\/(ghirlanda|mazzetto|peonia|cascata|angolo)/.test(request.url())) seen.push(request.url()); });
  await page.goto('/?intro=0');
  await page.evaluate(() => document.fonts.ready);
  for (let y = 0; y < 9000; y += 500) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(60); }
  await page.waitForTimeout(500);
  await expect(page.locator('.cornice-stacco, .cornice-pagina-fiore')).toHaveCount(0);
  await expect(page.locator('.journey-vine')).toHaveCount(0);
  expect(seen).toEqual([]);
});
