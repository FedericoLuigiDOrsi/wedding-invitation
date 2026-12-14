import { test, expect } from '@playwright/test';

// F32 · tester del pannello ?prova: foglio con sezioni per tipo di modifica, «Confronta» A/B, linea a puntini con le sezioni della pagina.
// Gli ospiti non lo vedono e non scaricano nulla del tester (primo test).

const OPEN = async page => { await page.locator('.variants-toggle').click(); await expect(page.locator('.variants-body')).toBeVisible(); };
const rect = (page, selector) => page.locator(selector).first().evaluate(node => { const r = node.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; });
// aspetta che lo scorrimento finisca: un tocco durante lo scorrimento lo ferma e basta (non diventa un clic)
const still = async page => { let last = -1; let equal = 0; for (let i = 0; i < 40 && equal < 3; i++) { const y = await page.evaluate(() => Math.round(scrollY)); equal = y === last ? equal + 1 : 0; last = y; await page.waitForTimeout(400); } };
const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

test('F32 · senza ?prova nessun file del tester si scarica e il pannello non esiste', async ({ page }) => {
  const seen = [];
  page.on('request', request => { if (/variants/.test(request.url())) seen.push(request.url()); });
  await page.goto('/');
  await page.waitForLoadState('load');
  await expect(page.locator('.variants')).toHaveCount(0);
  expect(seen).toEqual([]);
});

