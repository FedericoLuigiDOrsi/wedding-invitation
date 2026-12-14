import { test as base, expect } from '@playwright/test';

// F02 · intro con la busta (INV-INTRO-001..005). Questi test partono da un dispositivo NUOVO (nessun flag «già visto»);
// gli altri test del progetto lo ricevono già impostato da playwright.config.js e trovano la home subito.
// Nessuna chiamata vera: /api/nucleo è sempre simulato con page.route.
const test = base.extend({
  health: [async ({ page }, use) => {
    const issues = [];
    page.on('pageerror', error => issues.push(error.message));
    await use(issues);
    expect(issues, 'Nessun errore JavaScript').toEqual([]);
  }, { auto: true }],
});
test.use({ storageState: { cookies: [], origins: [] } });

const nucleo = { ok: true, cognome: 'Rinaldi', componenti: 3, risposta: null };
const seal = page => page.locator('.intro-seal');
// il sigillo «respira» (non è mai fermo): il tocco si forza
const tapSeal = page => seal(page).click({ force: true });
const homeVisible = async page => { await expect(page.locator('.intro')).toHaveCount(0); await expect(page.locator('h1#nomi')).toBeVisible(); };

test('INV-INTRO-001 · busta chiusa col sigillo e invito a toccare al primo caricamento', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.goto('/');
  const intro = page.locator('.intro');
  await expect(intro).toBeVisible();
  await expect(intro).toHaveClass(/is-in/);
  await expect(page.locator('.intro-closed')).toBeVisible();
  await expect(page.locator('.intro-hint')).toHaveText('Tocca il sigillo');
  const box = await seal(page).boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  await expect(seal(page)).toHaveAccessibleName('Apri la busta');
  // la home resta nel DOM ma non è raggiungibile finché la busta è su (focus e lettori di schermo restano nella busta)
  await expect(page.locator('h1#nomi')).toHaveCount(1);
  expect(await page.evaluate(() => document.querySelector('main').inert)).toBe(true);
});

test('INV-INTRO-002 · il tocco sul sigillo apre la busta, la lettera riempie lo schermo e si arriva alla home', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.goto('/');
  await page.waitForSelector('.intro.is-in');
  const started = Date.now();
  await tapSeal(page);
  await expect(page.locator('.intro')).toHaveCount(0, { timeout: 9000 });
  const elapsed = Date.now() - started;
  expect(elapsed).toBeGreaterThan(3000); // la sequenza dura davvero circa 3,5-4,5 s
  expect(elapsed).toBeLessThan(6500);
  await homeVisible(page);
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('nomi'); // il focus passa alla home
  expect(await page.evaluate(() => document.querySelector('main').inert)).toBe(false);
  await expect(page.locator('.hero-seal')).toBeVisible();
  // l'entrata del hero parte una volta sola: a fine corsa nessun residuo inline sui testi
  await expect.poll(() => page.evaluate(() => document.querySelector('.hero-message').style.opacity), { timeout: 6000 }).toBe('');
});

test('INV-INTRO-003 · «Salta ai dettagli» porta alla home in meno di 100 ms e l’overlay non intercetta più nulla', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.goto('/');
  await page.waitForSelector('.intro.is-in');
  const skip = page.getByRole('button', { name: 'Salta ai dettagli' });
  const box = await skip.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  await skip.focus(); // raggiungibile da tastiera
  const ms = await page.evaluate(() => {
    const t0 = performance.now();
    document.querySelector('.intro-skip').click();
    return { took: performance.now() - t0, overlay: Boolean(document.querySelector('.intro')), state: document.documentElement.dataset.introState };
  });
  expect(ms.took).toBeLessThan(100);
  expect(ms.overlay).toBe(false);
  expect(ms.state).toBe('off');
  await homeVisible(page);
  const top = await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('.intro') !== null);
  expect(top).toBe(false);
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('nomi');
});

test('INV-INTRO-003 · «Salta» funziona anche con la tastiera mentre la sequenza è in corso', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.goto('/');
  await page.waitForSelector('.intro.is-in');
  await tapSeal(page);
  await page.waitForTimeout(900);
  await page.locator('.intro-skip').focus();
  await page.keyboard.press('Enter');
  await homeVisible(page);
});

test('INV-INTRO-004 · se un asset dell’intro non arriva la home è libera entro 1,5 s', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.route('**/busta/chiusa.webp', route => route.abort());
  const t0 = Date.now();
  await page.goto('/');
  await homeVisible(page);
  expect(Date.now() - t0).toBeLessThan(2500); // include il caricamento della pagina; l'attesa dell'intro stessa è quasi nulla
  expect(await page.evaluate(() => document.documentElement.dataset.introState)).toBe('off');
});

test('INV-INTRO-004 · asset lento: il controllo di sicurezza fa cadere la busta dopo 1,3 s', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.route('**/busta/chiusa.webp', async route => { await new Promise(r => setTimeout(r, 6000)); await route.abort().catch(() => {}); });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const dcl = await page.evaluate(() => performance.timing.domContentLoadedEventStart - performance.timing.navigationStart);
  const t0 = Date.now();
  await homeVisible(page);
  expect(Date.now() - t0 + 0 * dcl).toBeLessThan(1500);
});

