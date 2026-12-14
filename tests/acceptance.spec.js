import { test as base, expect } from '@playwright/test';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

// Gli errori del SOLO endpoint RSVP sono attesi nei test di fallimento;
// qualsiasi altro errore di console o richiesta fallita rimane un fallimento.
const test = base.extend({
  health: [async ({ page }, use) => {
    const issues = [];
    page.on('pageerror', error => issues.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' && !message.location().url.includes('/__rsvp')) issues.push(message.text());
    });
    page.on('requestfailed', request => {
      if (!request.url().includes('/__rsvp')) issues.push(`Richiesta fallita: ${request.url()}`);
    });
    page.on('response', response => {
      if (response.status() >= 400 && !response.url().includes('/__rsvp')) issues.push(`HTTP ${response.status()}: ${response.url()}`);
    });
    await use(issues);
    expect(issues, 'Nessun errore JavaScript o asset critico fallito').toEqual([]);
  }, { auto: true }],
});

async function open(page) {
  await page.goto('/');
  await expect(page.locator('#rsvp-submit')).toBeEnabled();
}
// F35: il modulo è una card con bordo in pagina, sotto «Ci sarete?» (predefinito); con ?prova&modulo=float è una finestra modale.
async function openRsvp(page) {
  await open(page);
  await page.locator('#rsvp-dialog').scrollIntoViewIfNeeded();
  await expect(page.locator('#rsvp-dialog')).toBeVisible();
}
async function openFloatRsvp(page) {
  await page.goto('/?prova&intro=0&modulo=float');
  await expect(page.locator('#rsvp-submit')).toBeEnabled();
  await page.locator('#rsvp-open').tap();
  await expect(page.locator('#rsvp-stage')).toHaveClass(/is-open/);
  await expect(page.locator('#rsvp-dialog')).toBeVisible();
  await expect(page.locator('#rsvp-dialog')).toHaveCSS('transform', 'none'); // finita l'entrata
}
async function openExtras(page) {
  await page.locator('#rsvp-extras-toggle').tap();
  await expect(page.locator('#rsvp-extras')).toBeVisible();
}
async function fillValid(page, attendance = 'yes') {
  await page.getByLabel('Nome e cognome').fill('Maria Rossi');
  await page.locator(`[name="attendance"][value="${attendance}"]`).tap();
  await page.getByLabel('Numero totale di persone').fill('3');
  await page.getByLabel('Di cui bambini').fill('1');
}

test('INV-CNT-001 · countdown Europe/Rome futuro e avanzamento', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-05-21T08:58:57Z') });
  await page.clock.pauseAt(new Date('2027-05-21T08:58:58Z'));
  await open(page);
  await expect(page.locator('#days')).toHaveText('01');
  await expect(page.locator('#hours')).toHaveText('00');
  await expect(page.locator('#minutes')).toHaveText('01');
  await expect(page.locator('#seconds')).toHaveText('02');
  await page.clock.runFor(2000);
  await expect(page.locator('#seconds')).toHaveText('00');
  await expect(page.locator('#minutes')).toHaveText('01');
});

test('INV-CNT-002 · scadenza e nessun valore negativo', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-05-22T08:59:58Z') });
  await page.clock.pauseAt(new Date('2027-05-22T08:59:59Z'));
  await open(page);
  await expect(page.locator('#seconds')).toHaveText('01');
  await page.clock.runFor(1000);
  await expect(page.locator('#countdown-final')).toBeVisible();
  await expect(page.locator('#countdown')).toBeHidden();
  await page.clock.fastForward(86400000);
  await expect(page.locator('#seconds')).toHaveText('00');
});

test('INV-CNT-002 · apertura dopo la scadenza', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-05-23T12:00:00Z') });
  await open(page);
  await expect(page.locator('#countdown-final')).toHaveText('Il nostro per sempre è iniziato!');
  await expect(page.locator('#countdown')).toBeHidden();
});

test('INV-DATE-001 INV-LOC-001 INV-PROG-001 · data, luoghi e timeline', async ({ page }) => {
  await open(page);
  // F23: il mese di maggio 2027 al posto di 22 · 05 · 27 (scelta di Federico del 30/10).
  await expect(page.locator('.date-calendar caption')).toHaveText('Maggio 2027');
  await expect(page.locator('#date-title')).toContainText('22 maggio 2027');
  await expect(page.locator('address').first()).toContainText('Valleverde');
  await expect(page.locator('address').last()).toContainText('Via dei Glicini 12');
  await expect(page.locator('.places time')).toHaveText(['11:00', '13:30']);
  // F07: quattro tappe come nella composizione F04-programma; la prima è la cerimonia delle 11:00, già nel sito.
  await expect(page.locator('.timeline time')).toHaveText(['11:00', '13:30', '14:30', '20:00']);
  for (const link of await page.locator('.map-links a').all()) {
    const url = new URL(await link.getAttribute('href'));
    expect(['www.google.com', 'maps.apple.com']).toContain(url.hostname);
    expect(url.searchParams.get('query') || url.searchParams.get('q')).toBeTruthy();
    await expect(link).toContainText(/Apri in Mappe|Google Maps|Apple Maps/);
  }
});

