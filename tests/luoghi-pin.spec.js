import { test as base, expect } from '@playwright/test';

// F37 · scena a 7 pezzi (F19/F33) con i tasti di F36 su chiesa e villa, fuori da ogni scheda; la finestra del luogo è quella di F36.
const test = base.extend({
  health: [async ({ page }, use) => {
    const issues = [];
    page.on('pageerror', error => issues.push(error.message));
    page.on('console', message => { if (message.type() === 'error') issues.push(message.text()); });
    page.on('requestfailed', request => { if (!/cancel|abort/i.test(request.failure()?.errorText || '')) issues.push(`Richiesta fallita: ${request.url()}`); });
    page.on('response', response => { if (response.status() >= 400) issues.push(`HTTP ${response.status()}: ${response.url()}`); });
    await use(issues);
    expect(issues, 'Nessun errore JavaScript o asset critico fallito').toEqual([]);
  }, { auto: true }],
});

const VIEWPORTS = [{ width: 390, height: 844 }, { width: 320, height: 640 }];
const isReduced = info => info.project.name === 'reduced-motion';
const sceneAt = (page, f) => page.evaluate(fraction => {
  const scene = document.querySelector('.map-scene');
  const run = scene.offsetHeight - scene.querySelector('.map-stage').offsetHeight;
  scrollTo(0, scene.getBoundingClientRect().top + scrollY + Math.max(0, run) * fraction);
}, f);
async function open(page, query = '') {
  await page.goto('/?prova&intro=0&luoghi=f33p' + query);
  await expect(page.locator('.map-scene')).toBeVisible();
  await expect(page.locator('.map-pins .luogo-pill')).toHaveCount(2);
  await page.waitForLoadState('networkidle');
}

test('INV-MAP-004 F37 · alternativa F33: scena a pezzi senza scheda, né bordi, né testi a due colonne', async ({ page }) => {
  await open(page);
  await expect(page.locator('html')).toHaveAttribute('data-luoghi', 'f33p');
  await expect(page.locator('.luoghi-s1b')).toBeHidden();
  await expect(page.locator('.map-label')).toHaveCount(2);
  for (const label of await page.locator('.map-label').all()) await expect(label).toBeHidden();
  const frame = await page.locator('.map-scene').evaluate(scene => {
    const nodes = [scene, ...scene.querySelectorAll('.map-stage, .map-canvas, .map-art')];
    return nodes.map(node => { const css = getComputedStyle(node); return { border: parseFloat(css.borderTopWidth) + parseFloat(css.borderLeftWidth), shadow: css.boxShadow, outline: css.outlineStyle, ring: !!node.closest('.luoghi-card') }; });
  });
  for (const node of frame) expect(node).toMatchObject({ border: 0, shadow: 'none', outline: 'none', ring: false });
});

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    test(`INV-MAP-004 F37 · i due tasti entrano dopo il proprio edificio, restano nello schermo e non si toccano (${viewport.width})`, async ({ page }, info) => {
      await open(page);
      const chiesa = page.locator('.map-pins .luogo-pill[data-luogo="chiesa"]'), villa = page.locator('.map-pins .luogo-pill[data-luogo="villa"]');
      await sceneAt(page, 0);
      if (!isReduced(info)) await expect(villa).toHaveCSS('opacity', '0');
      await sceneAt(page, 1);
      await expect(chiesa).toHaveCSS('opacity', '1');
      await expect(villa).toHaveCSS('opacity', '1');
      await page.waitForTimeout(500);
      const boxes = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.map-pins .luogo-pill')].map(pill => {
        const r = pill.getBoundingClientRect(), pin = pill.querySelector('.luogo-pin').getBoundingClientRect();
        return [pill.dataset.luogo, { left: r.left, right: r.right, top: r.top, bottom: r.bottom, pinW: pin.width, name: getComputedStyle(pill.querySelector('.luogo-label')).display === 'none' ? '' : pill.querySelector('.luogo-label').textContent.trim() }];
      })));
      for (const [name, r] of Object.entries(boxes)) {
        expect(r.left, `${name}: l'etichetta non esce a sinistra`).toBeGreaterThanOrEqual(0);
        expect(r.right, `${name}: l'etichetta non esce a destra`).toBeLessThanOrEqual(viewport.width);
        expect(r.bottom - r.top, `${name}: un solo bersaglio alto almeno 44 px`).toBeGreaterThanOrEqual(44);
      }
      // versione approvata del 01/12: l'etichetta è il nome del luogo, anche a 320 px
      expect([boxes.chiesa.name, boxes.villa.name]).toEqual(['Santa Lucia al Colle', 'Le Ginestre']);
    });

    test(`INV-MAP-004 F37 · a fine scena la villa è intera, con aria ≥ 48 px prima della sezione dopo (${viewport.width})`, async ({ page }, info) => {
      await open(page);
      await sceneAt(page, 1);
      await page.waitForTimeout(600);
      const r = await page.evaluate(() => {
        const villa = document.querySelector('img.map-villa').getBoundingClientRect();
        let next = document.querySelector('.map-scene').nextElementSibling;
        while (next && !next.offsetParent) next = next.nextElementSibling;   // la prossima sezione visibile
        const scene = document.querySelector('.map-scene').getBoundingClientRect();
        return { villaTop: villa.top, villaBottom: villa.bottom, sceneBottom: scene.bottom, nextTop: next.getBoundingClientRect().top, vh: innerHeight };
      });
      if (!isReduced(info)) {   // con riduci-movimento la scena è un quadro nel flusso, più alto dello schermo
        expect(r.villaTop, 'la villa è tutta nello schermo').toBeGreaterThanOrEqual(0);
        expect(r.villaBottom).toBeLessThanOrEqual(r.vh);
      }
      expect(r.nextTop - r.villaBottom, 'aria sotto la scena').toBeGreaterThanOrEqual(48);
    });
  });
}

