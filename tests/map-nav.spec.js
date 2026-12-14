import { test as base, expect } from '@playwright/test';

// Come in acceptance.spec.js: qualsiasi errore di console o richiesta fallita è un fallimento.
const test = base.extend({
  health: [async ({ page }, use) => {
    const issues = [];
    page.on('pageerror', error => issues.push(error.message));
    page.on('console', message => { if (message.type() === 'error') issues.push(message.text()); });
    page.on('requestfailed', request => issues.push(`Richiesta fallita: ${request.url()}`));
    page.on('response', response => { if (response.status() >= 400) issues.push(`HTTP ${response.status()}: ${response.url()}`); });
    await use(issues);
    expect(issues, 'Nessun errore JavaScript o asset critico fallito').toEqual([]);
  }, { auto: true }],
});

const PREVIEW = process.env.PW_PREVIEW_URL || 'http://127.0.0.1:4173';
const S1B = '?intro=0';
const isReduced = info => info.project.name === 'reduced-motion';

async function open(page, query = '') {
  await page.goto('/' + query);
  await expect(page.locator('#float-cta')).toBeVisible();
}
// Porta lo scroll a una frazione 0..1 della scena visibile: S1b (predefinita: la scheda sta a metà schermo) o la scena precedente F33 (0 = inizio dello stage, 1 = fine).
async function sceneAt(page, fraction) {
  await page.evaluate(f => {
    const card = document.querySelector('.luoghi-card');
    if (card.offsetParent) { scrollTo(0, card.getBoundingClientRect().top + scrollY + card.offsetHeight * f - innerHeight * 0.55); return; }   // il punto scelto sta a metà schermo, sotto: così la fine della sezione resta sotto il pulsante flottante
    const scene = document.querySelector('.map-scene');
    const run = scene.offsetHeight - scene.querySelector('.map-stage').offsetHeight;
    scrollTo(0, scene.getBoundingClientRect().top + scrollY + run * f);
  }, fraction);
}
// F05/F19: i 7 pezzi dell'illustrazione (chiesa, 5 isole, villa) in ordine di discesa.
const pieceOpacities = page => page.locator('.map-art > .map-piece').evaluateAll(pieces => pieces.map(piece => +getComputedStyle(piece).opacity));

test('INV-MAP-001 · scena prima dei luoghi, etichette vere che compaiono e restano (scena precedente F33)', async ({ page }, info) => {
  await open(page, '?prova&intro=0&luoghi=f33');
  const order = await page.evaluate(() => {
    const sections = [...document.querySelectorAll('main > section')];
    return { scene: sections.findIndex(s => s.classList.contains('map-scene')), places: sections.findIndex(s => s.querySelector('#places-title')) };
  });
  expect(order.scene).toBeGreaterThan(-1);
  expect(order.scene).toBe(order.places - 1);
  await expect(page.locator('.map-label-church')).toContainText('Chiesa di Santa Lucia al Colle');
  await expect(page.locator('.map-label-church time')).toHaveText('11:00');
  await expect(page.locator('.map-label-villa')).toContainText('Villa Le Ginestre');
  await expect(page.locator('.map-label-villa time')).toHaveText('13:30');
  await sceneAt(page, 0);
  if (!isReduced(info)) await expect(page.locator('.map-label-villa')).toHaveCSS('opacity', '0');
  await sceneAt(page, 1);
  await expect(page.locator('.map-label-church')).toHaveCSS('opacity', '1');
  await expect(page.locator('.map-label-villa')).toHaveCSS('opacity', '1');
  await expect(page.locator('.map-church')).toBeVisible();
  await expect(page.locator('img.map-villa[src]')).toHaveCSS('opacity', '1');
  // Le etichette restano dopo aver scorso oltre la scena e tornando indietro.
  await page.evaluate(() => scrollTo(0, document.querySelector('.map-scene').getBoundingClientRect().top + scrollY + document.querySelector('.map-scene').offsetHeight - 200));
  await expect(page.locator('.map-label-villa')).toHaveCSS('opacity', '1');
});