test('INV-RSVP-001 · campi, scadenza e stato iniziale', async ({ page }) => {
  await openRsvp(page);
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'initial');
  for (const id of ['name', 'people', 'children']) await expect(page.locator(`#${id}`)).toBeVisible();
  // allergie e messaggio sono chiusi finché non si apre «Aggiungi allergie o un messaggio»
  await expect(page.locator('#rsvp-extras')).toBeHidden();
  await openExtras(page);
  for (const id of ['allergies', 'notes']) await expect(page.locator(`#${id}`)).toBeVisible();
  await expect(page.locator('[name="attendance"]')).toHaveCount(2);
  await expect(page.locator('#rsvp-deadline')).toContainText('15 marzo 2027');
});

test('INV-RSVP-002 · non valido e focus sul primo errore', async ({ page }) => {
  let requests = 0;
  await page.route('**/__rsvp', route => { requests++; return route.fulfill({ json: { ok: true } }); });
  await openRsvp(page);
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'invalid');
  await expect(page.locator('#name-error')).toBeVisible();
  await expect(page.locator('#attendance-error')).toBeVisible();
  await expect(page.locator('#name')).toBeFocused();
  expect(requests).toBe(0);
  await fillValid(page);
  await page.getByLabel('Numero totale di persone').fill('0');
  await page.getByLabel('Di cui bambini').fill('4');
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#people-error')).toBeVisible();
  await expect(page.locator('#children-error')).toBeVisible();
  expect(requests).toBe(0);
});

test('INV-RSVP-002/003 · invio, successo e doppio invio bloccato', async ({ page }) => {
  let requests = 0;
  let payload;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/__rsvp', async route => {
    requests++;
    payload = route.request().postDataJSON();
    await gate;
    await route.fulfill({ json: { ok: true } });
  });
  await openRsvp(page);
  await fillValid(page);
  await openExtras(page);
  await page.getByLabel('Allergie o intolleranze').fill('Frutta a guscio');
  await page.getByLabel('Un messaggio per gli sposi').fill('Grazie!');
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'submitting');
  await expect(page.locator('#rsvp-submit')).toBeDisabled();
  await page.locator('#rsvp-form').evaluate(form => {
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    form.dispatchEvent(new Event('submit', { cancelable: true }));
  });
  await expect.poll(() => requests).toBe(1);
  release();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  expect(payload).toEqual({ name: 'Maria Rossi', attendance: 'yes', people: 3, children: 1, allergies: 'Frutta a guscio', notes: 'Grazie!', website: '', token: '' });
  await expect(page.locator('#rsvp-status')).toContainText('la vostra risposta è arrivata');
  await page.locator('#rsvp-form').dispatchEvent('submit');
  expect(requests).toBe(1);
});

test('INV-RSVP-001/002 · risposta negativa accettata con zero ospiti', async ({ page }) => {
  let payload;
  await page.route('**/__rsvp', route => { payload = route.request().postDataJSON(); return route.fulfill({ json: { ok: true } }); });
  await openRsvp(page);
  await page.getByLabel('Nome e cognome').fill('Maria Rossi');
  await page.locator('[name="attendance"][value="no"]').tap();
  // F51 scheda 4, G1: con «No» i contatori spariscono, persone e bambini partono a zero.
  await expect(page.locator('.counters')).toBeHidden();
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  expect(payload.people).toBe(0);
  expect(payload.children).toBe(0);
});

test('INV-RSVP-002 · errore di rete, dati conservati e riprova', async ({ page }) => {
  let requests = 0;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/__rsvp', async route => {
    requests++;
    if (requests === 1) { await route.abort('failed'); return; }
    await gate;
    await route.fulfill({ json: { ok: true } });
  });
  await openRsvp(page);
  await fillValid(page);
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'error');
  await expect(page.locator('#name')).toHaveValue('Maria Rossi');
  await expect(page.locator('#rsvp-submit')).toHaveText('Riprovate l’invio');
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'retry');
  release();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  expect(requests).toBe(2);
});

test('INV-RSVP-002 · risposta HTTP non confermata resta errore', async ({ page }) => {
  await page.route('**/__rsvp', route => route.fulfill({ json: { ok: false } }));
  await openRsvp(page);
  await fillValid(page);
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'error');
  await expect(page.locator('#rsvp-submit')).toBeEnabled();
});

test('INV-RSVP-002 · timeout di rete recuperabile', async ({ page }) => {
  await page.clock.install();
  await page.route('**/__rsvp', () => {});
  await openRsvp(page);
  await fillValid(page);
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'submitting');
  await page.clock.runFor(15001);
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'error');
  await expect(page.locator('#rsvp-submit')).toBeEnabled();
});

