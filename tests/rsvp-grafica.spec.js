import { test, expect } from '@playwright/test';

const avviso = 'Toccando la risposta la inviate subito. Per cambiare numero o aggiungere allergie, fatelo prima.';
const lungo = 'Celiachia: niente glutine né contaminazioni. Frutta secca e crostacei per il bambino. '.repeat(9);
const risposta = { nome: 'Maria Rosa', partecipa: true, persone: 3, bambini: 1, allergie: lungo, messaggio: lungo, data: '2026-10-29T10:00:00.000Z' };
async function apri(page, precedente = null, personale = true) {
  await page.route('**/api/**', route => route.fulfill({ json: route.request().url().includes('nucleo') ? { ok: true, cognome: 'Rinaldi', componenti: 3, risposta: precedente } : { unlocked: false } }));
  await page.route('**/__rsvp', () => { throw new Error('Queste prove non devono inviare'); });
  await page.goto(personale ? '/?intro=0&i=hdt268' : '/?intro=0');
  await expect(page.locator('#rsvp-submit')).toBeEnabled();
}
async function intero(page, id) {
  await expect.poll(() => page.locator(id).evaluate(t => t.clientHeight >= t.scrollHeight - 1)).toBe(true);
}

test('INV-RSVP-006 E1 · avviso sopra le scelte solo finché il tocco invia subito', async ({ page }) => {
  await apri(page);
  await expect(page.locator('#rsvp-stage')).toHaveAttribute('data-quick', 'on');
  const hint = page.getByText(avviso, { exact: true });
  await expect(hint).toBeVisible();
  expect(await hint.evaluate(el => Boolean(el.compareDocumentPosition(document.querySelector('.attendance')) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await page.locator('#name').fill('Maria Rosa');
  await expect(hint).toBeHidden();
  await apri(page, null, false);
  await expect(hint).toBeHidden();
});

test('INV-RSVP-001 G1 · No nasconde i contatori, Sì li ripristina senza perdere numeri', async ({ page }) => {
  await apri(page, null, false);
  await page.locator('#name').fill('Maria Rosa');
  await page.locator('#people').fill('4');
  await page.locator('#children').fill('1');
  await page.locator('[value="no"]').check();
  await expect(page.locator('.counters')).toBeHidden();
  await page.locator('[value="yes"]').check();
  await expect(page.locator('.counters')).toBeVisible();
  await expect(page.locator('#people')).toHaveValue('4');
  await expect(page.locator('#children')).toHaveValue('1');
});

test('INV-RSVP-001 F1 · allergie e messaggio digitati si leggono per intero e dopo riapertura', async ({ page }) => {
  await apri(page, null, false);
  await page.locator('#rsvp-extras-toggle').click();
  for (const id of ['#allergies', '#notes']) {
    await page.locator(id).fill(lungo);
    await intero(page, id);
  }
  await page.locator('#rsvp-extras-toggle').click();
  await page.locator('#rsvp-extras-toggle').click();
  await intero(page, '#allergies');
  await intero(page, '#notes');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
  await intero(page, '#allergies');
  await intero(page, '#notes');
});

test('INV-RSVP-001 F1 · risposta precedente riempita automaticamente, anche No, cresce quando riaperta', async ({ page }) => {
  await apri(page, { ...risposta, partecipa: false });
  await expect(page.locator('#rsvp-existing')).toBeVisible();
  await page.locator('#rsvp-edit').click();
  for (const id of ['#allergies', '#notes']) {
    await expect(page.locator(id)).toHaveValue(lungo);
    await intero(page, id);
  }
  await expect(page.locator('.counters')).toBeHidden();
});

test('INV-A11Y-001 · biglietto a testo 200%, contatori e campi restano dentro la carta', async ({ page }) => {
  await apri(page, null, false);
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
  await page.locator('#rsvp-extras-toggle').click();
  await page.locator('#notes').fill(lungo);
  await intero(page, '#notes');
  expect(await page.locator('#rsvp-form').evaluate(form => {
    const paper = document.querySelector('.rsvp-paper').getBoundingClientRect();
    return [...form.querySelectorAll('button,input,textarea')].filter(e => e.getClientRects().length && !e.closest('.hp')).filter(e => {
      const r = e.getBoundingClientRect(); return r.left < paper.left - 1 || r.right > paper.right + 1;
    }).map(e => e.id || e.ariaLabel);
  })).toEqual([]);
});