test('INV-MAP-001 · i 7 pezzi entrano uno alla volta con lo scroll e a fine scena sono tutti composti (scena precedente F33)', async ({ page }, info) => {
  await open(page, '?prova&intro=0&luoghi=f33');
  await expect(page.locator('.map-art > .map-piece')).toHaveCount(7);
  await sceneAt(page, 0);
  if (isReduced(info)) {
    expect(await pieceOpacities(page)).toEqual(Array(7).fill(1));
    expect(await page.locator('.map-scene').evaluate(node => node.classList.contains('is-armed'))).toBe(false);
    return;
  }
  // all'inizio c'è solo la chiesa
  await expect.poll(async () => (await pieceOpacities(page)).slice(1).reduce((a, b) => a + b, 0)).toBeLessThan(0.05);
  await expect.poll(async () => (await pieceOpacities(page))[0]).toBe(1);
  // a metà: i primi sono dentro, gli ultimi no, e l'ordine è quello della discesa (mai un pezzo più avanti del precedente)
  await sceneAt(page, 0.4);
  await expect.poll(async () => { const o = await pieceOpacities(page); return o[1] > 0.5 && o[6] < 0.5; }).toBe(true);
  await expect.poll(async () => { const o = await pieceOpacities(page); return o.every((v, i) => i === 0 || v <= o[i - 1] + 0.001); }).toBe(true);
  // niente più clip-path a bordo duro: i pezzi entrano solo con opacità e movimento
  expect(await page.locator('.map-art > .map-piece').evaluateAll(pieces => pieces.map(piece => getComputedStyle(piece).clipPath))).toEqual(Array(7).fill('none'));
  await sceneAt(page, 1);
  await expect.poll(async () => (await pieceOpacities(page)).every(v => v === 1)).toBe(true);
  // a scena composta nessun pezzo è spostato o rimpicciolito: la composizione torna quella del disegno
  await expect.poll(async () => page.locator('.map-art > .map-piece').evaluateAll(pieces => pieces.every(piece => { const m = new DOMMatrix(getComputedStyle(piece).transform); return m.m41 === 0 && Math.abs(m.m42) < 0.05 && Math.abs(m.a - 1) < 0.0005; }))).toBe(true);
});

test('INV-MAP-001 F36 · senza JavaScript la scena S1b è statica e già completa, con i link ai luoghi nel markup', async ({ browser }, info) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport });
  const page = await context.newPage();
  await page.goto(PREVIEW);
  await expect(page.locator('.map-scene')).toBeHidden();
  await expect(page.locator('.luoghi-s1b')).toBeVisible();
  await expect(page.locator('.luoghi-pieces img.map-piece[src]')).toHaveCount(8);
  await expect(page.locator('.luoghi-pieces')).toHaveCSS('opacity', '0.88');
  for (const opacity of await page.locator('.luoghi-pieces img.map-piece').evaluateAll(pieces => pieces.map(piece => getComputedStyle(piece).opacity))) expect(opacity).toBe('1');
  // le schede dei luoghi restano come elenco sotto la scena, con i due link a testa
  await expect(page.locator('.luoghi-schede .luogo-info')).toHaveCount(2);
  await expect(page.locator('.luoghi-schede .luogo-info').first()).toBeVisible();
  const links = await page.locator('.luoghi-schede a[data-map]').evaluateAll(items => items.map(item => ({ map: item.dataset.map, host: new URL(item.href).hostname, target: item.target, rel: item.rel })));
  expect(links).toHaveLength(4);
  for (const link of links) expect(link).toMatchObject({ target: '_blank', rel: 'noopener noreferrer' });
  expect(links.map(link => link.host).sort()).toEqual(['maps.apple.com', 'maps.apple.com', 'www.google.com', 'www.google.com']);
  await expect(page.locator('#float-cta')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await context.close();
});