test('INV-RSVP-003/004 · mock locale senza rete né credenziali', async ({ browser }) => {
  // La build di produzione senza variabili usa il mock locale.
  const context = await browser.newContext({ hasTouch: true });
  const page = await context.newPage();
  const requests = [];
  page.on('request', request => { if (request.method() === 'POST') requests.push(request.url()); });
  await page.goto(process.env.PW_PREVIEW_URL || 'http://127.0.0.1:4173');
  await expect(page.locator('#rsvp-mode')).toBeVisible();
  await fillValid(page);
  await page.locator('#rsvp-submit').click();
  await expect(page.locator('#rsvp-status')).toContainText('Nessuna risposta è stata inviata');
  expect(requests).toEqual([]);
  const source = await readFile('src/config.js', 'utf8');
  expect(source).toContain("import.meta.env.VITE_RSVP_ENDPOINT || 'mock:local'");
  expect(source).not.toMatch(/(?:api[_-]?key|secret|password|bearer)\s*[:=]/i);
  await context.close();
});

test('INV-CAL-001 · download ICS UTC e link Google Calendar coerente', async ({ page }) => {
  await open(page);
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#calendar-download').tap();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.ics$/);
  const content = await readFile(await download.path(), 'utf8');
  expect(content).toContain('DTSTART:20270522T090000Z\r\n');
  expect(content).toContain('DTEND:20270522T100000Z\r\n');
  expect(content).toContain('UID:20270522-arturo-kira@invito-ak');
  expect(content).toContain('DTSTAMP:');
  expect(content.replace(/\r\n /g, '')).toContain('Valleverde');
  expect(content).not.toMatch(/(?<!\r)\n/);
  for (const line of content.split('\r\n')) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  const url = new URL(await page.locator('#google-calendar').getAttribute('href'));
  expect(url.hostname).toBe('calendar.google.com');
  expect(url.searchParams.get('dates')).toBe('20270522T090000Z/20270522T100000Z');
  expect(url.searchParams.get('ctz')).toBe('Europe/Rome');
});

test('INV-OG-001 · metadati statici (vetrina: senza dominio né immagine di anteprima)', async ({ request }) => {
  const response = await request.get('/');
  const html = await response.text();
  for (const name of ['title', 'description']) expect(html).toMatch(new RegExp(`property="og:${name}" content="[^\"]+"`));
  expect(html).toContain('lang="it"');
  expect(html).toContain('name="viewport"');
});

test('INV-A11Y-001 · etichette, focus e target di tocco', async ({ page, browserName }) => {
  await open(page);
  const labels = await page.locator('input, textarea').evaluateAll(fields => fields.map(field => Boolean(field.labels?.length)));
  expect(labels.every(Boolean)).toBeTruthy();
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  const focus = await page.locator('.skip-link').evaluate(element => {
    const css = getComputedStyle(element);
    return { style: css.outlineStyle, width: parseFloat(css.outlineWidth) };
  });
  expect(focus.style).toBe('solid');
  expect(focus.width).toBeGreaterThanOrEqual(3);
  for (const target of await page.locator('.button, .text-link, .choice, input:not([type="radio"]), textarea').filter({ visible: true }).all()) {
    const box = await target.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
  }
});

test('INV-A11Y-001 · contenuto statico senza JavaScript', async ({ browser }, testInfo) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: testInfo.project.use.viewport });
  const page = await context.newPage();
  await page.goto(process.env.PW_DEV_URL || 'http://127.0.0.1:5173');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('#countdown-fallback')).toBeVisible();
  await expect(page.locator('#calendar-download')).toBeDisabled();
  await expect(page.locator('#rsvp-submit')).toBeDisabled();
  await expect(page.locator('.timeline')).toBeVisible();
  await context.close();
});

test('INV-A11Y-001 · nessuno scroll orizzontale e reduced-motion statico', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const dimensions = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: innerWidth }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await expect(page.locator('#nomi')).toBeVisible();
  await expect(page.locator('#rsvp-dialog')).toBeVisible();
});