test('INV-MAP-004 F37 · il tasto apre la finestra di F36 (orario, nome, indirizzo, due mappe); Esc chiude e il focus torna al tasto', async ({ page }, info) => {
  await open(page);
  await sceneAt(page, 1);
  const villa = page.locator('.map-pins .luogo-pill[data-luogo="villa"]');
  await expect(villa).toHaveCSS('opacity', '1');
  await villa.click();
  const dialog = page.locator('.luogo-layer .luogo-info[data-luogo="villa"]');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('role', 'dialog');
  await expect(dialog.locator('time')).toHaveText('13:30');
  await expect(dialog.locator('h3')).toHaveText('Villa Le Ginestre');
  await expect(dialog.locator('address')).toContainText('Valleverde');
  await expect(dialog.locator('a[data-map]')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(villa).toBeFocused();
  // la chiesa, in alto nella scena
  await sceneAt(page, 0.2);
  const chiesa = page.locator('.map-pins .luogo-pill[data-luogo="chiesa"]');
  await expect(chiesa).toHaveCSS('opacity', '1');
  await chiesa.click();
  await expect(page.locator('.luogo-layer .luogo-info[data-luogo="chiesa"] time')).toHaveText('11:00');
  await page.locator('.luogo-layer .luogo-chiudi').first().click();
  await expect(page.locator('.luogo-layer.is-open')).toHaveCount(0);
});

test('INV-MAP-004 F37 · riduci-movimento: pin visibili e fermi', async ({ page }, info) => {
  test.skip(!isReduced(info), 'solo profilo reduced-motion');
  await open(page);
  for (const pill of await page.locator('.map-pins .luogo-pill').all()) {
    await expect(pill).toHaveCSS('opacity', '1');
    expect(await pill.locator('.luogo-pin').evaluate(pin => getComputedStyle(pin).transform)).toBe('none');
  }
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('INV-MAP-004 F37 · pesi: solo le immagini della scena scelta si scaricano', async ({ page }) => {
  const requested = new Set();
  page.on('request', request => { const path = new URL(request.url()).pathname; if (path.includes('/scene/percorso')) requested.add(path.includes('percorso-s1b') ? 's1b' : 'f33'); });
  await open(page);
  await sceneAt(page, 0.5);
  await expect.poll(() => requested.size, { timeout: 8000 }).toBeGreaterThan(0);
  await page.waitForTimeout(800);
  expect([...requested]).toEqual(['f33']);
});

test('INV-MAP-004 F37 · le tre alternative nel tester: S1b nella scheda ha il bordo, senza card no', async ({ page }) => {
  await page.goto('/?prova&intro=0&luoghi=libera');
  await expect(page.locator('.luoghi-s1b')).toBeVisible();
  await expect(page.locator('.luoghi-card')).toHaveCSS('border-top-width', '0px');
  await expect(page.locator('.map-scene')).toBeHidden();
  await expect(page.locator('.map-pins')).toHaveCount(0);
});