test('F32 · il foglio si apre e si chiude: Aa, Esc, «Chiudi», maniglia e tocco fuori; il focus segue', async ({ page }) => {
  await page.goto('/?prova&intro=0');
  const toggle = page.locator('.variants-toggle');
  const body = page.locator('.variants-body');
  await expect(body).toBeHidden();
  await toggle.click();
  await expect(body).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(await page.evaluate(() => document.activeElement.classList.contains('variants-body'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(body).toBeHidden();
  expect(await page.evaluate(() => document.activeElement.classList.contains('variants-toggle'))).toBe(true);
  await OPEN(page);
  await page.getByRole('button', { name: 'Chiudi', exact: true }).click();
  await expect(body).toBeHidden();
  await OPEN(page);
  await page.getByRole('button', { name: 'Chiudi il pannello' }).click();
  await expect(body).toBeHidden();
  await OPEN(page);
  await page.mouse.click(10, 10); // fuori dal foglio
  await expect(body).toBeHidden();
  expect(await page.evaluate(() => document.activeElement.classList.contains('variants-toggle'))).toBe(true);
});

test('F32 · le varianti stanno in sezioni per tipo di modifica, ognuna con la sua frase e il segnalino «predefinita»', async ({ page }) => {
  await page.goto('/?prova&intro=0');
  await OPEN(page);
  const heads = page.locator('.variants-group-head');
  await expect(heads).toHaveCount(4);
  for (const name of ['Aspetto', 'Struttura', 'Movimento', 'Elementi']) await expect(page.locator('.variants-group-head', { hasText: name })).toBeVisible();
  const cards = page.locator('fieldset.variant');
  await expect(cards).toHaveCount(8);
  for (const card of await cards.all()) {
    expect((await card.locator('.variant-hint').textContent()).length).toBeGreaterThan(20);
    await expect(card.locator('.variant-default')).toHaveCount(1);
    await expect(card.locator('input:checked')).toHaveCount(1);
  }
  // la sezione si richiude e lo ricorda
  await page.locator('.variants-group-head', { hasText: 'Movimento' }).click();
  await expect(page.locator('#variants-group-movimento')).toBeHidden();
  await page.reload();
  await OPEN(page);
  await expect(page.locator('#variants-group-movimento')).toBeHidden();
  await expect(page.locator('#variants-group-aspetto')).toBeVisible();
});

test('F32 · scegliere una variante aggiorna data-* e localStorage; «Ripristina» riporta ai predefiniti', async ({ page }) => {
  await page.goto('/?prova&intro=0');
  await OPEN(page);
  await page.getByLabel('Attuale · due alberelli').check();
  await expect(page.locator('html')).toHaveAttribute('data-chiusura', 'attuale');
  expect(await page.evaluate(() => localStorage.getItem('invito-prova-chiusura'))).toBe('attuale');
  await page.getByLabel('B · acquerello morbido').check();
  await expect(page.locator('html')).toHaveAttribute('data-sigillo', 'b');
  const chiusura = page.getByRole('group', { name: 'Chiusura' });
  await chiusura.getByRole('button', { name: 'Ripristina' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-chiusura', 'ulivo');
  expect(await page.evaluate(() => localStorage.getItem('invito-prova-chiusura'))).toBeNull();
  await expect(page.locator('html')).toHaveAttribute('data-sigillo', 'b');
  await page.getByRole('button', { name: 'Ripristina tutto' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-sigillo', 'a');
  await expect(page.getByRole('button', { name: 'Ripristina tutto' })).toBeDisabled();
  expect(await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('invito-prova-') && key !== 'invito-prova-ui-open'))).toEqual([]);
});

test('F32 · i vecchi parametri della cornice floreale vengono ignorati', async ({ page }) => {
  await page.goto('/?prova&intro=0&cornice=verde&scheda=hero&cornicec=si&sigillo=b');
  await expect(page.locator('html')).toHaveAttribute('data-sigillo', 'b');
  await OPEN(page);
  for (const label of ['Cornice', 'Scheda', 'Pezzi C sopra il blocco']) {
    await expect(page.getByRole('group', { name: label, exact: true })).toHaveCount(0);
  }
  await expect(page.locator('.cornice')).toHaveCount(0);
});

test('F32 · «Confronta» alterna scelta e predefinita senza muovere la pagina; l’etichetta dice cosa guardi e sparisce', async ({ page }) => {
  await page.goto('/?prova&intro=0');
  await page.evaluate(() => scrollTo(0, 900));
  // WebKit non ha l'ancoraggio dello scorrimento: si misura solo a pagina ferma (immagini pigre e font arrivati), così conta solo «Confronta»
  await page.evaluate(() => document.fonts.ready);
  let last = -1;
  await expect.poll(async () => { const h = await page.evaluate(() => document.documentElement.scrollHeight); const same = h === last; last = h; return same; }, { intervals: [300] }).toBe(true);
  const y = await page.evaluate(() => scrollY);
  await OPEN(page);
  await page.getByLabel('Costola sul bordo').check();
  const group = page.getByRole('group', { name: 'Data in alto' });
  const flash = page.locator('.variants-flash');
  await expect(flash).toHaveText('Data in alto: Costola sul bordo');
  await expect(flash).toHaveClass(/is-on/);
  await group.getByRole('button', { name: 'Confronta' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-datahero', 'nessuna');
  await expect(flash).toHaveText('Data in alto: Nessuna');
  await group.getByRole('button', { name: 'Confronta' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-datahero', 'costola');
  await page.waitForTimeout(600);
  expect(Math.abs(await page.evaluate(() => scrollY) - y)).toBeLessThanOrEqual(2);
  await expect(flash).not.toHaveClass(/is-on/, { timeout: 4000 });
  // «Intro» ricarica la pagina quando torna busta: niente confronto al volo
  await expect(page.getByRole('group', { name: 'Intro' }).getByRole('button', { name: 'Confronta' })).toHaveCount(0);
});

test('F32 · ?a=...&b=... apre due versioni e il tasto A/B le alterna', async ({ page }) => {
  await page.goto('/?prova&intro=0&a=chiusura:attuale&b=chiusura:ulivo');
  await expect(page.locator('html')).toHaveAttribute('data-chiusura', 'attuale');
  const ab = page.locator('.variants-ab');
  await expect(ab).toHaveText('A');
  await ab.click();
  await expect(page.locator('html')).toHaveAttribute('data-chiusura', 'ulivo');
  await expect(ab).toHaveText('B');
  await expect(page.locator('.variants-flash')).toContainText('B · Chiusura: Ulivo e petali');
  expect(await page.evaluate(() => localStorage.getItem('invito-prova-chiusura'))).toBeNull();
  await page.goto('/?prova&intro=0');
  await expect(page.locator('.variants-ab')).toHaveCount(0);
});

test('F32 · la linea a puntini segna la sezione corrente, il tocco scorre alla sezione e il foglio evidenzia le varianti che la toccano', async ({ page }) => {
  await page.goto('/?prova&intro=0');
  const dots = page.locator('.variants-dot');
  await expect(dots).toHaveCount(7);
  // il viaggio dei fiori si monta a pagina ferma (requestIdleCallback) e allunga la pagina di qualche decina di px: si aspetta, prima di scorrere in fondo
  await expect(page.locator('main.journey-host')).toBeAttached({ timeout: 10000 });
  await expect(page.locator('.variants-tracker li.is-current')).toHaveCount(1);
  await expect(page.locator('.variants-dot[aria-current="true"]')).toHaveAttribute('aria-label', /Vai a Hero/);
  await OPEN(page);
  await expect(page.locator('.variants-where')).toContainText('Sei in Hero');
  await expect(page.locator('fieldset.variant.is-here', { has: page.getByLabel('Costola sul bordo') })).toHaveCount(1);
  await expect(page.locator('fieldset.variant.is-here', { has: page.getByLabel('Attuale · due alberelli') })).toHaveCount(0);
  await page.getByRole('button', { name: 'Chiudi', exact: true }).click();

  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('.variants-dot[aria-current="true"]')).toHaveAttribute('aria-label', /Vai a Chiusura/);
  await page.waitForTimeout(800); // la pagina si assesta (immagini e scene) prima di scorrere di nuovo
  await OPEN(page);
  await expect(page.locator('fieldset.variant.is-here', { has: page.getByLabel('Attuale · due alberelli') })).toHaveCount(1);
  await expect(page.locator('fieldset.variant.is-here', { has: page.getByLabel('Costola sul bordo') })).toHaveCount(0);
  await page.getByRole('button', { name: 'Chiudi', exact: true }).click();

  // tocco su un puntino: la pagina scorre fino alla sezione
  await still(page);
  await dots.nth(3).click(); // Programma
  const program = 'section[aria-labelledby="program-title"]';
  await expect.poll(async () => Math.abs((await rect(page, program)).top), { timeout: 8000 }).toBeLessThan(40);
  await expect(page.locator('.variants-dot[aria-current="true"]')).toHaveAttribute('aria-label', /Vai a Programma/);
  await expect(page.locator('.variants-tracker.is-label li.is-current .variants-dot-label')).toBeVisible();
  await still(page);
  await dots.nth(0).click();
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 8000 }).toBeLessThan(10);
});

for (const size of [{ width: 390, height: 844 }, { width: 320, height: 640 }]) {
  test(`F32 · ${size.width}x${size.height}: Aa, menu, «Conferma presenza», linea a puntini e foglio non si sovrappongono`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/?prova&intro=0');
    for (const open of [false, true]) {
      if (open !== await page.locator('.variants-body').isVisible()) await page.locator('.variants-toggle').click();
      await page.waitForTimeout(450);
      const names = ['.variants-toggle', '.menu-toggle', '.float-cta', '.variants-tracker', '.variants-body'];
      const boxes = {};
      for (const name of names) if (await page.locator(name).first().isVisible()) boxes[name] = await rect(page, name);
      const keys = Object.keys(boxes);
      for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) expect(meets(boxes[keys[i]], boxes[keys[j]]), `${open ? 'aperto' : 'chiuso'}: ${keys[i]} / ${keys[j]}`).toBe(false);
      const tracker = boxes['.variants-tracker'];
      expect(tracker.right, 'la linea sta dentro lo schermo').toBeLessThanOrEqual(size.width);
      if (open) {
        const sheet = boxes['.variants-body'];
        expect(sheet.height, 'al massimo il 70% dell’altezza').toBeLessThanOrEqual(size.height * 0.7 + 1);
        expect(sheet.left).toBeGreaterThanOrEqual(0);
        expect(sheet.right).toBeLessThanOrEqual(size.width);
      }
    }
    const scrollX = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(scrollX, 'nessuno scroll orizzontale').toBeLessThanOrEqual(0);
  });
}

test('F32 · i tasti del foglio sono da almeno 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/?prova&intro=0');
  await OPEN(page);
  for (const target of await page.locator('.variants-body button, .variants-body label, .variants-toggle, .variants-dot').filter({ visible: true }).all()) {
    const box = await target.boundingBox();
    expect(box.height, await target.evaluate(node => node.outerHTML.slice(0, 80))).toBeGreaterThanOrEqual(43.5);
  }
});