// F51 scheda 2 (scelta 2, indice dell'invito): voci con dettaglio, «Conferma presenza» azione piena in fondo, tasto che diventa «Chiudi il menu» (C1).
test('INV-NAV-002 F51 · menu a indice: apre, salta alla sezione giusta, si chiude con Esc e tocco fuori', async ({ page }) => {
  await open(page);
  const toggle = page.locator('#menu-toggle');
  const box = await toggle.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  await expect(toggle).toHaveAttribute('aria-label', 'Apri il menu');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle).toHaveAttribute('aria-label', 'Chiudi il menu');
  const sheet = page.locator('#menu-sheet');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('a b')).toHaveText(['Quando', 'Dove', 'La giornata', 'Salva la data', 'Conferma presenza']);
  await expect(sheet.locator('a small')).toHaveText(['22 maggio 2027', 'Chiesa e ricevimento', 'dalle 11:00', 'nel calendario', 'entro il 15 marzo']);
  await expect(sheet.locator('li').last()).toHaveClass(/is-main/);
  await expect(sheet.locator('a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toHaveAttribute('aria-label', 'Apri il menu');
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.mouse.click(8, 8);
  await expect(sheet).toBeHidden();
  for (const [label, id] of [['La giornata', 'program-title'], ['Salva la data', 'calendar-title'], ['Quando', 'date-title'], ['Dove', 'map-title'], ['Conferma presenza', 'rsvp-title']]) {
    await toggle.click();
    await sheet.getByRole('link', { name: label }).click();
    await expect(sheet).toBeHidden();
    // Il salto porta la sezione in cima; l'ultima sezione può fermarsi prima perché la pagina finisce.
    await expect.poll(() => page.evaluate(target => {
      const top = document.getElementById(target).closest('section').getBoundingClientRect().top;
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      return Math.abs(top) < 3 || (atEnd && top > 0 && top < innerHeight / 2);
    }, id), { message: id }).toBe(true);
  }
});

// F51 scheda 2, B1: «indietro» chiude menu e finestre dei luoghi invece di lasciare l'invito; A1: dietro la finestra la pagina sta ferma.
test('INV-NAV-002 F51 · «indietro» chiude il menu e la finestra del luogo, la pagina resta sull\'invito', async ({ page }) => {
  await open(page, S1B);
  const url = page.url();
  const toggle = page.locator('#menu-toggle');
  await toggle.click();
  await expect(page.locator('#menu-sheet')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#menu-sheet')).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(page.url()).toBe(url);
  await page.locator('.luoghi-card').evaluate(el => scrollTo(0, el.getBoundingClientRect().top + scrollY + el.offsetHeight / 2 - innerHeight * 0.55));
  const pill = page.locator('.luogo-pill[data-luogo="chiesa"]');
  await expect.poll(() => pill.evaluate(node => +getComputedStyle(node).opacity), { timeout: 8000 }).toBe(1);
  await pill.click();
  const dialog = page.locator('.luogo-layer .luogo-info[data-luogo="chiesa"]');
  await expect(dialog).toBeVisible();
  // la posizione bloccata dietro la finestra (A1): le immagini pigre possono ancora allungare la pagina prima del tocco
  const before = await page.evaluate(() => -parseFloat(document.body.style.getPropertyValue('--sheet-scroll-top')));
  expect(before).toBeGreaterThan(0);
  await expect(page.locator('main')).toHaveJSProperty('inert', true);
  await page.goBack();
  await expect(dialog).toBeHidden();
  expect(page.url()).toBe(url);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(before);
});

test('INV-NAV-002 · focus trap: Tab non esce dal foglio del menu', async ({ page }) => {
  await open(page);
  await page.locator('#menu-toggle').click();
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => Boolean(document.activeElement.closest('#menu-sheet') || document.activeElement.id === 'menu-toggle'))).toBe(true);
  }
});

test('INV-NAV-002 · il tono del menu segue data-tone="dark" della sezione sotto di lui', async ({ page }, info) => {
  await open(page);
  const toggle = page.locator('#menu-toggle');
  await expect(toggle).toHaveAttribute('data-surface', 'light');
  await expect(toggle.locator('.menu-face-dark')).toHaveCSS('opacity', '1');
  // Fixture di test: nessuna sezione del sito è scura oggi, il meccanismo deve comunque funzionare.
  await page.evaluate(() => {
    const fixture = document.createElement('section');
    fixture.id = 'fixture-scura';
    fixture.dataset.tone = 'dark';
    fixture.style.cssText = 'min-height:900px;background:#333;';
    document.querySelector('main').prepend(fixture);
  });
  await page.evaluate(() => document.getElementById('fixture-scura').scrollIntoView());
  await expect(toggle).toHaveAttribute('data-surface', 'dark');
  await expect(toggle.locator('.menu-face-light')).toHaveCSS('opacity', '1');
  await expect(toggle.locator('.menu-face-dark')).toHaveCSS('opacity', '0');
  await page.evaluate(() => scrollTo(0, document.getElementById('fixture-scura').getBoundingClientRect().bottom + scrollY + 40));
  await expect(toggle).toHaveAttribute('data-surface', 'light');
});

