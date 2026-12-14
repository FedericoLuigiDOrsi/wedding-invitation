import { test, expect } from '@playwright/test';

// F53: tre lingue (IT, EN, ES) in una sola pagina. Rete simulata con page.route: nessuna chiamata vera ad Airtable.
const risposta = { nome: 'Maria Rosa', partecipa: true, persone: 3, bambini: 1, allergie: 'glutine', messaggio: '', data: '2026-10-29T10:00:00.000Z' };
const nucleo = extra => ({ ok: true, cognome: 'Rinaldi', componenti: 3, risposta: null, ...extra });
const choose = (page, name, where = '.hero .lang-switch') => page.locator(where).getByRole('button', { name, exact: true }).click();

test('INV-LANG-001 · selettore in prima schermata: un tocco cambia testi, lingua della pagina e titolo', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await expect(page.locator('.hero .lang-switch')).toBeVisible();
  await choose(page, 'English');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle('Arturo & Kira · 22 May 2027');
  await expect(page.locator('.hero .eyebrow')).toHaveText('We’re getting married');
  await expect(page.locator('#countdown-title')).toHaveText('Forever begins in…');
  await expect(page.locator('#date-title')).toHaveText('Saturday 22 May 2027');
  await expect(page.locator('#menu-toggle')).toHaveAttribute('aria-label', 'Open the menu');
  await expect(page.locator('.hero .lang-switch').getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#google-calendar')).toHaveAttribute('href', /text=Wedding\+of\+Arturo\+and\+Kira/);
  for (const button of await page.locator('.hero .lang-choice').all()) expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('INV-LANG-001 · selettore nel menu: indice, chiusura e modulo nella lingua scelta', async ({ page }) => {
  await page.goto('/');
  await page.locator('#menu-toggle').click();
  await choose(page, 'Español', '#menu-sheet');
  const sheet = page.locator('#menu-sheet');
  await expect(sheet.locator('.menu-link').first()).toContainText('Cuándo');
  await expect(sheet.getByRole('button', { name: 'Cerrar', exact: true })).toBeVisible();
  await expect(page.locator('#menu-toggle')).toHaveAttribute('aria-label', 'Cerrar el menú');
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu-toggle')).toHaveAttribute('aria-label', 'Abrir el menú');
  await expect(page.getByLabel('Nombre y apellido')).toBeAttached();
  await expect(page.locator('#rsvp-submit')).toHaveText('Enviar');
});

test('INV-LANG-001 · errori del modulo e stato seguono il cambio di lingua', async ({ page }) => {
  await page.goto('/');
  await choose(page, 'English');
  await page.locator('#rsvp-submit').click();
  await expect(page.locator('#name-error')).toHaveText('Please enter your full name.');
  await page.evaluate(() => scrollTo(0, 0));
  await choose(page, 'Español');
  await expect(page.locator('#name-error')).toHaveText('Escriban nombre y apellido.');
  await expect(page.locator('#rsvp-status')).toHaveText('Revisen los campos señalados antes de enviar.');
});

test('INV-LANG-001 · scheda «Avete già risposto»: righe, conteggi e data nella lingua, anche dopo il cambio', async ({ page }) => {
  await page.route('**/api/nucleo?**', route => route.fulfill({ json: nucleo({ risposta, lingua: 'es' }) }));
  await page.goto('/?i=hdt268');
  const card = page.locator('#rsvp-existing');
  await expect(card).toContainText('Ahí estaremos: 3 personas, de ellas 1 niño.');
  await expect(card).toContainText('Respuesta del 29 de octubre');
  await expect(card.getByRole('heading', { name: 'Ya han respondido' })).toBeVisible();
  await page.evaluate(() => scrollTo(0, 0));
  await choose(page, 'English');
  await expect(card).toContainText('We’ll be there: 3 guests, including 1 child.');
  await expect(card).toContainText('Allergies: glutine');
  await expect(card).toContainText('Reply from 29 October');
});

test('INV-LANG-003 · link personale: vale la lingua della famiglia in Airtable finché l’ospite non ne sceglie una', async ({ page }) => {
  await page.route('**/api/nucleo?**', route => route.fulfill({ json: nucleo({ lingua: 'en' }) }));
  await page.goto('/?i=hdt268');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#rsvp-for')).toHaveText('Invitation for Rinaldi: 3 guests. You can correct the details below.');
  await choose(page, 'Italiano');
  await page.reload();
  await expect(page.locator('#rsvp-for')).toContainText('Invito per Rinaldi: 3 persone.');
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
});

test.describe('telefono in spagnolo', () => {
  test.use({ locale: 'es-ES' });

  test('INV-LANG-003 · prima visita: si apre nella lingua del telefono', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.locator('.hero .eyebrow')).toHaveText('Nos casamos');
    await expect(page.locator('body')).toBeVisible();
  });

  test('INV-LANG-002 · la scelta fatta a mano resta dopo aver ricaricato e vince sulla lingua del telefono', async ({ page }) => {
    await page.goto('/');
    await choose(page, 'Italiano');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'it');
    await expect(page.locator('.hero .eyebrow')).toHaveText('Ci sposiamo');
    expect(await page.evaluate(() => localStorage.getItem('invito-lingua'))).toBe('it');
  });
});

test.describe('telefono in francese', () => {
  test.use({ locale: 'fr-FR' });
  test('INV-LANG-003 · lingua del telefono diversa da inglese e spagnolo: italiano', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'it');
    await expect(page.locator('.hero .eyebrow')).toHaveText('Ci sposiamo');
  });
});

test.describe('senza JavaScript, telefono in spagnolo', () => {
  test.use({ javaScriptEnabled: false, locale: 'es-ES' });
  test('INV-LANG-001 · senza JavaScript la pagina è visibile in italiano e il selettore non c’è', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'it');
    await expect(page.locator('.hero .eyebrow')).toHaveText('Ci sposiamo');
    await expect(page.locator('.hero .eyebrow')).toBeVisible();
    await expect(page.locator('.hero .lang-switch')).toBeHidden();
  });
});