test('INV-INTRO-004 · se lo script dell’intro non parte il velo cade da solo entro 1,5 s', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.route('**/src/intro.js*', route => route.abort());
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.introState === 'off', null, { timeout: 1500 });
  const covered = await page.evaluate(() => getComputedStyle(document.documentElement, '::before').content);
  expect(covered === 'none' || covered === 'normal').toBe(true);
  await expect(page.locator('h1#nomi')).toBeVisible();
});

test('INV-INTRO-005 · con riduci-movimento non c’è intro animata e nessun contenuto si perde', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce', storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('.intro')).toHaveCount(0);
  await expect(page.locator('h1#nomi')).toBeVisible();
  await expect(page.locator('.hero-message')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.dataset.introState ?? null)).toBeNull();
  // anche se forzata con ?intro, con riduci-movimento la home è subito lì
  await page.goto('/?intro');
  await expect(page.locator('.intro')).toHaveCount(0);
  await context.close();
});

test('INV-INTRO-001 · la seconda apertura salta l’intro; ?intro la forza, ?intro=0 la esclude', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.goto('/');
  await page.waitForSelector('.intro.is-in');
  await page.locator('.intro-skip').click();
  expect(await page.evaluate(() => localStorage.getItem('invito-intro-visto'))).toBe('1');
  await page.reload();
  await expect(page.locator('.intro')).toHaveCount(0);
  await expect(page.locator('h1#nomi')).toBeVisible();
  await page.goto('/?intro');
  await expect(page.locator('.intro')).toBeVisible();
  await page.goto('/?intro=0');
  await expect(page.locator('.intro')).toHaveCount(0);
  // dispositivo senza memoria: il cookie fa da ripiego
  await page.evaluate(() => localStorage.removeItem('invito-intro-visto'));
  await page.goto('/?intro=0');
  await page.evaluate(() => { document.cookie = 'invito-intro=1; path=/'; });
  await page.goto('/');
  await expect(page.locator('.intro')).toHaveCount(0);
});

// F02 rifinitura: la busta chiede /api/nucleo?...&rapido=1 (solo cognome e persone); il modulo la versione completa. Le due richieste partono insieme.
const routeNucleo = async (page, { delay = 0, status = 200, body = nucleo } = {}) => {
  const seen = [];
  await page.route('**/api/nucleo?**', async route => {
    const quick = route.request().url().includes('rapido=1');
    seen.push(quick ? 'rapido' : 'completa');
    if (quick) await new Promise(r => setTimeout(r, delay));
    await route.fulfill({ status, json: body }).catch(() => {});
  });
  return seen;
};
const nameOf = page => page.locator('.intro-name');

test('INV-INTRO-001 · con ?i=CODICE il nome compare sulla busta, con una richiesta veloce e una completa', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  const seen = await routeNucleo(page);
  await page.goto('/?i=HDT268');
  await expect(nameOf(page)).toHaveText('Rinaldi');
  await expect(nameOf(page)).toHaveClass(/is-shown/);
  expect(await nameOf(page).evaluate(el => getComputedStyle(el).fontFamily)).toContain('Parisienne');
  await page.locator('.intro-skip').click();
  await expect(page.locator('#rsvp-for')).toContainText('Rinaldi'); // il modulo usa la risposta completa
  expect(seen.sort()).toEqual(['completa', 'rapido']);
});

test('INV-INTRO-001 · il nome compare appena arriva, anche dopo 1,2 s, finché la busta aspetta il tocco', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  for (const delay of [500, 1200]) {
    await page.unroute('**/api/nucleo?**').catch(() => {});
    await routeNucleo(page, { delay });
    const t0 = Date.now();
    await page.goto('/?intro&i=HDT268');
    await expect(nameOf(page)).toHaveClass(/is-shown/, { timeout: 4000 });
    expect(Date.now() - t0).toBeGreaterThanOrEqual(delay - 100);
    await expect(nameOf(page)).toHaveText('Rinaldi');
  }
});

test('INV-INTRO-001 · se la risposta arriva dopo il tocco il nome non compare più', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await routeNucleo(page, { delay: 1500 });
  await page.goto('/?intro&i=HDT268');
  await page.waitForSelector('.intro.is-in');
  await tapSeal(page);
  await page.waitForTimeout(2300);
  await expect(nameOf(page)).toHaveText('');
  await expect(nameOf(page)).not.toHaveClass(/is-shown/);
});

test('INV-INTRO-001 · senza codice, con codice sconosciuto o con errore la busta parte senza nome', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.goto('/');
  await page.waitForSelector('.intro.is-in');
  await page.waitForTimeout(800);
  await expect(nameOf(page)).toHaveText('');
  for (const status of [404, 500]) {
    await page.unroute('**/api/nucleo?**').catch(() => {});
    await routeNucleo(page, { status, body: { ok: false } });
    await page.goto('/?intro&i=HDT268');
    await page.waitForSelector('.intro.is-in');
    await page.waitForTimeout(800);
    await expect(nameOf(page)).toHaveText('');
    await expect(nameOf(page)).not.toHaveClass(/is-shown/);
  }
});