test('INV-NAV-001 F51 · un solo pulsante flottante: «Conferma presenza», sulla mappa si ritira, nel calendario lascia il posto al pulsante della pagina', async ({ page }) => {
  await open(page);
  const cta = page.locator('#float-cta');
  await expect(page.locator('.float-cta')).toHaveCount(1);
  await expect(cta).toHaveText('Conferma presenza');
  const box = await cta.boundingBox();
  const viewport = page.viewportSize();
  expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(2);
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(await cta.evaluate(node => getComputedStyle(node).position)).toBe('fixed');
  // F51 scheda 1: sulla mappa bastano i segnaposto, nessun pulsante flottante.
  await sceneAt(page, 0.5);
  await expect(cta).toBeHidden();
  await expect(cta).toHaveText('Conferma presenza');
  // Prima del modulo il pulsante dice «Conferma presenza»; sul modulo (e sui luoghi) si ritira per non coprire i campi né duplicare l'invio.
  await page.evaluate(() => document.querySelector('#rsvp-title').scrollIntoView({ block: 'start' }));
  await page.evaluate(() => scrollBy(0, -innerHeight * 1.2));
  await expect(cta).toHaveText('Conferma presenza');
  await page.evaluate(() => document.querySelector('.rsvp-short').scrollIntoView({ block: 'center' }));
  await expect(cta).toBeHidden();
  await page.evaluate(() => document.querySelector('#calendar-title').scrollIntoView());
  await expect(cta).toHaveText('Aggiungi al calendario');
  await expect(cta).toBeHidden();
  await expect(page.locator('#calendar-download')).toBeVisible();
});

test('INV-NAV-001 · nel calendario il controllo inline scarica il file .ics', async ({ page }) => {
  await open(page);
  await page.evaluate(() => document.querySelector('#calendar-title').scrollIntoView());
  await expect(page.locator('#float-cta')).toHaveText('Aggiungi al calendario');
  await expect(page.locator('#float-cta')).toBeHidden();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#calendar-download').click()]);
  expect(download.suggestedFilename()).toMatch(/\.ics$/);
});

// F35: con la card in pagina il pulsante scorre alla card e porta il focus sul suo gruppo; con la finestra flottante la apre.
test('INV-NAV-001 · «Conferma presenza» scorre alla card del modulo e porta il focus dentro', async ({ page }) => {
  await open(page);
  await page.locator('#float-cta').click();
  await expect(page.locator('#rsvp-dialog')).toBeFocused();
  await expect.poll(() => page.evaluate(() => { const top = document.querySelector('#rsvp-dialog').getBoundingClientRect().top; return top > 0 && top < innerHeight; })).toBe(true);
});

test('INV-NAV-001 · (finestra flottante) «Conferma presenza» apre la finestra del modulo', async ({ page }) => {
  await page.goto('/?prova&intro=0&modulo=float');
  await page.locator('#float-cta').click();
  await expect(page.locator('#rsvp-stage')).toHaveClass(/is-open/);
  await expect(page.locator('#rsvp-dialog')).toBeFocused();
});

// F51 scheda 1: «Apri in Mappe» e il suo foglio tolti; i link Google e Apple restano nelle finestre dei segnaposto (INV-LOC-001).
test('INV-NAV-001 F51 · sulla mappa nessun pulsante flottante né foglio «Apri in Mappe», i link restano nelle finestre dei luoghi', async ({ page }) => {
  await open(page, S1B);
  const cta = page.locator('#float-cta');
  for (const f of [0, 0.5, 1]) {
    await page.locator('.luoghi-card').evaluate((el, fraction) => scrollTo(0, el.getBoundingClientRect().top + scrollY + el.offsetHeight * fraction - innerHeight * 0.55), f);
    await expect(cta).toBeHidden();
    await expect(cta).not.toHaveText('Apri in Mappe');
  }
  await expect(page.locator('#maps-sheet')).toHaveCount(0);
  const placeLinks = await page.locator('.luogo-info .map-links a').evaluateAll(links => links.map(link => new URL(link.getAttribute('href')).hostname));
  expect(placeLinks.sort()).toEqual(['maps.apple.com', 'maps.apple.com', 'www.google.com', 'www.google.com']);
});

