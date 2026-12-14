import { test as base, expect } from '@playwright/test';

// F36 · scena S1b con tasti sugli edifici e finestra del luogo (predefinita dalla Fase 4; per F33 vedi luoghi-pin.spec.js).
const test = base.extend({
  health: [async ({ page }, use) => {
    const issues = [];
    page.on('pageerror', error => issues.push(error.message));
    page.on('console', message => { if (message.type() === 'error') issues.push(message.text()); });
    // le immagini pigre ancora in volo quando si ricarica la pagina (cambio di misura) vengono annullate dal browser: non sono un errore
    page.on('requestfailed', request => { if (!/cancel|abort/i.test(request.failure()?.errorText || '')) issues.push(`Richiesta fallita: ${request.url()}`); });
    page.on('response', response => { if (response.status() >= 400) issues.push(`HTTP ${response.status()}: ${response.url()}`); });
    await use(issues);
    expect(issues, 'Nessun errore JavaScript o asset critico fallito').toEqual([]);
  }, { auto: true }],
});

const VIEWPORTS = [{ width: 390, height: 844 }, { width: 375, height: 667 }, { width: 360, height: 740 }, { width: 320, height: 640 }];
const overlap = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const isReduced = info => info.project.name === 'reduced-motion';
// Zone da non coprire, in % della scena (disegno S1b): portale della chiesa, portone della villa, cancello.
const KEEP_CLEAR = { 'portale della chiesa': [64, 16.5, 69.5, 20.5], 'portone della villa': [22, 76.5, 28.5, 80.5], cancello: [19.5, 77, 42, 87] };

async function open(page, query = '') {
  await page.goto('/?intro=0' + query);
  await expect(page.locator('.luoghi-s1b')).toBeVisible();
  await expect(page.locator('.luogo-layer')).toHaveCount(1);   // il modulo della scena è caricato: non si naviga a metà import
  await page.waitForLoadState('networkidle');
}
const toScene = (page, fraction = 0.5) => page.locator('.luoghi-card').evaluate((el, f) => scrollTo(0, el.getBoundingClientRect().top + scrollY + el.offsetHeight * f - innerHeight / 2), fraction);

test('INV-MAP-003 F36 · i pezzi si scaricano solo quando la scena è vicina', async ({ page }) => {
  const requested = [];
  page.on('request', request => { if (request.url().includes('/scene/percorso-s1b/')) requested.push(new URL(request.url()).pathname); });
  await open(page);
  await page.waitForTimeout(800);
  expect(requested, 'niente pezzi finché la scena è lontana').toEqual([]);
  await toScene(page, 0.3);
  await expect.poll(() => requested.length, { timeout: 8000 }).toBe(8);
  expect(new Set(requested).size).toBe(8);
});

test('INV-MAP-003 F36 · i pezzi entrano in ordine di discesa e a fine corsa la scena è composta (statica con riduci-movimento)', async ({ page }, info) => {
  await open(page);
  await expect(page.locator('.luoghi-pieces')).toHaveCSS('opacity', '0.88');
  const movement = await page.locator('.luoghi-art').evaluate(art => {
    const start = art.getBoundingClientRect().top + scrollY - innerHeight * 0.5;
    scrollTo(0, start);
    const y = scrollY, top = art.getBoundingClientRect().top;
    scrollBy(0, 20);
    return { page: scrollY - y, art: top - art.getBoundingClientRect().top };
  });
  expect(movement.page).toBe(20);
  expect(movement.art).toBeCloseTo(movement.page);
  const opacities = () => page.locator('.luoghi-pieces img').evaluateAll(pieces => pieces.map(piece => +getComputedStyle(piece).opacity));
  if (isReduced(info)) {
    expect(await page.locator('.luoghi-s1b').evaluate(el => el.classList.contains('is-armed'))).toBe(false);
    expect(await opacities()).toEqual(Array(8).fill(1));
    expect(await page.locator('.luogo-pill').evaluateAll(pills => pills.map(pill => +getComputedStyle(pill).opacity))).toEqual([1, 1]);
    return;
  }
  await toScene(page, 0);
  // all'inizio non c'è ancora la villa
  expect((await opacities())[7]).toBeLessThan(0.5);
  await toScene(page, 0.5);
  await page.waitForTimeout(400);
  const midway = await opacities();
  // mai un pezzo più avanti del precedente
  midway.forEach((value, i) => { if (i > 0) expect(value, `pezzo ${i}`).toBeLessThanOrEqual(midway[i - 1] + 0.001); });
  await toScene(page, 1);
  await expect.poll(async () => (await opacities()).every(value => value === 1), { timeout: 12000 }).toBe(true);
  // solo opacità e movimento: nessun clip-path, a fine corsa nessuno spostamento
  expect(await page.locator('.luoghi-pieces img').evaluateAll(pieces => pieces.map(piece => getComputedStyle(piece).clipPath))).toEqual(Array(8).fill('none'));
  expect(await page.locator('.luoghi-pieces img').evaluateAll(pieces => pieces.every(piece => new DOMMatrix(getComputedStyle(piece).transform).m42 === 0))).toBe(true);
  await expect.poll(() => page.locator('.luogo-pill').evaluateAll(pills => pills.every(pill => +getComputedStyle(pill).opacity === 1)), { timeout: 8000 }).toBe(true);
  await toScene(page, 0);
  expect(await opacities()).toEqual(Array(8).fill(1));
});

