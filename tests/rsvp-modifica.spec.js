import { test, expect } from '@playwright/test';

// F18: modifica della risposta dal link personale. Rete interamente simulata con page.route: nessuna chiamata vera ad Airtable.
const risposta = { nome: 'Maria Rosa', partecipa: true, persone: 3, bambini: 1, allergie: 'glutine', messaggio: 'Non vediamo l’ora', data: '2026-10-29T10:00:00.000Z' };
const nucleo = extra => ({ ok: true, cognome: 'Rinaldi', componenti: 3, risposta: null, ...extra });

async function openInvite(page, body, { status = 200, float = false } = {}) {
  const sent = [];
  await page.route('**/api/nucleo?**', route => route.fulfill({ status, json: body }));
  await page.route('**/__rsvp', route => { sent.push(route.request().postDataJSON()); return route.fulfill({ json: { ok: true, aggiornata: sent.length > 1 } }); });
  // F35: card in pagina (predefinita); con float il link personale apre da solo la finestra modale.
  await page.goto(float ? '/?prova&modulo=float&i=hdt268' : '/?i=hdt268');
  await expect(page.locator('#rsvp-stage')).toHaveClass(/is-open/);
  await expect(page.locator('#rsvp-dialog')).toHaveCSS('transform', 'none'); // finita l'entrata
  return sent;
}

test('INV-RSVP-005 · link con risposta esistente: scheda «Avete già risposto» al posto del modulo', async ({ page }) => {
  await openInvite(page, nucleo({ risposta }));
  const card = page.locator('#rsvp-existing');
  await expect(card).toBeVisible();
  await expect(card.getByRole('heading', { name: 'Avete già risposto' })).toBeVisible();
  await expect(card).toContainText('Ci saremo: 3 persone, di cui 1 bambino.');
  await expect(card).toContainText('Allergie: glutine');
  await expect(card).toContainText('Messaggio: Non vediamo l’ora');
  await expect(card).toContainText('Risposta del 29 ottobre');
  await expect(page.locator('#rsvp-form')).toBeHidden();
  for (const id of ['#rsvp-edit', '#rsvp-keep']) expect((await page.locator(id).boundingBox()).height).toBeGreaterThanOrEqual(44);
  await page.locator('#rsvp-keep').tap();
  await expect(page.locator('#rsvp-kept')).toContainText('la vostra risposta è al sicuro');
  await expect(page.locator('#rsvp-form')).toBeHidden();
});

test('INV-RSVP-005 · «Modifica la risposta» apre il modulo compilato e l’invio porta il codice e dice «aggiornata»', async ({ page }) => {
  const sent = await openInvite(page, nucleo({ risposta }));
  await page.locator('#rsvp-edit').tap();
  await expect(page.locator('#rsvp-form')).toBeVisible();
  await expect(page.locator('#rsvp-existing')).toBeHidden();
  await expect(page.getByLabel('Nome e cognome')).toHaveValue('Maria Rosa');
  await expect(page.locator('[name="attendance"][value="yes"]')).toBeChecked();
  await expect(page.locator('#people')).toHaveValue('3');
  await expect(page.locator('#children')).toHaveValue('1');
  await expect(page.getByLabel('Allergie o intolleranze')).toHaveValue('glutine');
  await expect(page.getByLabel('Un messaggio per gli sposi')).toHaveValue('Non vediamo l’ora');
  await page.getByLabel('Allergie o intolleranze').fill('glutine e noci');
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  await expect(page.locator('#rsvp-status')).toHaveText('Grazie, abbiamo aggiornato la vostra risposta.');
  await expect(page.locator('#rsvp-stage')).toHaveClass(/is-sealed/);
  await expect(page.locator('.env-thanks')).toContainText('abbiamo aggiornato la vostra risposta');
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ token: 'HDT268', name: 'Maria Rosa', attendance: 'yes', people: 3, children: 1, allergies: 'glutine e noci' });
});

