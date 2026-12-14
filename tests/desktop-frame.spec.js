import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

// Cornice desktop (INV-DESK-001..005). Rete simulata: nessuna chiamata vera ad Airtable.
// Il contesto è creato a mano perché la cornice dipende da larghezza e tipo di puntatore, non dal profilo del dispositivo.
const BUILD = 'http://127.0.0.1:4173';
const DESKTOP_ONLY = /desktop-frame|\/desktop-[\w-]+\.(js|css)|desktop\.css|peony-backdrop/;
const INVITE_ONLY = /\/(hero|busta|library|scene|luoghi)\/|\/api\/|\/src\/main\.js|\/src\/styles\/main\.css|\/assets\/invite-|\.woff/;

test.beforeEach(({}, testInfo) => {
  test.skip(!['desktop-chromium', 'ios-webkit'].includes(testInfo.project.name), 'la cornice si prova una volta per motore: Chromium e WebKit');
});

async function open(browser, { width = 1440, height = 900, hasTouch = false, url = '/?intro=0', javaScriptEnabled = true, reducedMotion = 'reduce' } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch, isMobile: false, deviceScaleFactor: 1, reducedMotion, javaScriptEnabled });
  const posts = [];
  await context.route('**/api/**', route => route.fulfill({ json: { ok: false, unlocked: false } }));
  await context.route('**/api/nucleo?**', route => route.fulfill({ json: { ok: true, cognome: 'Rinaldi', componenti: 2, risposta: null } }));
  await context.route('**/__rsvp', route => { posts.push(route.request().postDataJSON()); return route.fulfill({ json: { ok: true } }); });
  const page = await context.newPage();
  const requests = [];
  page.on('request', request => requests.push({ url: request.url(), outer: !request.frame().parentFrame(), type: request.resourceType() }));
  await page.goto(url);
  return { context, page, requests, posts };
}

async function invitation(page, { framed }) {
  if (framed) await expect.poll(() => page.frames().length).toBe(2);
  const frame = framed ? page.frames()[1] : page.mainFrame();
  await expect(frame.locator('#calendar-download')).toBeEnabled();
  return frame;
}

const isFine = page => page.evaluate(() => matchMedia('(pointer: fine)').matches);

for (const [width, height] of [[700, 900], [721, 900], [1440, 900], [1440, 700]]) {
  test(`INV-DESK-001 · ${width}×${height} con puntatore fine: un solo telefono centrato`, async ({ browser }) => {
    const { context, page } = await open(browser, { width, height });
    const invite = await invitation(page, { framed: true });
    const frameHeight = Math.min(860, height - 64);
    await expect.poll(() => page.locator('iframe').boundingBox()).toEqual({ x: (width - 410) / 2, y: (height - frameHeight) / 2, width: 410, height: frameHeight });
    await expect(page.locator('main, footer')).toHaveCount(0);
    // versione approvata del 01/12: la pagina esterna ha solo un titolo per i lettori di schermo, invisibile (nessun secondo invito)
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.locator('h1').evaluate(node => { const r = node.getBoundingClientRect(); return r.width <= 1 && r.height <= 1; })).toBe(true);
    await expect(invite.locator('h1')).toHaveCount(1);
    await expect(invite.locator('iframe')).toHaveCount(0);
    await context.close();
  });
}

