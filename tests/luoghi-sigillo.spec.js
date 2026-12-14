import { test as base, expect } from '@playwright/test';

// F33 · due difetti visti sul sito online a 390×844: blocchi dei luoghi in colonna stretta e menu a sigillo che scompariva scorrendo.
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

async function sceneAt(page, fraction) {
  await page.evaluate(f => {
    const scene = document.querySelector('.map-scene');
    const run = scene.offsetHeight - scene.querySelector('.map-stage').offsetHeight;
    scrollTo(0, scene.getBoundingClientRect().top + scrollY + run * f);
  }, fraction);
  await page.waitForTimeout(1400);
}

test('INV-MAP-002 F33 · luoghi a due colonne: testo a sinistra, pulsanti a destra, niente sopra l’illustrazione', async ({ page }) => {
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.goto('/?prova&intro=0&luoghi=f33');
    await expect(page.locator('#float-cta')).toBeVisible();
    await sceneAt(page, 0);
    // Misure di layout (offset), immuni a scorrimento dello stage e alle scale d'ingresso dei pezzi: tutto in coordinate della tela.
    const m = await page.evaluate(() => {
      const art = document.querySelector('.map-art');
      const box = (el, parent) => ({ left: el.offsetLeft + parent.left, top: el.offsetTop + parent.top, right: el.offsetLeft + el.offsetWidth + parent.left, bottom: el.offsetTop + el.offsetHeight + parent.top });
      const origin = { left: 0, top: 0 };
      const artBox = box(art, origin);
      const pieces = [...art.querySelectorAll(':scope > .map-piece')].map(p => box(p, artBox));
      const labels = [...document.querySelectorAll('.map-label')].map(label => {
        const labelBox = box(label, origin);
        const wordSplit = [...label.querySelectorAll('.map-where, address, .eyebrow')].some(el => {
          const words = [];
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            for (const hit of node.data.matchAll(/\S+/g)) { const r = document.createRange(); r.setStart(node, hit.index); r.setEnd(node, hit.index + hit[0].length); words.push(r.getClientRects().length); }
          }
          return words.some(n => n > 1) || el.scrollWidth > el.clientWidth + 1;
        });
        const items = [...label.querySelectorAll('.eyebrow, .map-where, time, address, .map-links a')].map(el => ({ name: el.className || el.tagName, kind: el.matches('a') ? 'button' : 'text', ...(() => {
          const parent = el.closest('.map-links') ? box(el.closest('.map-links'), labelBox) : el.closest('.map-label-text') ? box(el.closest('.map-label-text'), labelBox) : labelBox;
          return box(el, parent);
        })(), width: el.offsetWidth, height: el.getBoundingClientRect().height, href: el.href || null, map: el.dataset.map || null, target: el.target || null, label: el.getAttribute('aria-label') }));
        return { cls: label.className, box: labelBox, items, wordSplit, inside: labelBox.left >= 0 && labelBox.right <= document.querySelector('.map-canvas').offsetWidth };
      });
      return { pieces, labels };
    });
    const tag = `${viewport.width}×${viewport.height}`;
    for (const label of m.labels) {
      expect(label.wordSplit, `${tag} ${label.cls}: nessuna parola spezzata`).toBe(false);
      expect(label.inside, `${tag} ${label.cls}: dentro la tela`).toBe(true);
      const buttons = label.items.filter(i => i.kind === 'button');
      expect(buttons, `${tag}: due pulsanti`).toHaveLength(2);
      for (const b of buttons) expect(b.height, `${tag} altezza pulsante`).toBeCloseTo(48, 0);
      expect(Math.abs(buttons[0].width - buttons[1].width), `${tag} larghezza uguale`).toBeLessThan(0.5);
      // testo a sinistra dei pulsanti (due colonne) o sopra (una colonna sola): mai sovrapposti
      const texts = label.items.filter(i => i.kind === 'text');
      for (const t of texts) for (const b of buttons) expect(overlap(t, b), `${tag} ${t.name} / pulsante`).toBe(false);
      for (const [i, a] of label.items.entries()) {
        for (const b of label.items.slice(i + 1)) expect(overlap(a, b), `${tag} ${a.name} / ${b.name}`).toBe(false);
        for (const [k, piece] of m.pieces.entries()) expect(overlap(a, piece), `${tag} ${label.cls} ${a.name} sul pezzo ${k + 1}`).toBe(false);
      }
      if (viewport.width >= 320) expect(Math.min(...buttons.map(b => b.left)), `${tag}: pulsanti a destra del testo`).toBeGreaterThan(Math.max(...texts.map(t => t.left)));
    }
    // I pulsanti restano quelli di prima: indirizzi, Mappe e nuova scheda.
    const church = m.labels[0].items.filter(i => i.kind === 'button');
    expect(church.map(b => b.map)).toEqual(['google', 'apple']);
    expect(church.every(b => b.target === '_blank')).toBe(true);
  }
});