test('INV-PERF-001 · budget del build iniziale', async () => {
  const assets = await readdir('dist/assets');
  const scripts = assets.filter(file => file.endsWith('.js') && !file.startsWith('variants-')); // il budget misura quello che carica un ospite col sito predefinito: il tester ?prova è un modulo a parte
  let bytes = 0;
  for (const file of scripts) bytes += (await stat(path.join('dist/assets', file))).size;
  expect(bytes).toBeLessThanOrEqual(150 * 1024);
  // Dalla fase 2 il hero ha immagini (sigillo, peonie): il loro peso totale resta nel budget.
  const html = await readFile('dist/index.html', 'utf8');
  const sources = [...new Set([...html.matchAll(/<img\b(?![^>]*\bloading="lazy")[^>]*\bsrc="([^"]+)"/g)].map(match => match[1]))]; // una stessa immagine si scarica una volta; le lazy della scena mappa sono sotto la piega
  expect(sources.length).toBeGreaterThan(0);
  let imageBytes = 0;
  for (const src of sources) imageBytes += (await stat(path.join('dist', src))).size;
  expect(imageBytes).toBeLessThanOrEqual(500 * 1024);
});

test('INV-A11Y-001 · decorazioni del hero non coprono nomi, data e testi', async ({ page }) => {
  await open(page);
  await page.evaluate(() => document.fonts.ready);
  const boxes = async selector => {
    const out = [];
    for (const el of await page.locator(selector).all()) {
      const b = await el.boundingBox();
      if (b && b.width > 0 && b.height > 0) out.push({ selector, ...b });
    }
    return out;
  };
  const decor = [...await boxes('.decor'), ...await boxes('.hero-seal'), ...await boxes('.hero-date')];
  const text = [
    ...await boxes('#nomi .first-name'), ...await boxes('#nomi small'), ...await boxes('#nomi .ampersand'),
    ...await boxes('.hero .eyebrow'), ...await boxes('.hero-message'), ...await boxes('.hero-event-date'),
  ];
  expect(decor.length, 'decorazioni presenti').toBeGreaterThan(0);
  expect(text.length, 'testi presenti').toBeGreaterThan(0);
  const overlaps = [];
  for (const d of decor) for (const t of text) {
    const x = Math.min(d.x + d.width, t.x + t.width) - Math.max(d.x, t.x);
    const y = Math.min(d.y + d.height, t.y + t.height) - Math.max(d.y, t.y);
    if (x > 1 && y > 1) overlaps.push(`${d.selector} copre ${t.selector}`);
  }
  expect(overlaps).toEqual([]);
});


test('INV-A11Y-001 · movimento dei fiori: parte quando visibili, spento con reduced-motion', async ({ page, browserName }, info) => {
  const reduced = info.project.name === 'reduced-motion';
  await open(page);
  const total = await page.evaluate(() => document.getAnimations().length);
  if (reduced) { expect(total).toBe(0); return; }
  const running = await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length);
  expect(running, 'budget: massimo 16 livelli animati insieme').toBeLessThanOrEqual(16);
  await expect.poll(() => page.evaluate(() => document.querySelectorAll('.hero-decor.is-visible').length)).toBeGreaterThan(0);
  const states = await page.evaluate(() => [...document.querySelectorAll('.decor img')].map(i => getComputedStyle(i).animationPlayState));
  expect(states).toContain('running');
});

test('INV-LOC-001 · due pulsanti a contorno per luogo (Google Maps e Apple Maps)', async ({ page }) => {
  await open(page);
  // F36: i pulsanti stanno nella finestra di ciascun luogo (scena S1b); il preferito del dispositivo è il primo e pieno, l'altro resta a contorno.
  const places = page.locator('.luogo-info .map-links');
  await expect(places).toHaveCount(2);
  for (const place of await places.all()) {
    const links = place.locator('a.button');
    await expect(links).toHaveCount(2);
    expect((await links.evaluateAll(items => items.map(item => new URL(item.href).hostname))).sort()).toEqual(['maps.apple.com', 'www.google.com']);
    for (const link of await links.all()) {
      const css = await link.evaluate(item => { const c = getComputedStyle(item); return { width: parseFloat(c.borderTopWidth), style: c.borderTopStyle, bg: c.backgroundColor, secondary: item.classList.contains('is-secondary') }; });
      expect(css.width).toBeLessThanOrEqual(1);
      expect(css.style).toBe('solid');
      if (css.secondary) expect(css.bg).toBe('rgba(0, 0, 0, 0)');
    }
  }
});

test('INV-DATE-001 · calendario di maggio 2027 con il 22 cerchiato e orario', async ({ page }, info) => {
  await open(page);
  // F15: «Alle ore 11:00», stessa forma in tutto il sito.
  await expect(page.locator('.date-section > p')).toHaveText(/alle ore 11:00/i);
  await expect(page.locator('.date-section h2 time')).toHaveAttribute('datetime', '2027-05-22');
  // F23: 31 giorni, il primo di sabato, il 15 (sabato) cerchiato; il cerchio e il cuore si disegnano entrando (statici con riduci-movimento)
  const days = await page.locator('.date-calendar td').evaluateAll(cells => cells.map(cell => cell.textContent.trim()));
  expect(days.filter(Boolean)).toEqual(Array.from({ length: 31 }, (_, i) => String(i + 1)));
  expect(days.indexOf('1') % 7).toBe(5);
  await expect(page.locator('.date-calendar .is-day')).toHaveText('22');
  expect(days.indexOf('22') % 7).toBe(5);
  await page.locator('.date-calendar').scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('.date-ring path').evaluate(path => +getComputedStyle(path).strokeDashoffset.replace('px', '')), { timeout: 4000 }).toBeLessThan(0.01);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('INV-PROG-001 · timeline con icone line-art a soli tratti e etichette delle tappe', async ({ page }) => {
  await open(page);
  const icons = page.locator('.timeline .timeline-icon');
  await expect(icons).toHaveCount(4);
  for (const icon of await icons.all()) {
    await expect(icon).toHaveAttribute('aria-hidden', 'true');
    await expect(icon).toHaveAttribute('fill', 'none');
    const shapes = await icon.locator('[data-draw]').count();
    expect(shapes).toBeGreaterThan(0);
    expect(await icon.locator('*').count()).toBe(shapes);
    expect(await icon.evaluate(node => getComputedStyle(node).stroke)).not.toBe('none');
  }
  // F15: tappe confermate da Federico (28/10); il luogo è indicato solo dove è già nel sito.
  await expect(page.locator('.timeline li > span')).toHaveText([/^La cerimonia/, /^Il ricevimento/, 'Il pranzo', 'Il taglio della torta']);
  await expect(page.locator('.timeline small')).toHaveText(['Chiesa di Santa Lucia al Colle', 'Villa Le Ginestre']);
});

test('INV-PROG-001 F07 · ogni tappa si disegna quando entra in vista, statica con riduci-movimento', async ({ page }, info) => {
  await open(page);
  const rows = page.locator('.timeline li');
  const icon = index => rows.nth(index).locator('.timeline-icon').evaluate(node => getComputedStyle(node).clipPath);
  if (info.project.name === 'reduced-motion') {
    for (let i = 0; i < 4; i += 1) expect(await icon(i)).toBe('none');
    await expect(rows.first().locator('time')).toHaveCSS('opacity', '1');
    return;
  }
  expect(await icon(3)).not.toBe('none');
  await expect(rows.nth(3).locator('time')).toHaveCSS('opacity', '0');
  await rows.nth(3).scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, innerHeight / 4));
  await expect(rows.nth(3)).toHaveClass(/is-drawn/);
  await expect(rows.nth(3).locator('time')).toHaveCSS('opacity', '1');
  await expect.poll(() => icon(3)).toMatch(/inset\(0(px)?\)|^none$/);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(rows.nth(3)).not.toHaveClass(/is-drawn/);
});

