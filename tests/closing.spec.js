import { test as base, expect } from '@playwright/test';

// F31 · chiusura della pagina: sigillo, «Vi aspettiamo», data, due rami d'ulivo agli angoli bassi e tre petali che partono dal sigillo.
const test = base.extend({
  health: [async ({ page }, use) => {
    const issues = [];
    page.on('pageerror', error => issues.push(error.message));
    page.on('console', message => { if (message.type() === 'error' && !message.location().url.includes('/__rsvp')) issues.push(message.text()); });
    page.on('requestfailed', request => { if (!request.url().includes('/__rsvp')) issues.push(`Richiesta fallita: ${request.url()}`); });
    await use(issues);
    expect(issues, 'Nessun errore JavaScript o asset fallito').toEqual([]);
  }, { auto: true }],
});

const FILES = /\/cornice\/(?:petalo-[123]|ramo-ulivo-[12])\.webp/;
const reduced = info => info.project.use.reducedMotion === 'reduce';
const SIZES = [[390, 844], [360, 740], [375, 667], [320, 640]];

async function toFooter(page) {
  await page.evaluate(() => document.fonts.ready);
  // la pagina cresce ancora mentre le immagini pigre arrivano: si scende finché il fondo non è fermo
  for (let k = 0; k < 6; k++) { await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(450); }
  await page.waitForFunction(() => Math.abs(scrollY + innerHeight - document.documentElement.scrollHeight) < 1);
  await expect(page.locator('footer.closing .closing-branch').first()).toHaveJSProperty('complete', true, { timeout: 8000 });
  await page.waitForFunction(() => [...document.querySelectorAll('footer.closing img.closing-branch, footer.closing img.closing-petal')].every(img => img.complete && img.naturalWidth > 0));
}

// misure in pagina: data, nomi (rettangolo del testo), sigillo, rami (riquadro e punto più alto delle foglie, dal canale alfa dell'immagine)
const measure = () => page => page.evaluate(async () => {
  const footer = document.querySelector('footer.closing'), f = footer.getBoundingClientRect();
  const range = el => { const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom }; };
  const box = el => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height }; };
  const leafTop = img => {
    const canvas = document.createElement('canvas'); canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let row = 0, xs = [];
    for (; row < canvas.height && !xs.length; row++) for (let x = 0; x < canvas.width; x++) if (data[(row * canvas.width + x) * 4 + 3] > 60) xs.push(x);
    const px = xs.reduce((a, b) => a + b, 0) / xs.length, py = row - 1;
    const style = getComputedStyle(img), [ox, oy] = style.transformOrigin.split(' ').map(parseFloat), m = new DOMMatrix(style.transform);
    const p = m.transformPoint(new DOMPoint(px * img.offsetWidth / img.naturalWidth - ox, py * img.offsetHeight / img.naturalHeight - oy));
    return { x: f.left + img.offsetLeft + ox + p.x, y: f.top + img.offsetTop + oy + p.y };
  };
  const branches = [...footer.querySelectorAll('.closing-branch')];
  return {
    footer: box(footer), seal: box(footer.querySelector('.closing-seal')), signature: range(footer.querySelector('.signature')),
    names: range(footer.querySelector('.signature-names')), date: box(footer.querySelector('.closing-date')),
    branches: branches.map(box), widths: branches.map(img => img.offsetWidth), leaves: branches.map(leafTop), viewport: { width: innerWidth, height: innerHeight }, page: document.documentElement.scrollHeight,
  };
});

const overlap = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

test('F31 F49 · sigillo da 84 px, saluto e data nell’ordine; i rami d’ulivo non toccano data e nomi alle quattro larghezze, con la cima delle foglie almeno 24 px sotto la data', async ({ context }) => {
  for (const [width, height] of SIZES) {
    // una pagina nuova per misura: cambiare indirizzo interromperebbe le immagini pigre ancora in arrivo
    const page = await context.newPage();
    await page.setViewportSize({ width, height });
    await page.goto('/?intro=0');
    await toFooter(page);
    const m = await measure()(page);
    const label = `${width}×${height}`;
    expect(Math.round(m.seal.width), `${label}: sigillo`).toBe(84);
    expect(m.seal.bottom, `${label}: sigillo sopra il saluto`).toBeLessThan(m.signature.top);
    expect(m.names.bottom, `${label}: nomi sopra la data`).toBeLessThan(m.date.top);
    expect(m.branches.length).toBe(2);
    for (const [i, b] of m.branches.entries()) {
      expect(m.widths[i], `${label}: ramo ${i} largo 107-120 px (mai oltre 130)`).toBeLessThanOrEqual(130);
      expect(overlap(b, m.names), `${label}: ramo ${i} non copre i nomi`).toBe(false);
      expect(overlap(b, m.date), `${label}: ramo ${i} non copre la data`).toBe(false);
      expect(overlap(b, m.signature), `${label}: ramo ${i} non copre «Vi aspettiamo»`).toBe(false);
      const gap = m.leaves[i].y - m.date.bottom;
      expect(gap, `${label}: ramo ${i} cima foglie ${gap.toFixed(1)} px sotto la data`).toBeGreaterThanOrEqual(24);
      // F48/F49 (versione approvata del 01/12): rami più piccoli e più bassi, sotto la data c'è la fascia del ritratto (--closing-lane): niente più tetto di 32 px.
    }
    // inclinazioni specchiate, tagliati dai lati e dal fondo della pagina
    expect(m.branches[0].left, `${label}: sinistro tagliato dal lato`).toBeLessThanOrEqual(0);
    expect(m.branches[1].right, `${label}: destro tagliato dal lato`).toBeGreaterThanOrEqual(m.viewport.width);
    expect(m.branches[0].bottom, `${label}: sinistro tagliato dal fondo`).toBeGreaterThan(m.footer.bottom);
    const angles = await page.evaluate(() => [...document.querySelectorAll('.closing-branch')].map(img => { const m = new DOMMatrix(getComputedStyle(img).transform); return [Math.atan2(m.b, m.a) * 180 / Math.PI, m.a * m.d - m.b * m.c]; }));
    expect(Math.abs(angles[0][0] - 16), 'sinistro +16°').toBeLessThan(0.5);
    expect(angles[1][1], 'destro specchiato').toBeLessThan(0);
    await page.close();
  }
});