test('INV-MAP-002 F33 · i blocchi sono interi nello schermo: cerimonia a inizio scena, ricevimento a fine scena', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'la scena statica scorre con la pagina');
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.goto('/?prova&intro=0&luoghi=f33');
    await expect(page.locator('#float-cta')).toBeVisible();
    for (const [fraction, selector] of [[0, '.map-label-church'], [1, '.map-label-villa']]) {
      await sceneAt(page, fraction);
      const rect = await page.locator(selector).evaluate(el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });
      expect(rect.top, `${viewport.width}×${viewport.height} ${selector} in alto`).toBeGreaterThanOrEqual(0);
      expect(rect.bottom, `${viewport.width}×${viewport.height} ${selector} in basso`).toBeLessThanOrEqual(viewport.height);
    }
  }
});

// Il sigillo: scorrendo tutta la pagina a passi, resta lì, identico, visibile e raggiungibile.
test(`INV-NAV-002 F33 · menu a sigillo fermo in ogni punto dello scorrimento`, async ({ page }, info) => {
  test.setTimeout(240000);
  for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 640 }]) {
    await page.setViewportSize(viewport);
    await page.goto(`/?prova&intro=0&menu=sigillo`);
    const toggle = page.locator('#menu-toggle');
    await expect(toggle.locator('.menu-face-seal')).toBeVisible();
    const read = () => page.evaluate(() => {
      const el = document.getElementById('menu-toggle');
      const r = el.getBoundingClientRect(), s = getComputedStyle(el);
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const field = [...document.querySelectorAll('#rsvp-form :is(input, textarea, button), #rsvp-existing button, #rsvp-reopen')].filter(c => { const b = c.getBoundingClientRect(); return b.width > 0 && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top; }).length;
      return { box: [r.left, r.top, r.width, r.height].map(n => +n.toFixed(2)), opacity: s.opacity, visibility: s.visibility, pointer: s.pointerEvents, transform: s.transform, hit: hit === el || el.contains(hit), field };
    });
    await page.waitForTimeout(300);
    const home = await read();
    const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const stops = [];
    for (let y = 0; y <= total; y += viewport.height * 0.8) stops.push(Math.round(y));
    stops.push(total);
    const seen = new Set();
    for (const [index, y] of stops.entries()) {
      await page.evaluate(top => scrollTo(0, top), y);
      // subito (dissolvenza in corso) e a riposo (dopo il tempo del ritiro)
      for (const wait of index % 3 === 0 ? [0, 450] : [0]) {
        if (wait) await page.waitForTimeout(wait);
        const state = await read();
        const where = `${viewport.width}×${viewport.height} y=${y} t=${wait}`;
        expect(state.box, `${where}: stesso punto`).toEqual(home.box);
        expect(state, where).toMatchObject({ opacity: '1', visibility: 'visible', pointer: 'auto', hit: true });
        expect(['none', 'matrix(1, 0, 0, 1, 0, 0)'], `${where}: nessuno scivolamento`).toContain(state.transform);
        seen.add(state.field);
      }
    }
    // sopra il modulo il sigillo non copre i campi: la fascia a destra è libera (con il cerchio si ritirava, qui resta fermo)
    expect([...seen], `${viewport.width}×${viewport.height}: il sigillo non copre campi del modulo`).toEqual([0]);
    // col foglio aperto resta visibile e chiude
    await toggle.click();
    await expect(page.locator('#menu-sheet')).toHaveClass(/is-open/);
    expect(await read()).toMatchObject({ opacity: '1', visibility: 'visible', hit: true });
    await toggle.click();
    await expect(page.locator('#menu-sheet')).not.toHaveClass(/is-open/);
  }
});

// F27 · «Menu»: il sigillo al posto del cerchio, con un'oscillazione ogni tanto finché non lo si tocca.
test('INV-NAV-002 F27 · menu a sigillo: si vede, apre il menu, oscilla solo prima del primo tocco e mai con riduci-movimento', async ({ page }, info) => {
  await page.goto('/?prova&intro=0&menu=sigillo');
  const toggle = page.locator('#menu-toggle');
  const seal = toggle.locator('.menu-face-seal');
  await expect(seal).toBeVisible();
  await expect(toggle.locator('.menu-face-dark')).toBeHidden();
  const size = await toggle.boundingBox();
  expect(size.width).toBeGreaterThanOrEqual(44);
  await expect(seal).toHaveJSProperty('complete', true);
  if (info.project.use.reducedMotion === 'reduce') {
    await page.waitForTimeout(3500);
    await expect(seal).toHaveCSS('animation-name', 'none');
  } else {
    await expect(toggle).toHaveClass(/is-hint/, { timeout: 5000 });
  }
  await toggle.click();
  await expect(page.locator('#menu-sheet')).toBeVisible();
  await expect(toggle).not.toHaveClass(/is-hint/);
  // predefinito per gli ospiti: il cerchio
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-menu', 'cerchio');
  await expect(page.locator('#menu-toggle .menu-face-seal')).toBeHidden();
  await expect(page.locator('#menu-toggle .menu-face-dark')).toBeVisible();
});
