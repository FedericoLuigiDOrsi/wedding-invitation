import { test, expect } from '@playwright/test';

// INV-RSVP-008: la pagina /aperto, con una riga per ogni partecipante. Rete simulata con page.route: nessuna richiesta vera.
async function openAperto(page, url = '/aperto?intro=0') {
  const sent = [];
  const nucleo = [];
  await page.route('**/api/nucleo?**', route => { nucleo.push(route.request().url()); return route.fulfill({ json: { ok: true, cognome: 'Rinaldi', componenti: 3, risposta: null } }); });
  await page.route('**/api/album', route => route.fulfill({ json: { unlocked: false } }));
  await page.route('**/__rsvp', route => { sent.push(route.request().postDataJSON()); return route.fulfill({ json: { ok: true } }); });
  await page.goto(url);
  await expect(page.locator('#rsvp-stage')).toHaveClass(/is-open/);
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-aperto', ''); // lo script ha preparato le righe
  return { sent, nucleo };
}
const yes = page => page.locator('[name="attendance"][value="yes"]');
const rows = page => page.locator('#rsvp-aperto .aperto-person');
const add = page => page.getByRole('button', { name: 'Aggiungi persona', exact: true });

test('INV-RSVP-008 · righe partecipanti: una di partenza, fino a 8, mai meno di 1', async ({ page }) => {
  await openAperto(page);
  await yes(page).check();
  await expect(rows(page)).toHaveCount(1);
  await expect(page.locator('#name')).toBeHidden();
  await expect(page.locator('.counters')).toBeHidden();
  await expect(page.locator('.aperto-remove')).toBeDisabled();
  for (let i = 2; i <= 8; i++) await add(page).click();
  await expect(rows(page)).toHaveCount(8);
  await expect(add(page)).toBeDisabled();
  await page.locator('.aperto-remove').last().click();
  await expect(rows(page)).toHaveCount(7);
  await expect(add(page)).toBeEnabled();
  for (let i = 0; i < 10; i++) { const r = page.locator('.aperto-remove:not([disabled])'); if (await r.count()) await r.last().click(); }
  await expect(rows(page)).toHaveCount(1);
});

test('INV-RSVP-008 · validazione: cognome e telefono vuoti mostrano gli errori e non inviano', async ({ page }) => {
  const { sent } = await openAperto(page);
  await yes(page).check();
  await rows(page).first().locator('.aperto-first').fill('Maria');
  await page.locator('[name="guestsOf"][value="kira"]').check();
  await page.locator('#rsvp-submit').click();
  await expect(rows(page).first().locator('.field-error:not([hidden])')).toHaveCount(1);
  await expect(rows(page).first().locator('.aperto-last')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#aperto-phone')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#aperto-phone-error')).toBeVisible();
  await page.waitForTimeout(200);
  expect(sent).toEqual([]);
  await page.locator('#aperto-phone').fill('12ab');
  await rows(page).first().locator('.aperto-last').fill('Rossi');
  await page.locator('#rsvp-submit').click();
  await expect(page.locator('#aperto-phone-error')).toBeVisible();
  expect(sent).toEqual([]);
});

test('INV-RSVP-008 · invio: aperto true, i partecipanti e il telefono scritto', async ({ page }) => {
  const { sent } = await openAperto(page);
  await yes(page).check();
  await rows(page).first().locator('.aperto-first').fill('Maria');
  await rows(page).first().locator('.aperto-last').fill('Rossi');
  await add(page).click();
  await rows(page).nth(1).locator('.aperto-first').fill('Luca');
  await rows(page).nth(1).locator('.aperto-last').fill('Rossi');
  await rows(page).nth(1).locator('.aperto-child').check();
  await rows(page).nth(1).locator('.aperto-allergies').fill('arachidi');
  await page.locator('[name="guestsOf"][value="entrambi"]').check();
  await page.locator('#aperto-phone').fill('+39 333 1234567');
  await page.locator('#rsvp-submit').click();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({
    aperto: true, attendance: 'yes', guestsOf: 'entrambi', phone: '+39 333 1234567', notes: '', website: '',
    people: [{ first: 'Maria', last: 'Rossi', child: false, allergies: '' }, { first: 'Luca', last: 'Rossi', child: true, allergies: 'arachidi' }],
  });
  expect(sent[0].token).toBeUndefined();
});

test('INV-RSVP-008 · «non potremo»: restano visibili solo nome e messaggio e l’invio è quello di sempre', async ({ page }) => {
  const { sent } = await openAperto(page);
  await page.locator('[name="attendance"][value="no"]').check();
  await expect(page.locator('#name')).toBeVisible();
  await expect(page.locator('#rsvp-aperto')).toBeHidden();
  await expect(page.locator('#notes')).toBeVisible();
  await expect(page.locator('#allergies')).toBeHidden();
  await page.locator('#name').fill('Maria Rossi');
  await page.locator('#notes').fill('Ci dispiace');
  await page.locator('#rsvp-submit').click();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  expect(sent[0]).toMatchObject({ aperto: true, attendance: 'no', name: 'Maria Rossi', notes: 'Ci dispiace' });
});

test('INV-RSVP-008 · lingue: «Aggiungi persona» compare tradotta', async ({ page }) => {
  await openAperto(page, '/aperto?intro=0&lingua=en');
  await yes(page).check();
  await expect(page.getByRole('button', { name: 'Add person', exact: true })).toBeAttached();
  await expect(page.getByRole('button', { name: 'Aggiungi persona' })).toHaveCount(0);
});

test('INV-RSVP-008 · niente codice: ?i= non precompila e non chiama /api/nucleo', async ({ page }) => {
  const { nucleo } = await openAperto(page, '/aperto?intro=0&i=DEMO01');
  await page.waitForTimeout(400);
  expect(nucleo).toEqual([]);
  await expect(page.locator('#name')).toHaveValue('');
});

test('INV-RSVP-008 · allergie lunghe (100 caratteri) arrivano intere nel payload', async ({ page }) => {
  const { sent } = await openAperto(page);
  const long = 'a'.repeat(100);
  await yes(page).check();
  await rows(page).first().locator('.aperto-first').fill('Maria');
  await rows(page).first().locator('.aperto-last').fill('Rossi');
  await rows(page).first().locator('.aperto-allergies').fill(long);
  await page.locator('[name="guestsOf"][value="kira"]').check();
  await page.locator('#aperto-phone').fill('333 1234567');
  await page.locator('#rsvp-submit').click();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  expect(sent[0].people[0].allergies).toBe(long);
});

test('INV-RSVP-008 · due righe sbagliate: il fuoco va sulla prima', async ({ page }) => {
  await openAperto(page);
  await yes(page).check();
  await add(page).click();
  await page.locator('#rsvp-submit').click();
  await expect(rows(page).first().locator('.aperto-first')).toBeFocused();
});

test('INV-A11Y-001 · «Aggiungi persona» ha un bersaglio di almeno 44 px', async ({ page }) => {
  await openAperto(page);
  await yes(page).check();
  expect((await add(page).boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('INV-RSVP-008 · nome scritto e cognome vuoto: il fuoco va sul cognome', async ({ page }) => {
  await openAperto(page);
  await yes(page).check();
  await rows(page).first().locator('.aperto-first').fill('Maria');
  await page.locator('#rsvp-submit').click();
  await expect(rows(page).first().locator('.aperto-last')).toBeFocused();
  await expect(rows(page).first().locator('.aperto-first')).toHaveAttribute('aria-invalid', 'false');
});