test('INV-PERF-001 F31 · rami e petali non si scaricano finché il footer è lontano', async ({ page }) => {
  const seen = [];
  page.on('request', request => { if (FILES.test(request.url())) seen.push(request.url().split('/').pop()); });
  await page.goto('/?intro=0');
  await page.waitForLoadState('load');
  await page.waitForTimeout(1500);
  expect(seen, 'in cima alla pagina nessun file della chiusura').toEqual([]);
  expect(await page.locator('.closing-petal').count(), 'nessun petalo prima del footer').toBe(0);
  await toFooter(page);
  await expect.poll(() => [...new Set(seen)].sort(), { timeout: 8000 }).toEqual(['petalo-1.webp', 'petalo-2.webp', 'petalo-3.webp', 'ramo-ulivo-1.webp', 'ramo-ulivo-2.webp']);
  expect(await page.locator('.closing-petal').count()).toBe(3);
});

test('F31 · la voce «Chiusura» del pannello ?prova riporta i due alberelli', async ({ page }) => {
  await page.goto('/?prova&intro=0&chiusura=attuale');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(600);
  await expect(page.locator('footer.closing .closing-seal')).toBeHidden();
  await expect(page.locator('footer.closing .closing-date')).toBeHidden();
  await expect(page.locator('footer.closing .closing-ground')).toBeHidden();
  await expect(page.locator('footer.closing .journey-decor img').first()).toBeAttached();
  expect(await page.locator('footer.closing .closing-petal').count(), 'con «attuale» i petali non vengono montati').toBe(0);
  await page.evaluate(() => document.querySelector('.variants-toggle').click());
  await page.getByLabel('Ulivo e petali · scelta').check();
  await toFooter(page);
  await expect(page.locator('footer.closing .closing-seal')).toBeVisible();
  await expect(page.locator('footer.closing .closing-petal')).toHaveCount(3);
});

// rettangoli dei tre petali nel tempo
const petalBoxes = page => page.evaluate(() => [...document.querySelectorAll('.closing-petal')].map(img => { const b = img.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, opacity: parseFloat(getComputedStyle(img).opacity) }; }));

test('F31 · i petali partono dal sigillo, scendono accanto ai nomi senza coprire i testi e si fermano fuori schermo (statici con riduci-movimento)', async ({ page }, info) => {
  test.setTimeout(90000);
  for (const [width, height] of [[390, 844], [320, 640]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/?intro=0');
    await toFooter(page);
    await expect(page.locator('.closing-petal')).toHaveCount(3);
    const m = await measure()(page);
    const texts = [m.names, m.signature, m.date];
    if (reduced(info)) {
      const first = await petalBoxes(page);
      await page.waitForTimeout(1200);
      expect(await petalBoxes(page), 'con riduci-movimento i petali non si muovono').toEqual(first);
      for (const [i, b] of first.entries()) {
        expect(b.opacity, `petalo ${i} visibile`).toBe(1);
        expect(b.top, `petalo ${i} sotto il sigillo`).toBeGreaterThan(m.seal.top);
        expect(b.bottom, `petalo ${i} sopra i rami`).toBeLessThan(Math.min(...m.branches.map(r => r.top)));
        for (const t of texts) expect(overlap(b, t), `${width}: petalo ${i} non copre i testi`).toBe(false);
      }
      continue;
    }
    // sfasati: dopo ~9 s ogni petalo è partito dal sigillo almeno una volta; non toccano mai i testi né i rami
    let travelled = 0, nearest = Infinity, maxOpacity = 0;
    const origin = { x: m.seal.left + m.seal.width / 2, y: m.seal.top + m.seal.height / 2 };
    for (let k = 0; k < 75; k++) {
      const boxes = await petalBoxes(page);
      for (const [i, b] of boxes.entries()) {
        if (b.opacity < 0.05) continue;
        maxOpacity = Math.max(maxOpacity, b.opacity);
        for (const t of texts) expect(overlap(b, t), `${width}: petalo ${i} copre un testo a ${k * 0.2} s`).toBe(false);
        for (const r of m.branches) expect(b.bottom <= r.top + 1 || b.opacity < 0.2, `${width}: petalo ${i} sfumato prima dei rami (opacità ${b.opacity})`).toBe(true);
        nearest = Math.min(nearest, Math.hypot((b.left + b.right) / 2 - origin.x, (b.top + b.bottom) / 2 - origin.y));
        travelled = Math.max(travelled, b.top - origin.y);
      }
      await page.waitForTimeout(200);
    }
    expect(nearest, 'il primo istante visibile di un petalo è vicino al sigillo').toBeLessThan(m.seal.width * 1.6);
    expect(maxOpacity).toBeGreaterThan(0.9);
    expect(travelled, 'cade verso i rami').toBeGreaterThan(m.seal.height);
    // fuori schermo i petali si fermano
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(500);
    const away = await petalBoxes(page);
    await page.waitForTimeout(1200);
    expect(await petalBoxes(page), 'fuori schermo i petali sono fermi').toEqual(away);
  }
});