test('INV-RSVP-005 · senza risposta il modulo è quello di sempre, e dopo il primo invio un secondo invio aggiorna', async ({ page }) => {
  const sent = await openInvite(page, nucleo());
  await expect(page.locator('#rsvp-existing')).toBeHidden();
  await expect(page.locator('#rsvp-form')).toBeVisible();
  await expect(page.locator('#rsvp-for')).toContainText('Invito per Rinaldi');
  await page.locator('[name="attendance"][value="yes"]').tap();   // F37: con il link personale la scelta invia da sola (vedi rsvp-un-tocco.spec.js)
  await expect(page.locator('#rsvp-status')).toHaveText('Grazie, la vostra risposta è arrivata.');
  const reopen = page.locator('#rsvp-reopen');
  await expect(reopen).toBeVisible();
  expect((await reopen.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await reopen.tap();
  await expect(page.locator('#rsvp-form')).not.toHaveAttribute('data-state', 'success');
  await expect(page.getByLabel('Nome e cognome')).toHaveValue('Rinaldi');
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-status')).toHaveText('Grazie, abbiamo aggiornato la vostra risposta.');
  expect(sent).toHaveLength(2);
  expect(sent.every(payload => payload.token === 'HDT268')).toBe(true);
});

test('INV-RSVP-005 · se /api/nucleo non risponde il modulo funziona come prima', async ({ page }) => {
  await openInvite(page, { ok: false }, { status: 404 });
  await expect(page.locator('#rsvp-existing')).toBeHidden();
  await expect(page.locator('#rsvp-form')).toBeVisible();
  await page.getByLabel('Nome e cognome').fill('Maria Rossi');
  await page.locator('[name="attendance"][value="no"]').tap();
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-status')).toHaveText('Grazie, la vostra risposta è arrivata.');
  await expect(page.locator('#rsvp-reopen')).toBeHidden();
});

// F17 + F18: la busta si ritira quando si riapre il modulo, e un secondo invio la richiude.
test('INV-RSVP-003 · dopo la busta «Modificare ancora» riporta il modulo nel flusso e un secondo invio richiude la busta', async ({ page }) => {
  await openInvite(page, nucleo());
  const slot = page.locator('#rsvp-stage');
  const form = page.locator('#rsvp-form');
  await page.locator('[name="attendance"][value="yes"]').tap();   // F37: con il link personale la scelta invia da sola (vedi rsvp-un-tocco.spec.js)
  await expect(slot).toHaveClass(/is-sealed/);
  await expect(page.locator('.env-closed')).toHaveCSS('opacity', '1', { timeout: 6000 });
  await page.locator('#rsvp-reopen').tap();
  await expect(slot).not.toHaveClass(/is-sealed/);
  await expect(page.locator('.rsvp-envelope')).toHaveCSS('opacity', '0');
  await expect(form).toHaveCSS('opacity', '1');
  await expect(page.locator('#rsvp-dialog')).toBeVisible();
  await page.locator('#rsvp-submit').tap();
  await expect(slot).toHaveClass(/is-sealed/);
  await expect(page.locator('.env-thanks')).toContainText('abbiamo aggiornato la vostra risposta');
  await expect(page.locator('.env-closed')).toHaveCSS('opacity', '1', { timeout: 6000 });
});

// F35: finestra flottante aperta dal link personale e chiusa senza perdere nulla.
test('INV-RSVP-006 · dal link ?i= la finestra si apre da sola; Esc la chiude e il focus torna al pulsante in pagina', async ({ page }) => {
  await openInvite(page, nucleo(), { float: true });
  await expect(page.locator('#rsvp-dialog')).toHaveAttribute('role', 'dialog');
  await expect(page.locator('#rsvp-dialog')).toHaveAttribute('aria-modal', 'true');
  await expect(page.locator('#rsvp-dialog')).toHaveAccessibleName('Ci sarete?');
  expect(await page.evaluate(() => document.getElementById('menu-toggle').closest('[inert]') !== null)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.locator('#rsvp-stage')).toBeHidden();
  await expect(page.locator('#rsvp-open')).toBeFocused();
  await page.locator('#rsvp-open').tap();
  await expect(page.locator('#rsvp-dialog')).toBeVisible();
  await expect(page.getByLabel('Nome e cognome')).toHaveValue('Rinaldi');
});

test('INV-RSVP-006 · il pulsante flottante «Conferma presenza» apre la finestra e chiude il menu aperto', async ({ page }) => {
  await page.goto('/?prova&intro=0&modulo=float');
  await page.locator('#menu-toggle').tap();
  await expect(page.locator('#menu-sheet')).toHaveClass(/is-open/);
  await page.locator('#menu-sheet .sheet-close').tap();
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('#float-cta')).toHaveText('Conferma presenza');
  await page.locator('#float-cta').tap();
  await expect(page.locator('#rsvp-stage')).toHaveClass(/is-open/);
  await expect(page.locator('#menu-sheet')).not.toHaveClass(/is-open/);
});

test('INV-RSVP-006 · con dati inseriti la chiusura chiede conferma; senza dati chiude subito', async ({ page }) => {
  await openInvite(page, nucleo(), { float: true });
  await page.locator('#rsvp-close').tap();
  await expect(page.locator('#rsvp-stage')).toBeHidden();
  await page.locator('#rsvp-open').tap();
  await expect(page.locator('#rsvp-dialog')).toBeVisible();
  await page.getByLabel('Nome e cognome').fill('Maria Verdi');
  await page.keyboard.press('Escape');
  await expect(page.locator('#rsvp-discard')).toBeVisible();
  await expect(page.locator('#rsvp-discard-keep')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#rsvp-discard')).toBeHidden();
  await expect(page.getByLabel('Nome e cognome')).toHaveValue('Maria Verdi');
  await page.locator('#rsvp-close').tap();
  await page.locator('#rsvp-discard-leave').tap();
  await expect(page.locator('#rsvp-stage')).toBeHidden();
});

test('INV-RSVP-006 · il focus resta dentro la finestra (Tab e Maiusc+Tab ciclano)', async ({ page }) => {
  await openInvite(page, nucleo(), { float: true });
  const inside = () => page.evaluate(() => Boolean(document.activeElement?.closest('#rsvp-stage')));
  for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); expect(await inside()).toBe(true); }
  for (let i = 0; i < 16; i++) { await page.keyboard.press('Shift+Tab'); expect(await inside()).toBe(true); }
});

