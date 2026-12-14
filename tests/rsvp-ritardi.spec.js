import { test, expect } from '@playwright/test';

// F51 scheda 4, comportamento (A1, B1, C1, D1, H1, I1). Rete interamente simulata con page.route: nessuna chiamata vera, nessun codice vero.
const nucleo = extra => ({ ok: true, cognome: 'Rinaldi', componenti: 3, risposta: null, ...extra });
const risposta = { nome: 'Maria Rosa', partecipa: true, persone: 3, bambini: 1, allergie: 'glutine', messaggio: 'Non vediamo l’ora', data: '2026-10-29T10:00:00.000Z' };

// La richiesta completa a /api/nucleo resta ferma finché la prova non chiama arrive().
async function openInvite(page, { body = nucleo(), status = 200, held = false, url = '/?i=hdt268', updated } = {}) {
  const sent = [];
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/api/nucleo?**', async route => {
    if (held && !route.request().url().includes('rapido')) await gate;
    await route.fulfill({ status, json: body });
  });
  await page.route('**/__rsvp', route => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ json: { ok: true, aggiornata: updated ?? sent.length > 1 } });
  });
  await page.goto(url);
  await expect(page.locator('#rsvp-submit')).toBeEnabled();
  const arrive = async () => {
    const answered = page.waitForResponse(response => response.url().includes('/api/nucleo') && !response.url().includes('rapido'));
    release();
    await answered;
  };
  return { sent, arrive };
}
const yes = page => page.locator('[name="attendance"][value="yes"]');
const no = page => page.locator('[name="attendance"][value="no"]');
const stage = page => page.locator('#rsvp-stage');

test('INV-RSVP-006 A1 · «Sì» toccato prima che arrivi l’invito, senza scrivere altro: «Invia» resta e invia', async ({ page }) => {
  const { sent, arrive } = await openInvite(page, { held: true });
  await yes(page).tap();
  await arrive();
  await expect(page.locator('#rsvp-for')).toContainText('Invito per Rinaldi');
  await expect(stage(page)).toHaveAttribute('data-quick', 'off');
  await expect(page.locator('#rsvp-submit')).toBeVisible();
  await expect(yes(page)).toBeChecked();
  await expect(page.locator('#name')).toHaveValue('Rinaldi');
  expect(sent).toEqual([]);
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  expect(sent).toHaveLength(1);
});

test('INV-RSVP-005 A1 · scelta fatta e poi arriva una risposta già data: resta il modulo con «Aggiorna», la scelta nuova e le allergie salvate', async ({ page }) => {
  const { sent, arrive } = await openInvite(page, { held: true, body: nucleo({ risposta }), updated: true });
  await no(page).tap();
  await arrive();
  await expect(page.locator('#rsvp-submit')).toHaveText('Aggiorna');
  await expect(page.locator('#rsvp-form')).toBeVisible();
  await expect(page.locator('#rsvp-existing')).toBeHidden();
  await expect(page.locator('#rsvp-for')).toBeVisible();
  await expect(no(page)).toBeChecked();
  await expect(page.locator('#allergies')).toHaveValue('glutine');
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-status')).toHaveText('Grazie, abbiamo aggiornato la vostra risposta.');
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ attendance: 'no', allergies: 'glutine' });
  expect(sent[0]).not.toHaveProperty('cieco');
});

test('INV-RSVP-005 B1 · l’invito in ritardo non sovrascrive nome e persone già scritti', async ({ page }) => {
  const { arrive } = await openInvite(page, { held: true });
  await page.locator('#name').fill('Giulia Rinaldi');
  for (let i = 0; i < 3; i++) await page.locator('.step[data-for="people"][data-step="1"]').tap();
  await arrive();
  await expect(page.locator('#rsvp-for')).toContainText('Invito per Rinaldi');
  await expect(page.locator('#name')).toHaveValue('Giulia Rinaldi');
  await expect(page.locator('#people')).toHaveValue('4');
});

test('INV-RSVP-005 B1 · i campi non toccati si compilano lo stesso', async ({ page }) => {
  const { arrive } = await openInvite(page, { held: true });
  await page.locator('#name').fill('Giulia Rinaldi');
  await arrive();
  await expect(page.locator('#people')).toHaveValue('3');
  await expect(page.locator('#name')).toHaveValue('Giulia Rinaldi');
});

test('INV-RSVP-005 B1 · con una risposta già data, meno persone scritte a mano non lasciano più bambini che persone', async ({ page }) => {
  const { arrive } = await openInvite(page, { held: true, body: nucleo({ risposta: { ...risposta, bambini: 2 } }) });
  await page.locator('#people').fill('1');
  await arrive();
  await expect(page.locator('#rsvp-submit')).toHaveText('Aggiorna');
  await expect(page.locator('#people')).toHaveValue('1');
  await expect(page.locator('#children')).toHaveValue('1');
});