test('INV-MAP-003 F36 · le pillole non si sovrappongono tra loro né a chiesa, villa e cancello, e l’etichetta non è tagliata', async ({ page }) => {
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });   // scena già composta: si misura il layout, non l'animazione
    await open(page);
    await toScene(page, 0.5);
    const m = await page.evaluate(() => {
      const art = document.querySelector('.luoghi-art').getBoundingClientRect();
      const card = document.querySelector('.luoghi-card').getBoundingClientRect();
      const box = r => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height });
      return {
        art: box(art), card: box(card),
        pills: [...document.querySelectorAll('.luogo-pill')].map(pill => {
          const label = pill.querySelector('.luogo-label');
          const words = getComputedStyle(label).display !== 'none' ? label.textContent.trim() : '';
          return { key: pill.dataset.luogo, ...box(pill.getBoundingClientRect()), label: box(label.getBoundingClientRect()), name: words, lines: label.getClientRects().length, labelHeight: label.getBoundingClientRect().height, scrollW: label.scrollWidth, clientW: label.clientWidth };
        }),
      };
    });
    const where = `${viewport.width}×${viewport.height}`;
    const [church, villa] = m.pills;
    expect(overlap(church, villa), `${where}: le due pillole non si toccano`).toBe(false);
    for (const pill of m.pills) {
      expect(pill.height, `${where} ${pill.key}: bersaglio alto 44–48`).toBeGreaterThanOrEqual(44);
      expect(pill.height).toBeLessThanOrEqual(48.5);
      expect(pill.left, `${where} ${pill.key}: dentro la scheda a sinistra`).toBeGreaterThanOrEqual(m.card.left - 1);
      expect(pill.right, `${where} ${pill.key}: dentro la scheda a destra`).toBeLessThanOrEqual(m.card.right + 1);
      expect(pill.labelHeight, `${where} ${pill.key}: etichetta su una riga`).toBeLessThan(40);
      expect(pill.scrollW, `${where} ${pill.key}: etichetta non tagliata`).toBeLessThanOrEqual(pill.clientW + 1);
    }
    // versione approvata del 01/12: la pillola dice solo il nome del luogo, a ogni larghezza (l'orario sta nella finestra del luogo)
    expect(m.pills.map(pill => pill.name)).toEqual(['Santa Lucia al Colle', 'Le Ginestre']);
    // zone da non coprire (in % della scena)
    for (const [name, [x0, y0, x1, y1]] of Object.entries(KEEP_CLEAR)) {
      const zone = { left: m.art.left + m.art.width * x0 / 100, right: m.art.left + m.art.width * x1 / 100, top: m.art.top + m.art.height * y0 / 100, bottom: m.art.top + m.art.height * y1 / 100 };
      for (const pill of m.pills) expect(overlap(pill, zone), `${where}: la pillola ${pill.key} copre il ${name}`).toBe(false);
    }
  }
});

