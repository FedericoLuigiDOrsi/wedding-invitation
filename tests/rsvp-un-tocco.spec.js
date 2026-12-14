import { test, expect } from '@playwright/test';

// F37: invio a un tocco con il link personale. Rete interamente simulata con page.route: nessuna chiamata vera ad Airtable, nessun codice vero.
const nucleo = extra => ({ ok: true, cognome: 'Rinaldi', componenti: 3, risposta: null, ...extra });

async function openInvite(page, body = nucleo(), { failFirst = 0, url = '/?i=hdt268', quick = true } = {}) {
  const sent = [];
  await page.route('**/api/nucleo?**', route => route.fulfill({ json: body }));
  await page.route('**/__rsvp', route => {
    sent.push(route.request().postDataJSON());
    if (sent.length <= failFirst) return route.fulfill({ status: 502, json: { ok: false } });
    return route.fulfill({ json: { ok: true, aggiornata: sent.filter((_, i) => i >= failFirst).length > 1 } });
  });
  await page.goto(url);
  await expect(page.locator('#rsvp-stage')).toHaveClass(/is-open/);
  await expect(page.locator('#rsvp-dialog')).toHaveCSS('transform', 'none');
  if (quick && body?.ok && url.includes('i=')) await expect(page.locator('#rsvp-stage')).toHaveAttribute('data-quick', 'on');
  return sent;
}
const yes = page => page.locator('[name="attendance"][value="yes"]');
const no = page => page.locator('[name="attendance"][value="no"]');

async function expectSubmitAfterFields(page) {
  const submit = page.locator('#rsvp-submit');
  await expect(submit).toBeVisible();
  const order = await submit.evaluate(button => {
    const fields = [...document.querySelectorAll('#rsvp-form input:not([name="website"]), #rsvp-form textarea')].filter(field => field.getClientRects().length);
    return fields.every(field => Boolean(field.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING) && field.getBoundingClientRect().bottom <= button.getBoundingClientRect().top);
  });
  expect(order, 'Invia/Aggiorna segue tutti i campi visibili, nel DOM e nello schermo').toBe(true);
}


test('INV-RSVP-006 F37 · «Ci saremo» con il link personale: conferma subito e la lettera si chiude, nessun «Invia»', async ({ page }) => {
  const sent = await openInvite(page);
  await expect(page.locator('#rsvp-submit')).toBeHidden();
  await yes(page).tap();
  await expect(page.locator('#rsvp-status')).toHaveText('Fatto! Abbiamo segnato 3 persone.');
  await expect(page.locator('#rsvp-status')).toHaveAttribute('aria-live', 'polite');
  await expect(page.locator('#rsvp-quick-edit')).toBeVisible();
  expect((await page.locator('#rsvp-quick-edit').boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(page.locator('#rsvp-stage')).toHaveClass(/is-sealed/, { timeout: 6000 });
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  await expect(page.locator('#rsvp-quick-edit')).toBeHidden();
  expect(sent).toEqual([{ token: 'HDT268', name: 'Rinaldi', attendance: 'yes', people: 3, children: 0, allergies: '', notes: '', website: '' }]);
});

test('INV-RSVP-006 F37 · «Non potremo» parte allo stesso modo, con zero persone', async ({ page }) => {
  const sent = await openInvite(page);
  await no(page).tap();
  await expect(page.locator('#rsvp-status')).toHaveText('Fatto! Abbiamo segnato che non potrete esserci.');
  await expect(page.locator('#rsvp-stage')).toHaveClass(/is-sealed/, { timeout: 6000 });
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ token: 'HDT268', name: 'Rinaldi', attendance: 'no', people: 0, children: 0, allergies: '', notes: '', website: '' });
});

test('INV-RSVP-006 F37 · nucleo di una sola persona: «una persona»', async ({ page }) => {
  await openInvite(page, nucleo({ componenti: 1 }));
  await yes(page).tap();
  await expect(page.locator('#rsvp-status')).toHaveText('Fatto! Abbiamo segnato una persona.');
});

test('INV-RSVP-006 F37 · «Modifica» durante la conferma ferma la busta: modulo compilato, il secondo invio aggiorna la stessa riga', async ({ page }) => {
  const sent = await openInvite(page);
  await yes(page).tap();
  await page.locator('#rsvp-quick-edit').tap();
  await expect(page.locator('#rsvp-form')).not.toHaveAttribute('data-state', 'success');
  await expect(page.locator('#rsvp-stage')).not.toHaveClass(/is-sealed/);
  await expect(page.locator('#rsvp-submit')).toBeVisible();
  await expect(page.locator('#rsvp-submit')).toHaveText('Aggiorna');
  await expectSubmitAfterFields(page);
  await expect(yes(page)).toBeChecked();
  await page.locator('#children').fill('1');
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-status')).toHaveText('Grazie, abbiamo aggiornato la vostra risposta.');
  expect(sent).toHaveLength(2);
  expect(sent[1]).toMatchObject({ token: 'HDT268', name: 'Rinaldi', attendance: 'yes', people: 3, children: 1 });
});