test('INV-NAV-001 · il contenuto in fondo alla pagina non resta sotto il pulsante', async ({ page }) => {
  await open(page);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const clearance = await page.evaluate(() => {
    const last = document.querySelector('footer').getBoundingClientRect().bottom;
    return document.documentElement.scrollHeight - (last + scrollY);
  });
  expect(clearance).toBeGreaterThanOrEqual(64);
});

test('INV-MAP-001 INV-NAV-002 · nessuno scroll orizzontale, nemmeno col menu aperto', async ({ page }) => {
  await open(page, S1B);
  for (const f of [0, 0.5, 1]) {
    await page.locator('.luoghi-card').evaluate((el, fraction) => scrollTo(0, el.getBoundingClientRect().top + scrollY + el.offsetHeight * fraction - innerHeight / 2), f);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.locator('#menu-toggle').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('INV-LIB-001 F36 · la scena S1b usa 8 pezzi trasparenti Retina e li carica in prossimità', async ({ page, request }) => {
  await open(page, S1B);
  await page.locator('.luoghi-card').scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, 1));
  await page.waitForLoadState('networkidle');
  const sources = await page.evaluate(() => [...document.querySelectorAll('.luoghi-s1b img')].map(img => new URL(img.src).pathname));
  expect(new Set(sources).size).toBe(8);
  let total = 0;
  for (const src of new Set(sources)) {
    expect(src.startsWith('/scene/percorso-s1b/')).toBe(true);
    const response = await request.get(src);
    expect(response.ok()).toBeTruthy();
    const bytes = (await response.body()).length;
    expect(bytes, src).toBeLessThanOrEqual(150000);
    total += bytes;
  }
  expect(total).toBeLessThanOrEqual(960000);
  await expect(page.locator('.luoghi-pieces img[data-piece="chiesa"]')).toHaveJSProperty('naturalWidth', 971);
  const lazy = await page.evaluate(() => [...document.querySelectorAll('.luoghi-s1b img')].every(img => img.loading === 'lazy' && img.getAttribute('width') && img.getAttribute('height')));
  expect(lazy).toBe(true);
});

test('INV-LOC-001 F37 · pannello ?prova «Luoghi»: S1b nella scheda (predefinita), F33 con pin o a due colonne, S1b senza card; i vecchi «Pulsanti mappe» non ci sono più', async ({ page }) => {
  await page.goto('/?prova&intro=0');
  await expect(page.locator('html')).toHaveAttribute('data-luoghi', 's1b');
  await expect(page.locator('.map-scene')).toBeHidden();
  await expect(page.locator('.luoghi-s1b')).toBeVisible();
  await expect(page.locator('.luoghi-s1b .luogo-pill')).toHaveCount(2);
  await page.locator('.variants-toggle').click();
  await expect(page.locator('input[name="variant-mappe"]')).toHaveCount(0);
  await expect(page.locator('input[name="variant-luoghi"]')).toHaveCount(4);
  await page.locator('input[name="variant-luoghi"][value="f33"]').check();
  await expect(page.locator('.map-scene')).toBeVisible();
  await expect(page.locator('.map-label .map-links')).toHaveCount(2);
  await expect(page.locator('.map-pins')).toHaveCount(0);   // i pin sono stati tolti con la finestra
  await expect(page.locator('.luogo-layer')).toHaveCount(0);
  await page.locator('input[name="variant-luoghi"][value="s1b"]').check();
  await expect(page.locator('.luoghi-s1b')).toBeVisible();
  await expect(page.locator('.map-scene')).toBeHidden();
  await expect(page.locator('.luogo-layer')).toHaveCount(1);
  await expect(page.locator('.luoghi-card')).toHaveCSS('border-top-width', '1px');
  await page.locator('input[name="variant-luoghi"][value="libera"]').check();
  await expect(page.locator('.luoghi-card')).toHaveCSS('border-top-width', '0px');
  await expect(page.locator('.luoghi-card')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.locator('input[name="variant-luoghi"][value="f33p"]').check();
  await expect(page.locator('.map-pins .luogo-pill')).toHaveCount(2);
  await expect(page.locator('.luogo-layer')).toHaveCount(1);
});