test('INV-MAP-003 F36 · la finestra del luogo: apre, chiude (tocco, Esc, fuori, Chiudi), focus trap e ritorno del focus', async ({ page }) => {
  await open(page);
  await toScene(page, 0.5);
  const layer = page.locator('.luogo-layer');
  await expect(layer).toHaveCount(1);
  for (const [key, expected] of [['chiesa', { eyebrow: 'La cerimonia', time: '11:00', name: 'Chiesa di Santa Lucia al Colle', address: 'Santa Lucia al Colle, Valleverde' }], ['villa', { eyebrow: 'Il ricevimento', time: '13:30', name: 'Villa Le Ginestre', address: 'Via dei Glicini 12, Valleverde' }]]) {
    const pill = page.locator(`.luogo-pill[data-luogo="${key}"]`);
    const dialog = page.locator(`.luogo-layer .luogo-info[data-luogo="${key}"]`);
    await expect(dialog).toBeHidden();
    await pill.click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('role', 'dialog');
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(await dialog.getAttribute('aria-labelledby')).toBeTruthy();
    await expect(dialog.getByRole('heading', { name: expected.name })).toBeVisible();
    await expect(dialog.locator('.eyebrow')).toHaveText(expected.eyebrow);
    await expect(dialog.locator('.luogo-ora')).toHaveText(expected.time);
    await expect(dialog.locator('address')).toHaveText(expected.address);
    // finestra centrale, scheda a angoli arrotondati, bottoni da 50 px
    const box = await dialog.boundingBox(), view = page.viewportSize();
    expect(Math.abs(box.x + box.width / 2 - view.width / 2)).toBeLessThan(2);
    expect(await dialog.evaluate(el => parseFloat(getComputedStyle(el).borderTopLeftRadius))).toBeGreaterThanOrEqual(24);
    for (const link of await dialog.locator('.map-links a').all()) expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(49.5);
    await expect(dialog.locator('.luogo-chiudi')).toHaveText('Chiudi');
    // focus trap: Tab non esce mai dalla finestra
    const inside = () => dialog.evaluate(el => el.contains(document.activeElement));
    expect(await inside()).toBe(true);
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); expect(await inside(), `Tab ${i}`).toBe(true); }
    await page.keyboard.press('Shift+Tab');
    expect(await inside()).toBe(true);
    // Esc
    await page.keyboard.press('Escape');
    await expect(layer).toBeHidden();
    await expect(pill).toBeFocused();
    // tocco fuori
    await pill.click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(layer).toBeHidden();
    await expect(pill).toBeFocused();
    // «Chiudi»
    await pill.click();
    await dialog.locator('.luogo-chiudi').click();
    await expect(layer).toBeHidden();
    await expect(pill).toBeFocused();
    // un tocco dentro la finestra non la chiude
    await pill.click();
    await dialog.locator('address').click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
  }
});