test('INV-RSVP-006 F37 · invio fallito: la scheda torna con l’errore, la scelta resta e «Riprovate l’invio» manda lo stesso payload', async ({ page }) => {
  const sent = await openInvite(page, nucleo(), { failFirst: 1 });
  await yes(page).tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'error');
  await expect(page.locator('#rsvp-status')).toContainText('Non abbiamo ricevuto la conferma');
  await expect(yes(page)).toBeChecked();
  await expect(page.locator('#rsvp-quick-edit')).toBeHidden();
  await expect(page.locator('#rsvp-stage')).not.toHaveClass(/is-sealed/);
  const retry = page.locator('#rsvp-submit');
  await expect(retry).toBeVisible();
  await expect(retry).toHaveText('Riprovate l’invio');
  await expectSubmitAfterFields(page);
  await retry.tap();
  await expect(page.locator('#rsvp-stage')).toHaveClass(/is-sealed/, { timeout: 6000 });
  expect(sent).toHaveLength(2);
  expect(sent[1]).toEqual(sent[0]);
});

test('INV-RSVP-006 F37 · senza codice resta il modulo completo con «Invia»: scegliere non invia', async ({ page }) => {
  const sent = await openInvite(page, undefined, { url: '/', quick: false });
  await expect(page.locator('#rsvp-stage')).toHaveAttribute('data-quick', 'off');
  await yes(page).tap();
  await expect(page.locator('#rsvp-submit')).toBeVisible();
  await page.waitForTimeout(2200);
  expect(sent).toEqual([]);
  await expect(page.locator('#rsvp-stage')).not.toHaveClass(/is-sealed/);
});

test('INV-RSVP-006 F37 · «Aggiungi allergie o un messaggio» o un campo toccato tolgono l’invio rapido: si dettaglia e si invia con «Invia»', async ({ page }) => {
  const sent = await openInvite(page);
  await page.locator('#rsvp-extras-toggle').scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');   // il modulo della card si scarica vicino al blocco
  await page.locator('#rsvp-extras-toggle').tap();
  await expect(page.locator('#rsvp-stage')).toHaveAttribute('data-quick', 'off');
  await page.getByLabel('Allergie o intolleranze').fill('glutine');
  await expectSubmitAfterFields(page);
  await yes(page).tap();
  await page.waitForTimeout(2200);
  expect(sent).toEqual([]);
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-stage')).toHaveClass(/is-sealed/, { timeout: 6000 });
  expect(sent[0]).toMatchObject({ attendance: 'yes', people: 3, allergies: 'glutine' });
});

test('INV-RSVP-006 F37 · da tastiera la scelta non invia da sola: compare «Invia»', async ({ page }) => {
  const sent = await openInvite(page);
  await yes(page).focus();
  await page.keyboard.press('Space');
  await expect(yes(page)).toBeChecked();
  await expectSubmitAfterFields(page);
  await page.waitForTimeout(2200);
  expect(sent).toEqual([]);
});

test('INV-RSVP-006 F37 · con una risposta già data niente invio rapido: «Modifica la risposta» e «Aggiorna»', async ({ page }) => {
  const risposta = { nome: 'Maria Rosa', partecipa: true, persone: 3, bambini: 0, allergie: '', messaggio: '', data: '2026-10-29T10:00:00.000Z' };
  const sent = await openInvite(page, nucleo({ risposta }), { quick: false });
  await expect(page.locator('#rsvp-stage')).toHaveAttribute('data-quick', 'off');
  await page.locator('#rsvp-edit').tap();
  await no(page).tap();
  await page.waitForTimeout(2200);
  expect(sent).toEqual([]);
  await expect(page.locator('#rsvp-submit')).toHaveText('Aggiorna');
  await expectSubmitAfterFields(page);
});

test('INV-RSVP-006 F37 · honeypot compilato: nessun invio rapido riuscito, il payload porta il campo', async ({ page }) => {
  const sent = await openInvite(page);
  await page.evaluate(() => { document.querySelector('[name="website"]').value = 'spam'; });
  await yes(page).tap();
  await expect(page.locator('#rsvp-stage')).toHaveClass(/is-sealed/, { timeout: 6000 });
  expect(sent[0].website).toBe('spam');   // il rifiuto è lato server (functions/api/rsvp.js), invariato
});


test('INV-RSVP-001 · tornando alla card dal modulo lungo Invia resta dopo i campi', async ({ page }) => {
  await page.goto('/?prova&intro=0&modulo=pagina');
  await expect(page.locator('#rsvp-submit')).toBeEnabled();
  await expect(page.locator('html')).toHaveAttribute('data-modulo', 'pagina');
  await page.locator('.variants-toggle').click();
  await page.locator('[name="variant-modulo"][value="card"]').check();
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).toHaveAttribute('data-modulo', 'card');
  await page.locator('#rsvp-extras-toggle').click();
  await expect(page.locator('#notes')).toBeVisible();
  await expectSubmitAfterFields(page);
});