// F17 + F35: i campi del modulo (contatori tondi, cerchio con spunta) vivono nella finestra flottante; etichette in Raleway, controlli da 48 px, Invia dopo tutti i campi.
test('INV-RSVP-001 F51 · biglietto in pagina: sotto il titolo, con doppio filetto; etichette in Raleway, scelta sì/no, bersagli da almeno 44 px e Invia dopo tutti i campi', async ({ page }) => {
  await openRsvp(page);
  await expect(page.locator('#rsvp-title')).toHaveText('Ci sarete?');
  await expect(page.locator('.rsvp-short-intro')).toBeVisible();
  await expect(page.locator('#rsvp-dialog')).toHaveAccessibleName('Ci sarete?');
  // card: avorio pieno, bordo sottile, angoli arrotondati, ombra, nel flusso della pagina (non modale)
  const card = await page.locator('#rsvp-dialog').evaluate(node => { const c = getComputedStyle(node); const r = node.getBoundingClientRect(); const t = document.getElementById('rsvp-title').getBoundingClientRect(); return { border: c.borderTopWidth, radius: parseFloat(c.borderTopLeftRadius), outline: c.outlineStyle, bg: c.backgroundColor, position: c.position, below: r.top >= t.bottom, role: node.getAttribute('role'), modal: node.getAttribute('aria-modal'), pad: parseFloat(c.paddingLeft) }; });
  // F51 scheda 4, scelta 2 (biglietto di risposta): filetto sottile (--hairline), non più il bordo da 1 px.
  expect(card).toMatchObject({ position: 'relative', below: true, role: 'group', modal: null });
  expect(parseFloat(card.border)).toBeGreaterThan(0);
  expect(parseFloat(card.border)).toBeLessThanOrEqual(1);
  // angoli del biglietto dal token (--rsvp-ticket-radius), non più i 20 px della card F35
  const ticketRadius = await page.evaluate(() => { const probe = document.createElement('div'); probe.style.borderRadius = 'var(--rsvp-ticket-radius)'; document.body.append(probe); const r = parseFloat(getComputedStyle(probe).borderTopLeftRadius); probe.remove(); return r; });
  expect(ticketRadius).toBeGreaterThan(0);
  expect(card.radius).toBe(ticketRadius);
  const ticketPad = await page.evaluate(() => { const probe = document.createElement('div'); probe.style.paddingLeft = 'var(--rsvp-ticket-pad-inline)'; document.body.append(probe); const r = parseFloat(getComputedStyle(probe).paddingLeft); probe.remove(); return r; });
  expect(card.pad).toBeGreaterThanOrEqual(ticketPad);
  expect(card.outline).toBe('solid'); // doppio filetto al posto dell'ombra
  await expect(page.locator('#rsvp-scrim')).toBeHidden();
  const label = await page.locator('label[for="name"]').evaluate(node => { const c = getComputedStyle(node); return { transform: c.textTransform, family: c.fontFamily, size: parseFloat(c.fontSize) }; });
  expect(label.transform).toBe('none');
  expect(label.family).toContain('Raleway');
  // biglietto (scheda 4): etichette di servizio a --rsvp-ticket-service-size (13 px)
  expect(label.size).toBeGreaterThanOrEqual(13);
  expect(label.size).toBeLessThanOrEqual(16);
  expect((await page.locator('#name').boundingBox()).height).toBeGreaterThanOrEqual(44);
  // la scadenza compare una sola volta nella finestra e una sola volta nel blocco in pagina
  expect(await page.locator('.rsvp-short').evaluate(node => node.textContent.match(/15 marzo 2027/g).length)).toBe(1);
  await expect(page.locator('.choice')).toHaveCount(2);
  for (const box of await page.locator('.choice').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect()))) expect(box.height).toBeGreaterThanOrEqual(44);
  const yes = page.locator('[name="attendance"][value="yes"]');
  // biglietto: la scelta si segna con la spunta piena e il contorno, non più col fondo colorato
  const mark = node => { const c = getComputedStyle(node), m = getComputedStyle(node, '::before'); return `${c.outlineStyle}|${m.backgroundColor}`; };
  const idle = await page.locator('.choice span').first().evaluate(mark);
  await yes.tap();
  expect(await page.locator('.choice span').first().evaluate(mark)).not.toBe(idle);
  for (const box of await page.locator('#rsvp-form .step').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect()))) { expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44); }
  await expect(page.getByRole('button', { name: 'Una persona in meno' })).toBeDisabled();
  await page.getByRole('button', { name: 'Una persona in più' }).tap();
  await expect(page.locator('#people')).toHaveValue('2');
  await page.getByRole('button', { name: 'Un bambino in più' }).tap();
  await page.getByRole('button', { name: 'Un bambino in più' }).tap();
  await expect(page.locator('#children')).toHaveValue('2');
  await expect(page.getByRole('button', { name: 'Un bambino in più' })).toBeDisabled();
  await page.locator('#rsvp-extras-toggle').click();
  await expect(page.locator('#notes')).toBeVisible();
  const submit = await page.locator('#rsvp-submit').evaluate(node => {
    const c = getComputedStyle(node), r = node.getBoundingClientRect();
    const fields = [...document.querySelectorAll('#rsvp-form input:not([name="website"]), #rsvp-form textarea, #rsvp-extras-toggle')];
    return { transform: c.textTransform, height: r.height,
      afterFields: fields.every(field => Boolean(field.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)),
      belowFields: fields.every(field => field.getBoundingClientRect().bottom <= r.top) };
  });
  expect(submit).toMatchObject({ transform: 'uppercase', afterFields: true, belowFields: true });
  expect(submit.height).toBeGreaterThanOrEqual(44);
  await page.locator('#notes').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#rsvp-submit')).toBeFocused();
});