test('INV-MAP-003 F36 · link nella finestra: stessi URL e attributi di prima, preferito per primo e pieno (iOS: Apple Maps, altrove: Google Maps)', async ({ page }) => {
  await open(page);
  await toScene(page, 0.5);
  const apple = await page.evaluate(() => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  const urls = { chiesa: { google: 'https://www.google.com/maps/search/?api=1&query=Chiesa+Santa+Lucia+al+Colle+Valleverde', apple: 'https://maps.apple.com/?q=Chiesa+Santa+Lucia+al+Colle+Valleverde' }, villa: { google: 'https://www.google.com/maps/search/?api=1&query=Villa+Le+Ginestre+Via+dei+Glicini+12+Valleverde', apple: 'https://maps.apple.com/?q=Villa+Le+Ginestre+Via+dei+Glicini+12+Valleverde' } };
  for (const key of ['chiesa', 'villa']) {
    await page.locator(`.luogo-pill[data-luogo="${key}"]`).click();
    const links = page.locator(`.luogo-info[data-luogo="${key}"] .map-links a`);
    await expect(links).toHaveCount(2);
    const data = await links.evaluateAll(items => items.map(item => ({ map: item.dataset.map, href: item.getAttribute('href'), target: item.target, rel: item.rel, text: item.textContent.trim(), secondary: item.classList.contains('is-secondary'), bg: getComputedStyle(item).backgroundColor })));
    expect(data.map(item => item.map), `${key}: ordine`).toEqual(apple ? ['apple', 'google'] : ['google', 'apple']);
    expect(data.map(item => item.text)).toEqual(apple ? ['Apple Maps', 'Google Maps'] : ['Google Maps', 'Apple Maps']);
    for (const item of data) {
      expect(item.href).toBe(urls[key][item.map]);
      expect(item).toMatchObject({ target: '_blank', rel: 'noopener noreferrer' });
    }
    expect(data[0].secondary, 'il preferito è pieno').toBe(false);
    expect(data[0].bg).not.toBe('rgba(0, 0, 0, 0)');
    expect(data[1].secondary).toBe(true);
    await page.keyboard.press('Escape');
  }
});

test('INV-MAP-003 F36 · Android: Google Maps per primo', async ({ browser }) => {
  const context = await browser.newContext({ userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36', viewport: { width: 390, height: 844 }, hasTouch: true, storageState: { cookies: [], origins: [{ origin: 'http://127.0.0.1:5173', localStorage: [{ name: 'invito-intro-visto', value: '1' }] }, { origin: 'http://127.0.0.1:4173', localStorage: [{ name: 'invito-intro-visto', value: '1' }] }] } });
  const page = await context.newPage();
  await open(page);
  await page.locator('.luogo-pill[data-luogo="chiesa"]').click();
  expect(await page.locator('.luogo-info[data-luogo="chiesa"] .map-links a').evaluateAll(items => items.map(item => item.dataset.map))).toEqual(['google', 'apple']);
  await context.close();
});

test('INV-MAP-003 F36 · fine scena: il ricevimento è intero e non coperto dalla sezione dopo, con aria sotto la scena', async ({ page }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 640 }]) {
    await page.setViewportSize(viewport);
    await open(page);
    await page.waitForTimeout(200);
    // si scorre fino a vedere la fine della scena e l'inizio della sezione dopo
    await page.locator('.luoghi-s1b').evaluate(el => scrollTo(0, el.getBoundingClientRect().bottom + scrollY - innerHeight + 120));
    await page.waitForTimeout(2600);
    const r = await page.evaluate(() => {
      const section = document.querySelector('.luoghi-s1b').getBoundingClientRect(), card = document.querySelector('.luoghi-card').getBoundingClientRect();
      const next = [...document.querySelectorAll('main > section')].find(el => el.getBoundingClientRect().top >= section.bottom - 1 && el.offsetParent && !el.classList.contains('map-scene'));
      const pill = document.querySelector('.luogo-pill[data-luogo="villa"]').getBoundingClientRect();
      const title = (next.querySelector('h2') || next).getBoundingClientRect();
      const hit = document.elementFromPoint(pill.left + pill.width / 2, pill.top + pill.height / 2);
      return { section: [section.top, section.bottom], card: [card.top, card.bottom, card.left, card.right], pill: [pill.top, pill.bottom, pill.left, pill.right], nextTop: next.getBoundingClientRect().top, title: title.top, hit: Boolean(hit?.closest('.luogo-pill')) };
    });
    const where = `${viewport.width}×${viewport.height}`;
    expect(r.pill[0], `${where}: pillola dentro la scheda (sopra)`).toBeGreaterThanOrEqual(r.card[0]);
    expect(r.pill[1], `${where}: pillola dentro la scheda (sotto)`).toBeLessThanOrEqual(r.card[1]);
    expect(r.pill[2]).toBeGreaterThanOrEqual(r.card[2] - 1);
    expect(r.pill[3]).toBeLessThanOrEqual(r.card[3] + 1);
    expect(r.hit, `${where}: la pillola non è coperta da altro`).toBe(true);
    expect(r.title - r.card[1], `${where}: almeno 48 px d'aria fra la scena e il titolo dopo`).toBeGreaterThanOrEqual(48);
    expect(r.section[1], `${where}: la sezione contiene la scheda`).toBeGreaterThanOrEqual(r.card[1]);
  }
});