// Il file della finestra (rsvp-float) arriva a parte: il comando delle allergie non deve dipendere da lui.
for (const [caso, handler] of [
  ['non arriva mai', route => route.abort()],
  ['è in ritardo', () => new Promise(() => {})],
]) {
  test(`INV-RSVP-001 C1 F47 · se il file del modulo ${caso}, il primo tocco apre allergie e messaggio`, async ({ page }) => {
    await page.route(/\/rsvp-float(-[\w-]+)?\.js/, handler);
    await openInvite(page, { url: '/' });
    const toggle = page.locator('#rsvp-extras-toggle');
    await toggle.tap();
    await expect(page.locator('#allergies')).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#allergies')).toBeFocused();
    await toggle.tap();
    await expect(page.locator('#allergies')).toBeHidden();
  });
}

test('INV-RSVP-001 C1 F47 · con il file del modulo arrivato, un tocco apre e non richiude', async ({ page }) => {
  await openInvite(page, { url: '/' });
  await page.locator('#rsvp-extras-toggle').scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  await page.locator('#rsvp-extras-toggle').tap();
  await expect(page.locator('#allergies')).toBeVisible();
});

test('INV-RSVP-005 C1 · allergie salvate visibili in «Modifica» anche senza il file del modulo', async ({ page }) => {
  await page.route(/\/rsvp-float(-[\w-]+)?\.js/, route => route.abort());
  await openInvite(page, { body: nucleo({ risposta }) });
  await page.locator('#rsvp-edit').tap();
  await expect(page.locator('#allergies')).toBeVisible();
  await expect(page.locator('#allergies')).toHaveValue('glutine');
});

test('INV-RSVP-006 D1 · risposta precedente illeggibile: niente invio a un tocco, e l’invio si dichiara «alla cieca»', async ({ page }) => {
  const { sent } = await openInvite(page, { body: nucleo({ rispostaIgnota: true }), updated: true });
  await expect(page.locator('#rsvp-for')).toContainText('Invito per Rinaldi');
  await expect(stage(page)).toHaveAttribute('data-quick', 'off');
  await yes(page).tap();
  await expect(page.locator('#rsvp-submit')).toBeVisible();
  await page.waitForTimeout(2200);
  expect(sent).toEqual([]);
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  expect(sent[0]).toMatchObject({ token: 'HDT268', cieco: true });
  // La riga salvata aveva già qualcosa che il sito non ha visto: anche il secondo invio resta alla cieca.
  await page.locator('#rsvp-reopen').tap();
  await page.locator('#rsvp-submit').tap();
  await expect.poll(() => sent.length).toBe(2);
  expect(sent[1].cieco).toBe(true);
});

test('INV-RSVP-006 D1 · invio prima che arrivi l’invito: si dichiara «alla cieca»', async ({ page }) => {
  const { sent } = await openInvite(page, { held: true });
  await page.locator('#name').fill('Giulia Rinaldi');
  await yes(page).tap();
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  expect(sent[0].cieco).toBe(true);
});

test('INV-RSVP-006 D1 · /api/nucleo fallito: si dichiara «alla cieca», anche se il server risponde che era la prima risposta', async ({ page }) => {
  const { sent } = await openInvite(page, { body: { ok: false }, status: 502, updated: false });
  await page.locator('#name').fill('Giulia Rinaldi');
  await yes(page).tap();
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  expect(sent[0].cieco).toBe(true);
  await page.evaluate(() => { document.querySelector('#rsvp-reopen').click(); });
  await page.locator('#rsvp-submit').tap();
  await expect.poll(() => sent.length).toBe(2);
  // «Prima risposta» arriva anche se il server non ha trovato il nucleo: non basta a dire che non c’è niente di salvato.
  expect(sent[1].cieco).toBe(true);
});

test('INV-RSVP-005 D1 · senza codice di invito il campo «cieco» non esiste', async ({ page }) => {
  const { sent } = await openInvite(page, { url: '/' });
  await page.locator('#name').fill('Giulia Rinaldi');
  await yes(page).tap();
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  expect(sent[0]).not.toHaveProperty('cieco');
});

test('INV-RSVP-005 H1 · dopo «Va bene così» si può ancora modificare la risposta', async ({ page }) => {
  await openInvite(page, { body: nucleo({ risposta }) });
  await page.locator('#rsvp-keep').tap();
  await expect(page.locator('#rsvp-kept')).toContainText('la vostra risposta è al sicuro');
  await expect(page.locator('#rsvp-keep')).toBeHidden();
  await expect(page.locator('#rsvp-existing-ask')).toBeHidden();
  const edit = page.locator('#rsvp-edit');
  await expect(edit).toBeVisible();
  expect((await edit.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await edit.tap();
  await expect(page.locator('#rsvp-form')).toBeVisible();
  await expect(page.locator('#rsvp-existing')).toBeHidden();
});

for (const [caso, url] of [['senza codice', '/'], ['con il link personale', '/?i=hdt268']]) {
  test(`INV-RSVP-002 I1 · Invio da tastiera sul nome (${caso}) chiude la tastiera: niente errori, niente invio`, async ({ page }) => {
    const { sent } = await openInvite(page, { url });
    if (url !== '/') await expect(stage(page)).toHaveAttribute('data-quick', 'on');
    const name = page.locator('#name');
    await name.fill('Giulia Rinaldi');
    await name.press('Enter');
    await expect(name).not.toBeFocused();
    await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'initial');
    await expect(page.locator('#attendance-error')).toBeHidden();
    await expect(name).toHaveAttribute('enterkeyhint', 'done');
    expect(sent).toEqual([]);
  });
}