test('INV-RSVP-006 · senza intro né ritardi la finestra entra nello schermo a 390×844 e 320×640, senza scroll orizzontale né tagli', async ({ page }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 640 }]) {
    await page.setViewportSize(viewport);
    await openInvite(page, nucleo(), { float: true });
    const box = await page.locator('#rsvp-dialog').evaluate(el => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, over: el.scrollHeight > el.clientHeight, w: innerWidth, h: innerHeight, doc: document.documentElement.scrollWidth }; });
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(box.w);
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.bottom).toBeLessThanOrEqual(box.h);
    expect(box.doc).toBeLessThanOrEqual(box.w);
    // i due contatori non si sovrappongono
    const counters = await page.locator('#rsvp-form .counter').evaluateAll(nodes => nodes.map(n => { const r = n.querySelector('.stepper').getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }));
    expect(counters[0].r <= counters[1].l || counters[0].b <= counters[1].t, 'i contatori non si sovrappongono').toBe(true);
    // con il nome del nucleo sopra, a 320×640 la scheda può scorrere dentro di sé (un solo scorrimento); a 390×844 sta intera
    if (viewport.height > 700) expect(box.over, 'a 390×844 il modulo sta senza scorrere').toBe(false);
    await page.keyboard.press('Escape');
    await expect(page.locator('#rsvp-stage')).toBeHidden();
  }
});

test('INV-RSVP-006 · variante «In pagina» del pannello ?prova: il modulo torna nella sezione, senza finestra', async ({ page }) => {
  await page.goto('/?prova&intro=0&modulo=pagina');
  await expect(page.locator('html')).toHaveAttribute('data-modulo', 'pagina');
  await expect(page.locator('.rsvp-short')).toBeHidden();
  await expect(page.locator('#rsvp-form')).toBeVisible();
  expect(await page.locator('#rsvp-form').evaluate(el => Boolean(el.closest('section[aria-labelledby]')))).toBe(true);
  await expect(page.locator('#rsvp-dialog')).not.toHaveAttribute('role', 'dialog');
  await expect(page.locator('#allergies')).toBeVisible();
});

// F35: card in pagina, predefinita.
test('INV-RSVP-007 · card in pagina: nessun dialog, il link ?i= la compila senza oscurare nulla', async ({ page }) => {
  await openInvite(page, nucleo());
  await expect(page.locator('html')).toHaveAttribute('data-modulo', 'card');
  await expect(page.locator('#rsvp-dialog')).not.toHaveAttribute('aria-modal', 'true');
  await expect(page.getByLabel('Nome e cognome')).toHaveValue('Rinaldi');
  expect(await page.evaluate(() => document.getElementById('menu-toggle').closest('[inert]') !== null)).toBe(false);
  expect(await page.evaluate(() => document.body.classList.contains('sheet-scroll-locked'))).toBe(false);
});

test('INV-RSVP-007 · all’invio l’intera card si rimpicciolisce nella busta, che resta in pagina con «Modificare ancora»', async ({ page }) => {
  await openInvite(page, nucleo());
  const before = await page.locator('#rsvp-dialog').boundingBox();
  await page.locator('[name="attendance"][value="yes"]').tap();   // F37: con il link personale la scelta invia da sola (vedi rsvp-un-tocco.spec.js)
  await expect(page.locator('#rsvp-stage')).toHaveClass(/is-sealed/);
  await expect(page.locator('.env-closed')).toHaveCSS('opacity', '1', { timeout: 6000 });
  await expect(page.locator('.env-thanks')).toContainText('la vostra risposta è arrivata');
  await expect(page.locator('#rsvp-dialog')).toHaveCSS('visibility', 'hidden', { timeout: 6000 });
  expect(before.height).toBeGreaterThan(300);
  const room = await page.locator('#rsvp-stage').boundingBox();
  expect(room.height, 'la sezione si stringe sulla busta').toBeLessThan(before.height + 200);
  await expect(page.locator('#rsvp-reopen')).toBeVisible({ timeout: 6000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
