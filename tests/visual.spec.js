import { test, expect } from '@playwright/test';

// Evidenze di fase 1: nessuna baseline viene creata o aggiornata.
// Un confronto di regressione richiederà screenshot approvati da Federico.
// Quando autorizzato, usare una tolleranza esplicita maxDiffPixelRatio: 0.01.
test('Pagina statica · evidenza visiva senza modifica di baseline', async ({ page }, testInfo) => {
  await page.clock.install({ time: new Date('2026-10-12T09:59:59Z') });
  await page.clock.pauseAt(new Date('2026-10-12T10:00:00Z'));
  await page.goto('/');
  await expect(page.locator('#countdown')).toBeVisible();
  const screenshot = await page.screenshot({ path: testInfo.outputPath('pagina-statica.png'), fullPage: true });
  await testInfo.attach('pagina-statica', { body: screenshot, contentType: 'image/png' });
});