for (const [label, options] of [['390×844 touch', { width: 390, height: 844, hasTouch: true }], ['699×900 fine', { width: 699 }], ['721×900 touch', { width: 721, hasTouch: true }], ['1440×900 touch', { hasTouch: true }]]) {
  test(`INV-DESK-004 · ${label}: invito diretto o a tutta finestra, nessun file della cornice sul telefono`, async ({ browser }) => {
    const { context, page, requests } = await open(browser, options);
    const framed = (options.width ?? 1440) >= 700 && await isFine(page);
    const invite = await invitation(page, { framed });
    if (!framed) {
      expect(page.frames()).toHaveLength(1);
      expect(requests.map(r => r.url).filter(url => DESKTOP_ONLY.test(url))).toEqual([]);
    }
    expect(await invite.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    await context.close();
  });
}

test('INV-DESK-002 · nel build la pagina esterna non monta e non scarica l’invito', async ({ browser }) => {
  const { context, page, requests } = await open(browser, { url: `${BUILD}/?intro=0` });
  await invitation(page, { framed: true });
  await page.waitForLoadState('networkidle');
  expect(requests.filter(r => r.outer && r.type !== 'document' && INVITE_ONLY.test(r.url)).map(r => r.url)).toEqual([]);
  expect(requests.filter(r => !r.outer && r.type === 'document')).toHaveLength(1);
  await context.close();
});

test('INV-DESK-002 · tutti i parametri arrivano identici all’iframe, e F37 invia una volta sola', async ({ browser }) => {
  const query = '?i=hdt268&intro=0&prova&x=a%2Bb&x=&altro=uno%20due';
  const { context, page, posts } = await open(browser, { url: `/${query}` });
  const invite = await invitation(page, { framed: true });
  expect(new URL(invite.url()).search).toBe(query);
  await expect(invite.locator('#rsvp-stage')).toHaveAttribute('data-quick', 'on');
  await invite.locator('[name="attendance"][value="yes"]').check();
  await expect(invite.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  expect(posts).toHaveLength(1);
  await context.close();
});

test('INV-DESK-003 · title, tastiera, ritorno del focus e rotella sullo sfondo', async ({ browser }) => {
  const { context, page } = await open(browser);
  const invite = await invitation(page, { framed: true });
  await expect(page.locator('iframe')).toHaveAttribute('title', /Arturo e Kira/);
  await invite.locator('#menu-toggle').focus();
  await page.keyboard.press('Enter');
  await expect(invite.locator('#menu-sheet')).toBeVisible();
  const before = await invite.evaluate(() => scrollY);
  await page.mouse.move(100, 450);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(200);
  expect(await invite.evaluate(() => scrollY), 'con una finestra aperta la pagina dietro resta ferma').toBe(before);
  await page.keyboard.press('Escape');
  await expect(invite.locator('#menu-sheet')).toBeHidden();
  await expect.poll(() => invite.evaluate(() => document.activeElement.id)).toBe('menu-toggle');
  await page.mouse.wheel(0, 420);
  await expect.poll(() => invite.evaluate(() => scrollY)).toBeGreaterThan(before);
  await context.close();
});

test('INV-DESK-003 · ridimensionando restano i campi non inviati', async ({ browser }) => {
  const { context, page } = await open(browser);
  const invite = await invitation(page, { framed: true });
  await invite.locator('#name').fill('Dato non inviato');
  await page.setViewportSize({ width: 699, height: 700 });
  await expect.poll(() => page.locator('iframe').boundingBox()).toEqual({ x: 0, y: 0, width: 699, height: 700 });
  await page.setViewportSize({ width: 1440, height: 900 });
  expect(page.frames()).toHaveLength(2);
  await expect(invite.locator('#name')).toHaveValue('Dato non inviato');
  await context.close();
});

test('INV-DESK-004 · lo sfondo si muove piano con il solo transform e si ferma con riduci-movimento', async ({ browser }) => {
  const { context, page } = await open(browser, { reducedMotion: 'no-preference' });
  await invitation(page, { framed: true });
  const backdrop = page.locator('.desktop-backdrop');
  const drift = () => backdrop.evaluate(element => element.getAnimations().map(animation => ({
    duration: animation.effect.getTiming().duration,
    properties: [...new Set(animation.effect.getKeyframes().flatMap(frame => Object.keys(frame)))].filter(key => !['offset', 'computedOffset', 'easing', 'composite'].includes(key)),
  })));
  await expect.poll(drift).toEqual([{ duration: 36000, properties: ['transform'] }]);
  expect(await backdrop.evaluate(element => getComputedStyle(element).filter)).toBe('none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(drift).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(async () => (await drift()).length).toBe(1);
  await context.close();
});

test('INV-DESK-005 · dentro la cornice: .ics, Google Calendar e Mappe', async ({ browser, browserName }) => {
  const { context, page } = await open(browser);
  const invite = await invitation(page, { framed: true });
  await invite.locator('#calendar-download').scrollIntoViewIfNeeded();
  const download = page.waitForEvent('download');
  await invite.locator('#calendar-download').click();
  const file = await download;
  expect(file.suggestedFilename(), browserName).toBe('arturo-kira-15-maggio-2027.ics');
  const ics = await readFile(await file.path(), 'utf8');
  expect(ics).toContain('DTSTART:20270522T090000Z');
  expect(ics).toContain('DTEND:20270522T100000Z');
  await expect(invite.locator('#google-calendar')).toHaveAttribute('href', /20270522T090000Z/);
  expect(await invite.locator('a[href*="maps"]').count()).toBeGreaterThan(0);
  await context.close();
});

test('INV-DESK-005 · senza JavaScript l’invito si legge e i metadati per WhatsApp restano', async ({ browser }) => {
  const { context, page } = await open(browser, { url: `${BUILD}/`, javaScriptEnabled: false });
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('#date-title')).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
  await context.close();
});

test('INV-DESK-001 · anche se il foglio di stile arriva dopo lo script, la cornice si compone', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false, reducedMotion: 'no-preference' });
  await context.route('**/api/**', route => route.fulfill({ json: { ok: false } }));
  await context.route('**/src/styles/desktop.css*', async route => { await new Promise(done => setTimeout(done, 1500)); await route.continue(); });
  const page = await context.newPage();
  await page.goto('/?intro=0');
  await expect.poll(() => page.locator('iframe').boundingBox()).toEqual({ x: 515, y: 32, width: 410, height: 836 });
  await expect.poll(() => page.locator('.desktop-backdrop').evaluate(element => element.getAnimations().length)).toBe(1);
  await context.close();
});

test('INV-DESK-001 · se lo script della cornice non parte, il telefono resta usabile', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false });
  const page = await context.newPage();
  await page.route('**/src/desktop-frame.js', route => route.abort());
  await page.goto('/?intro=0');
  const invite = await invitation(page, { framed: true });
  await expect(invite.locator('h1')).toBeVisible();
  await context.close();
});