test('INV-RSVP-003 · chiusura a busta dopo l’invio riuscito; con riduci-movimento subito ferma', async ({ page }, info) => {
  await page.route('**/__rsvp', route => route.fulfill({ json: { ok: true } }));
  await openRsvp(page);
  await fillValid(page);
  await expect(page.locator('.rsvp-envelope')).toHaveCSS('opacity', '0');
  await page.locator('#rsvp-submit').tap();
  await expect(page.locator('#rsvp-form')).toHaveAttribute('data-state', 'success');
  await expect(page.locator('.rsvp-envelope')).toHaveAttribute('aria-hidden', 'true');
  // i livelli della busta si scaricano solo vicino al modulo: dopo l'invio devono essere tutti caricati, non rotti
  await expect.poll(() => page.locator('.rsvp-envelope img').evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
  await expect(page.locator('.env-thanks')).toHaveCSS('opacity', '1', { timeout: 6000 });
  await expect(page.locator('.env-seal')).toHaveCSS('opacity', '1');
  await expect(page.locator('.env-closed')).toHaveCSS('opacity', '1');
  if (info.project.name === 'reduced-motion') expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('INV-CAL-001 · chiusura: due pulsanti a contorno, firma e nota album', async ({ page }) => {
  await open(page);
  await expect(page.locator('.calendar-links .button')).toHaveCount(2);
  await expect(page.locator('#google-calendar')).toContainText('Google Calendar');
  await expect(page.locator('footer .signature')).toContainText('Vi aspettiamo');
  await expect(page.locator('footer .signature-names')).toHaveText('Arturo e Kira');
  // F15: le note di lavoro del footer (album, indirizzo del sito) non sono per gli ospiti.
  await expect(page.locator('footer .open-note')).toHaveCount(0);
});

// Versione approvata del 01/12 (07dbfc0): il rametto d'angolo sull'RSVP è tolto col biglietto compatto. Se un fiore d'angolo torna, resta decorativo e non copre testi o campi.
test('INV-A11Y-001 · fiori d’angolo: nessuno dopo la versione approvata, e se tornano restano decorativi senza coprire testi o campi', async ({ page }) => {
  await open(page);
  await page.evaluate(() => document.fonts.ready);
  const flowers = page.locator('.corner-flower');
  await expect(flowers).toHaveCount(0);
  for (const flower of await flowers.all()) {
    await expect(flower).toHaveAttribute('alt', '');
    await expect(flower).toHaveAttribute('aria-hidden', 'true');
  }
  const overlaps = await page.evaluate(() => {
    const hits = [];
    const rects = element => element.getBoundingClientRect();
    for (const flower of document.querySelectorAll('.corner-flower')) {
      const f = rects(flower);
      for (const target of flower.parentElement.querySelectorAll('h2, p, label, legend, input, textarea, button, a, .choice, address, .botanical-divider')) {
        const t = rects(target);
        if (t.width && t.height && Math.min(f.right, t.right) - Math.max(f.left, t.left) > 1 && Math.min(f.bottom, t.bottom) - Math.max(f.top, t.top) > 1) hits.push(`${flower.className} copre ${target.tagName}.${target.className || target.id}`);
      }
    }
    return hits;
  });
  expect(overlaps).toEqual([]);
});

test('INV-LIB-001 · viaggio dei fiori: capitoli decorati, niente tralci laterali (F40), nessuno scroll orizzontale', async ({ page }, info) => {
  await open(page);
  await expect.poll(() => page.evaluate(() => document.querySelectorAll('.journey-decor').length), { timeout: 6000 }).toBeGreaterThanOrEqual(5);
  await expect(page.locator('.journey-vine, .vine-sprout')).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  if (info.project.name === 'reduced-motion') {
    const hidden = await page.evaluate(() => [...document.querySelectorAll('.journey-decor .decor img')].filter(i => getComputedStyle(i).opacity === '0' && !i.classList.contains('m-fall')).length);
    expect(hidden, 'con riduci-movimento i decori sono già al loro posto').toBe(0);
  }
});

test('INV-LIB-001 · viaggio dei fiori: i decori non coprono titoli, orari, pulsanti e campi', async ({ page }, info) => {
  test.skip(info.project.name === 'desktop-chromium', 'layout pensato per telefono');
  await open(page);
  await expect.poll(() => page.evaluate(() => document.querySelectorAll('.journey-decor').length), { timeout: 6000 }).toBeGreaterThanOrEqual(5);
  const hosts = await page.locator('.journey-host:not(main)').all();
  const overlaps = [];
  for (const host of hosts) {
    await host.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(900);
    const found = await host.evaluate(el => {
      const rect = n => { const b = n.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
      const texts = [...el.querySelectorAll('h2, time, a.button, button, label, input, textarea, address, .eyebrow, dt, dd, .timeline span')]
        .filter(n => !n.closest('.open-note') && getComputedStyle(n).visibility !== 'hidden' && n.getBoundingClientRect().width > 0).map(n => ({ n, ...rect(n) }));
      const out = [];
      for (const d of el.querySelectorAll('.journey-decor .decor')) {
        if (d.querySelector('.m-fall')) continue;
        const db = rect(d);
        for (const t of texts) {
          const x = Math.min(db.r, t.r) - Math.max(db.l, t.l), y = Math.min(db.b, t.b) - Math.max(db.t, t.t);
          if (x > 6 && y > 6) out.push(`${(d.querySelector('img')?.src || '').split('/').pop()} copre <${t.n.tagName.toLowerCase()}> "${(t.n.textContent || '').trim().slice(0, 24)}"`);
        }
      }
      return out;
    });
    overlaps.push(...found);
  }
  expect(overlaps).toEqual([]);
});

test('INV-A11Y-001 F13 · varianti della data in alto: una sola visibile, mai sopra nomi, messaggio e data', async ({ page }) => {
  for (const variant of ['verticale', 'costola', 'riga', 'nessuna']) {
    await page.goto(`/?prova&datahero=${variant}`);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('html')).toHaveAttribute('data-datahero', variant);
    const visible = await page.locator('.hero-date, .hero-date-alt').filter({ visible: true }).count();
    expect(visible, variant).toBe(variant === 'nessuna' ? 0 : 1);
    const hits = await page.evaluate(() => {
      const dates = [...document.querySelectorAll('.hero-date, .hero-date-alt')].map(e => e.getBoundingClientRect()).filter(r => r.width);
      const texts = ['#nomi', '.hero .eyebrow', '.hero-message', '.hero-event-date', '.hero-seal'].map(s => document.querySelector(s).getBoundingClientRect());
      return dates.flatMap(d => texts.filter(t => Math.min(d.right, t.right) - Math.max(d.left, t.left) > 1 && Math.min(d.bottom, t.bottom) - Math.max(d.top, t.top) > 1)).length;
    });
    expect(hits, variant).toBe(0);
  }
});

// F24 · tre difetti visti sul sito online a 390×844 e 320×640 (menu sopra il modulo, pulsante sopra il countdown, data poco leggibile).
const F24_VIEWPORTS = [{ width: 390, height: 844 }, { width: 320, height: 640 }];

test('INV-NAV-002 F24/F35 · (finestra flottante) con la finestra del modulo aperta menu e pulsante stanno sotto e inerti; chiusa, tornano', async ({ page }) => {
  for (const viewport of F24_VIEWPORTS) {
    await page.setViewportSize(viewport);
    await openFloatRsvp(page);
    // Il modulo non esiste più in pagina: il menu non può coprire campi. Aperta la finestra, il menu sta sotto (z-index) e inerte.
    const state = await page.evaluate(() => {
      const menu = document.getElementById('menu-toggle');
      const box = menu.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return { inert: Boolean(menu.closest('[inert]')), hitInStage: Boolean(hit?.closest('#rsvp-stage')) };
    });
    expect(state, `${viewport.width}×${viewport.height}`).toEqual({ inert: true, hitInStage: true });
    await page.keyboard.press('Escape');
    await expect(page.locator('#rsvp-stage')).toBeHidden();
    expect(await page.evaluate(() => Boolean(document.getElementById('menu-toggle').closest('[inert]')))).toBe(false);
    await expect(page.locator('#rsvp-open')).toBeFocused();
  }
});

test('INV-NAV-001 F24 · pulsante flottante e titolo del countdown non si toccano nella prima schermata', async ({ page }) => {
  for (const viewport of F24_VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.locator('#float-cta')).toBeVisible();
    await page.waitForTimeout(400);
    const { cta, title, inner } = await page.evaluate(() => ({
      cta: document.getElementById('float-cta').getBoundingClientRect().toJSON(),
      title: document.getElementById('countdown-title').getBoundingClientRect().toJSON(),
      inner: innerHeight,
    }));
    const overlap = !(cta.right <= title.left || cta.left >= title.right || cta.bottom <= title.top || cta.top >= title.bottom);
    expect(overlap, `CTA ${JSON.stringify(cta)} sopra il titolo ${JSON.stringify(title)} a ${viewport.width}×${viewport.height}`).toBe(false);
    // Il titolo non resta nemmeno tagliato dal bordo dello schermo: o è tutto dentro, o comincia sotto il fold.
    expect(title.top >= inner || title.bottom <= inner, 'titolo del countdown tagliato dal fold').toBe(true);
    // Il pulsante ha sotto di sé il hero, non l'inizio della sezione successiva.
    expect(await page.locator('.hero').evaluate(el => el.getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(cta.bottom);
  }
});

test('INV-DATE-001 F24 · la data ha contrasto di testo e nessun numerale pesca', async ({ page }) => {
  await open(page);
  const rows = await page.evaluate(() => {
    const channel = value => { const c = value / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const luminance = css => { const [r, g, b] = css.match(/[\d.]+/g).map(Number); return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b); };
    const token = name => { const probe = document.createElement('i'); probe.style.color = `var(${name})`; document.body.append(probe); const rgb = getComputedStyle(probe).color; probe.remove(); return rgb; };
    const paper = token('--color-paper');
    const peachRgb = token('--color-peach');
    return [...document.querySelectorAll('.date-section :is(caption, th, td, h2, p)')].filter(el => el.textContent.trim()).map(el => {
      const color = getComputedStyle(el).color;
      const [hi, lo] = [luminance(color), luminance(paper)].sort((a, b) => b - a);
      return { text: el.textContent.trim().slice(0, 24), ratio: (hi + 0.05) / (lo + 0.05), peach: color === peachRgb };
    });
  });
  expect(rows.length).toBeGreaterThan(5);
  for (const row of rows) {
    expect(row.peach, `«${row.text}» è color pesca`).toBe(false);
    expect(row.ratio, `contrasto di «${row.text}»`).toBeGreaterThanOrEqual(4.5);
  }
});

// E02: la nota di lavoro non è contenuto per gli ospiti; gli orari ICS restano verificati da INV-CAL-001.
test('INV-CAL-002 · nessuna nota provvisoria sulla durata della cerimonia', async ({ page }) => {
  await open(page);
  await expect(page.getByText('La durata della cerimonia è da confermare.', { exact: false })).toHaveCount(0);
  await expect(page.getByText('Il calendario riserva un’ora dalle 11:00.', { exact: false })).toHaveCount(0);
});