// Versione approvata del 01/12 (busta aggiornata): l'intro non ha più peonie proprie; nulla copre busta, sigillo, nome e invito a toccare.
test('INV-INTRO-001 · la busta non ha decorazioni proprie sopra busta, sigillo, nome e invito a toccare', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.goto('/');
  await page.waitForSelector('.intro.is-in');
  await page.waitForTimeout(600);
  await expect(page.locator('.intro-peony')).toHaveCount(0);
  const covered = await page.evaluate(() => ['.intro-envelope', '.intro-seal', '.intro-hint'].map(sel => {
    const r = document.querySelector(sel).getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return Boolean(top && !top.closest('.intro'));
  }));
  expect(covered).toEqual([false, false, false]);
});

// Versione approvata: la lettera è il hero stesso in tre fasce di carta (niente immagine con le righe del modulo).
test('INV-INTRO-002 · la lettera dell’intro è liscia: copia del hero in tre fasce, con nomi e data, senza le righe del modulo', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.goto('/');
  await page.waitForSelector('.intro.is-in');
  await tapSeal(page);
  const letter = page.locator('.intro-letter-page');
  await expect(letter).toHaveCount(1);
  // una sola lettura: a fine animazione la lettera lascia il posto alla home
  const facts = await letter.evaluate(node => ({ bands: node.querySelectorAll('.paper-band').length, hidden: node.getAttribute('aria-hidden'), lined: node.querySelectorAll('img[src*="biglietto"]').length, names: node.textContent.includes('Arturo') && node.textContent.includes('Kira'), ids: node.querySelectorAll('[id]').length }));
  expect(facts).toEqual({ bands: 3, hidden: 'true', lined: 0, names: true, ids: 0 });
});

test('INV-INTRO-002 · dal tocco alla home non c’è mai uno schermo vuoto né un salto', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.goto('/');
  await page.waitForSelector('.intro.is-in');
  await page.evaluate(() => {
    window.__samples = [];
    const id = setInterval(() => {
      const overlay = document.querySelector('.intro');
      const letter = document.querySelector('.intro-letter');
      window.__samples.push({
        overlay: overlay ? Number(getComputedStyle(overlay).opacity) : null,
        letter: letter ? Number(getComputedStyle(letter).opacity) : null,
        seal: Number(getComputedStyle(document.querySelector('.hero-seal')).opacity),
        paper: getComputedStyle(overlay || document.body).backgroundColor,
      });
      if (!overlay && window.__samples.length > 8) clearInterval(id);
    }, 100);
  });
  await tapSeal(page);
  await expect(page.locator('.intro')).toHaveCount(0, { timeout: 9000 });
  await page.waitForTimeout(900);
  const samples = await page.evaluate(() => window.__samples);
  const paper = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-paper').trim());
  expect(samples.length).toBeGreaterThan(30);
  // a ogni istante o l'overlay (carta piena, lettera mai sfumata) copre lo schermo o la home è già lì
  for (const s of samples) {
    if (s.overlay === null) continue;
    if (s.overlay < 0.5) expect(s.seal).toBeGreaterThan(0); // l'overlay si dissolve solo con il hero già in entrata
    if (s.overlay === 1 && s.letter !== null) expect(s.letter).toBe(1);
  }
  // il hero parte mentre l'overlay si toglie: il sigillo del hero è già in entrata quando l'overlay sparisce
  const gone = samples.findIndex(s => s.overlay === null);
  expect(gone).toBeGreaterThan(0);
  expect(samples[gone].seal).toBeGreaterThan(0);
  // la carta dell'overlay è quella della home
  const rgb = hex => `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
  expect(samples[0].paper).toBe(rgb(paper));
});

test('INV-INTRO-001 · variante «Intro» nel pannello ?prova: nessuna toglie la busta', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.goto('/?prova');
  await page.waitForSelector('.intro.is-in');
  await page.locator('.intro-skip').click();
  await page.getByRole('button', { name: 'Varianti di prova' }).click();
  const group = page.getByRole('group', { name: 'Intro' });
  await expect(group.getByRole('radio')).toHaveCount(2);
  await expect(group.getByLabel(/Busta con sigillo/)).toBeChecked();
  await group.getByLabel(/Nessuna/).check();
  expect(await page.evaluate(() => document.documentElement.dataset.intro)).toBe('nessuna');
  await page.evaluate(() => localStorage.removeItem('invito-intro-visto'));
  await page.goto('/?prova');
  await expect(page.locator('.intro')).toHaveCount(0);
});

test('INV-INTRO-002 · viewport stretto: busta e bottone Salta dentro lo schermo, nessuno scroll orizzontale', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'con riduci-movimento non c’è intro');
  await page.goto('/');
  await page.waitForSelector('.intro.is-in');
  await page.waitForTimeout(600);
  const fits = await page.evaluate(() => {
    const inside = el => { const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; };
    return [inside(document.querySelector('.intro-envelope')), inside(document.querySelector('.intro-skip')), inside(document.querySelector('.intro-hint'))];
  });
  expect(fits).toEqual([true, true, true]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
