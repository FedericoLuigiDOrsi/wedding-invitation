// F22: editor di posizionamento dell'invito. Si apre con `Editor invito.command` (o `npm run dev` e /?edit&intro=0), solo in sviluppo.
// Ogni fiore, ramo e foglia del hero e dei capitoli si trascina, si ridimensiona (angoli), si ruota (maniglia in alto), si capovolge,
// si duplica, si elimina; dalla libreria se ne aggiungono di nuovi. Testi e pulsanti si spostano e si ingrandiscono (translate/scale) e il testo si
// riscrive con un doppio clic. «Salva» scrive src/layout.json, che il sito legge al posto delle posizioni scritte a mano.
import flora from '/src/flora.json';
import layoutFile from '/src/layout.json';
import { HERO_SCENE } from '/src/hero-scene.js';
import { JOURNEY } from '/src/journey-scene.js';
import { mountScene } from '/src/scene.js';

// cosa si può prendere come testo o pulsante (il più vicino al punto toccato)
const UI = 'a.button, button.button, .float-cta, h1, h2, h3, p, address, time, li, dd, dt, label, small, .ampersand, .first-name, .eyebrow, .map-where, .hero-message, .title-script, .signature-names, .link-detail, .map-open';
const STYLE = `
html.ed :is(${UI}):not(.ed-panel *):hover { outline: 1px dashed rgba(200, 100, 26, .6); outline-offset: 2px; cursor: move; }
html.ed .map-label, html.ed .reveal, html.ed [data-reveal] { opacity: 1 !important; }
html.ed [contenteditable] { outline: 2px solid #c8641a !important; cursor: text; user-select: text; background: rgba(255, 255, 255, .7); }
.ed-box { position: fixed; z-index: 1999; pointer-events: none; border: 2px solid #c8641a; border-radius: 4px; }
.ed-box .ed-h { pointer-events: auto; }
.ed-panel .ed-only-decor, .ed-panel .ed-only-ui { display: none !important; } .ed-panel.is-decor .ed-only-decor, .ed-panel.is-ui .ed-only-ui { display: flex !important; }
.ed-panel.is-decor .ed-grid.ed-only-decor, .ed-panel.is-ui .ed-grid.ed-only-ui { display: grid !important; }
.ed-panel .ed-text[hidden] { display: none !important; }
.ed-panel textarea { width: 100%; box-sizing: border-box; min-height: 48px; font: inherit; text-transform: none; letter-spacing: normal; }
.ed-panel, .ed-panel * { text-transform: none !important; letter-spacing: normal !important; font-family: system-ui, sans-serif !important; }
.ed-panel input { min-height: 0 !important; height: 26px; border-radius: 4px !important; border: 1px solid #ccb !important; }
html.ed #float-cta, html.ed .menu-toggle, html.ed .scrim { display: none !important; }
html.ed .hero-decor, html.ed .journey-decor { z-index: 60 !important; }
html.ed.ed-under .hero-decor, html.ed.ed-under .journey-decor { z-index: 0 !important; pointer-events: none; }
html.ed .decor, html.ed .decor * { animation: none !important; transition: none !important; }
html.ed .journey-decor .decor img, html.ed .m-fall { opacity: 1 !important; translate: none !important; rotate: none !important; scale: none !important; }
html.ed .decor { pointer-events: auto; cursor: grab; touch-action: none; outline: 1px dashed rgba(124, 92, 76, .35); outline-offset: 2px; user-select: none; }
html.ed .decor img { pointer-events: none; -webkit-user-drag: none; }
html.ed .decor.ed-gone { display: none; }
html.ed .decor.ed-sel { outline: 2px solid #c8641a; cursor: grabbing; }
.ed-h { position: absolute; width: 18px; height: 18px; background: #fff; border: 2px solid #c8641a; border-radius: 50%; z-index: 5; touch-action: none; }
.ed-h[data-h='nw'] { left: -10px; top: -10px; cursor: nwse-resize; } .ed-h[data-h='ne'] { right: -10px; top: -10px; cursor: nesw-resize; }
.ed-h[data-h='sw'] { left: -10px; bottom: -10px; cursor: nesw-resize; } .ed-h[data-h='se'] { right: -10px; bottom: -10px; cursor: nwse-resize; }
.ed-h[data-h='rot'] { left: calc(50% - 9px); top: -34px; background: #c8641a; cursor: crosshair; }
.ed-panel { position: fixed; z-index: 2000; top: 8px; left: 8px; width: 232px; max-height: calc(100vh - 16px); overflow: auto; padding: 10px; background: rgba(255, 255, 255, .96); color: #3a2a22; border: 1px solid #c8641a; border-radius: 10px; font: 12px/1.35 system-ui, sans-serif; box-shadow: 0 6px 24px rgba(0, 0, 0, .18); }
.ed-panel h2 { margin: 0 0 6px; font-size: 13px; } .ed-panel p { margin: 4px 0; color: #7c5c4c; }
.ed-panel button { padding: 5px 8px; border: 1px solid #c8641a; border-radius: 6px; background: #fff; color: #c8641a; font: inherit; cursor: pointer; }
.ed-panel button.on, .ed-panel button.main { background: #c8641a; color: #fff; }
.ed-panel button:disabled { opacity: .4; cursor: default; }
.ed-row { display: flex; flex-wrap: wrap; gap: 4px; margin: 6px 0; }
.ed-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px; margin: 6px 0; } .ed-grid label { display: grid; gap: 2px; }
.ed-grid input { width: 100%; box-sizing: border-box; padding: 3px 4px; font: inherit; }
.ed-pick { display: none; grid-template-columns: repeat(4, 1fr); gap: 4px; max-height: 190px; overflow: auto; margin: 6px 0; padding: 4px; border: 1px solid #eadcc9; border-radius: 6px; }
.ed-pick.open { display: grid; } .ed-pick button { padding: 2px; height: 44px; } .ed-pick img { width: 100%; height: 100%; object-fit: contain; display: block; }
`;
const FIELDS = ['x', 'y', 'w', 'rot', 'flip', 'z', 'deleted', 'dx', 'dy', 's', 't'];
// percorso CSS stabile: dall'antenato con id (o da body) con :nth-child, così lo stesso elemento si ritrova al prossimo caricamento
const pathOf = el => {
  const parts = [];
  for (let node = el; node && node !== document.body; node = node.parentElement) {
    if (node.id) { parts.unshift('#' + CSS.escape(node.id)); return parts.join(' > '); }
    parts.unshift(`${node.tagName.toLowerCase()}:nth-child(${[...node.parentElement.children].indexOf(node) + 1})`);
  }
  return 'body > ' + parts.join(' > ');
};
const leaf = node => node && !node.children.length && node.textContent.trim() ? node : null;
const round = (value, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;
const name = src => src.split('/').pop().replace('.webp', '');

export async function mountEditor() {
  document.documentElement.classList.add('ed');
  document.querySelector('.hero')?.classList.remove('is-intro');
  const style = document.createElement('style'); style.textContent = STYLE; document.head.append(style);

  const scenes = [{ id: 'hero', find: () => document.querySelector('.hero-decor'), items: HERO_SCENE }, ...JOURNEY.map(c => ({ id: c.id, find: () => document.querySelector(c.selector + ' > .journey-decor'), items: c.items }))];
  for (let tries = 0; tries < 60 && !scenes.every(s => s.find()); tries++) await new Promise(r => setTimeout(r, 250));
  const models = [];
  for (const scene of scenes) {
    scene.container = scene.find(); if (!scene.container) continue;
    const nodes = [...scene.container.querySelectorAll(':scope > .decor')];
    scene.items.forEach((item, index) => {
      if (!nodes[index]) return;
      models.push({ scene, node: nodes[index], item: { ...item, i: layoutFile[scene.id] ? item.i : index }, x: item.x, y: item.y, w: item.w, rot: item.rot ?? 0, flip: !!item.flip, z: item.z ?? 1, deleted: false });
    });
  }

  const uiModels = new Map();
  const uiModel = node => {
    const path = pathOf(node);
    if (uiModels.has(path)) return uiModels.get(path);
    const stored = layoutFile.ui?.[path] ?? {};
    const m = { kind: 'ui', node, path, label: node.tagName.toLowerCase() + (node.className && typeof node.className === 'string' ? '.' + node.className.split(' ')[0] : ''),
      dx: stored.dx ?? 0, dy: stored.dy ?? 0, s: stored.s ?? 1, t: stored.t, orig: stored.t === undefined ? node.textContent : undefined };
    uiModels.set(path, m); models.push(m); return m;
  };
  for (const path of Object.keys(layoutFile.ui ?? {})) { const node = document.querySelector(path); if (node) uiModel(node); }

  let selected = null, history = [], cursor = -1, saved = true;
  const snapshot = () => models.map(m => [m, Object.fromEntries(FIELDS.map(f => [f, m[f]]))]);
  const paint = m => {
    const { node } = m;
    if (m.kind === 'ui') {
      node.style.translate = m.dx || m.dy ? `${m.dx}rem ${m.dy}rem` : '';
      node.style.scale = m.s !== 1 ? String(m.s) : '';
      if (leaf(node) || m.t !== undefined) { if (m.orig === undefined) m.orig = node.textContent; node.textContent = m.t ?? m.orig; }
      return;
    }
    node.style.left = m.x + '%'; node.style.top = m.y + '%'; node.style.width = m.w + '%'; node.style.zIndex = String(m.z);
    node.style.setProperty('--rot', String(m.rot)); node.style.setProperty('--flip', m.flip ? '-1' : '1');
    node.classList.toggle('ed-gone', m.deleted);
  };
  const commit = () => { history = history.slice(0, cursor + 1); history.push(snapshot()); cursor = history.length - 1; saved = false; sync(); };
  const restore = index => {
    const state = history[index]; if (!state) return; cursor = index;
    for (const m of models) {
      const found = state.find(([model]) => model === m);
      if (found) Object.assign(m, found[1]); else if (m.kind === 'ui') Object.assign(m, { dx: 0, dy: 0, s: 1, t: undefined }); else m.deleted = true;
      paint(m);
    }
    if (selected?.deleted) select(null); saved = false; sync();
  };

  // maniglie
  const handles = [];
  const box = document.createElement('div'); box.className = 'ed-box'; box.hidden = true;
  for (const h of ['nw', 'ne', 'sw', 'se']) { const el = document.createElement('div'); el.className = 'ed-h'; el.dataset.h = h; box.append(el); }
  document.body.append(box);
  const placeBox = () => {
    if (selected?.kind === 'ui') { const r = selected.node.getBoundingClientRect(); Object.assign(box.style, { left: r.left - 4 + 'px', top: r.top - 4 + 'px', width: r.width + 8 + 'px', height: r.height + 8 + 'px' }); box.hidden = false; }
    else box.hidden = true;
  };
  addEventListener('scroll', placeBox, { passive: true }); addEventListener('resize', placeBox);
  const select = m => {
    handles.splice(0).forEach(h => h.remove());
    models.forEach(x => x.node.classList.remove('ed-sel'));
    selected = m;
    placeBox();
    if (m && m.kind !== 'ui' && !m.deleted) {
      m.node.classList.add('ed-sel');
      for (const h of ['nw', 'ne', 'sw', 'se', 'rot']) { const el = document.createElement('div'); el.className = 'ed-h'; el.dataset.h = h; m.node.append(el); handles.push(el); }
    }
    sync();
  };

  // trascinamento
  let drag = null;
  document.addEventListener('pointerdown', event => {
    if (event.target.closest('.ed-panel')) return;
    if (event.target.closest('[contenteditable]')) return;
    const handle = event.target.closest('.ed-h');
    const wrap = event.target.closest('.decor');
    const target = !handle && !wrap ? event.target.closest(UI) : null;
    const m = handle ? selected : wrap ? models.find(x => x.node === wrap && !x.deleted) : target ? uiModel(target) : null;
    if (!m) { select(null); return; }
    event.preventDefault();
    if (selected !== m) select(m);
    const rect = m.scene ? m.scene.container.getBoundingClientRect() : null, nodeBox = m.node.getBoundingClientRect();
    const center = { x: nodeBox.left + nodeBox.width / 2, y: nodeBox.top + nodeBox.height / 2 };
    drag = { m, mode: handle ? handle.dataset.h : 'move', start: { x: event.clientX, y: event.clientY }, from: { x: m.x, y: m.y, w: m.w, rot: m.rot, dx: m.dx, dy: m.dy, s: m.s }, rect, center,
      dist: Math.hypot(event.clientX - center.x, event.clientY - center.y) || 1, angle: Math.atan2(event.clientY - center.y, event.clientX - center.x) };
  }, true);
  addEventListener('pointermove', event => {
    if (!drag) return;
    const { m, mode, start, from, rect, center } = drag;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    if (m.kind === 'ui') {
      if (mode === 'move') { m.dx = round(from.dx + (event.clientX - start.x) / rem, 3); m.dy = round(from.dy + (event.clientY - start.y) / rem, 3); }
      else { let s = from.s * Math.hypot(event.clientX - center.x, event.clientY - center.y) / drag.dist; m.s = round(Math.min(3, Math.max(0.3, s)), 3); }
      paint(m); placeBox(); sync(); return;
    }
    if (mode === 'move') { m.x = round(from.x + (event.clientX - start.x) / rect.width * 100); m.y = round(from.y + (event.clientY - start.y) / rect.height * 100); }
    else if (mode === 'rot') { let rot = from.rot + (Math.atan2(event.clientY - center.y, event.clientX - center.x) - drag.angle) * 180 / Math.PI; if (event.shiftKey) rot = Math.round(rot / 15) * 15; m.rot = round(rot, 1); }
    else m.w = round(Math.max(1, from.w * Math.hypot(event.clientX - center.x, event.clientY - center.y) / drag.dist));
    paint(m); sync();
  });
  addEventListener('pointerup', () => { if (drag) { const moved = ['x', 'y', 'w', 'rot', 'dx', 'dy', 's'].some(f => drag.from[f] !== undefined && drag.m[f] !== drag.from[f]); drag = null; if (moved) commit(); } });
  // in modifica i link e i pulsanti del sito non partono
  document.addEventListener('click', event => { if (!event.target.closest('.ed-panel') && !event.target.closest('[contenteditable]')) { event.preventDefault(); event.stopPropagation(); } }, true);
  // doppio clic su un testo: si riscrive sul posto (Invio conferma, Esc annulla)
  document.addEventListener('dblclick', event => {
    const node = leaf(event.target); if (!node || event.target.closest('.ed-panel, .decor')) return;
    const m = uiModel(node); if (m.orig === undefined) m.orig = node.textContent;
    const before = node.textContent;
    node.contentEditable = 'plaintext-only'; node.focus(); getSelection().selectAllChildren(node);
    const done = keep => { node.removeAttribute('contenteditable'); const text = node.textContent; if (keep && text !== before) { m.t = text === m.orig ? undefined : text; commit(); } else node.textContent = before; select(m); };
    node.addEventListener('blur', () => done(true), { once: true });
    node.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); node.blur(); } if (e.key === 'Escape') { node.removeEventListener('blur', () => {}); node.textContent = before; node.blur(); } });
  }, true);

  // azioni
  const act = fn => { if (!selected || selected.kind === 'ui') return; fn(selected); paint(selected); commit(); };
  const nudge = (dx, dy, big) => {
    if (selected?.kind === 'ui') { const step = big ? 0.5 : 0.0625; selected.dx = round(selected.dx + Math.sign(dx) * step, 4); selected.dy = round(selected.dy + Math.sign(dy) * step, 4); paint(selected); placeBox(); commit(); return; }
    act(m => { m.x = round(m.x + dx); m.y = round(m.y + dy); });
  };
  const duplicate = () => {
    if (!selected || selected.kind === 'ui') return; const m = selected, item = { ...m.item, i: undefined, src: m.item.src, n: (m.item.n ?? 0) + 7 };
    const before = m.scene.container.children.length; mountScene(m.scene.container, [{ ...item, x: m.x + 4, y: m.y + 4, w: m.w, rot: m.rot, flip: m.flip, z: m.z }]);
    const node = m.scene.container.children[before]; if (!node) return;
    const copy = { scene: m.scene, node, item, x: round(m.x + 4), y: round(m.y + 4), w: m.w, rot: m.rot, flip: m.flip, z: m.z, deleted: false };
    models.push(copy); paint(copy); select(copy); commit();
  };
  const add = src => {
    const scene = scenes.find(s => s.container && s.container.getBoundingClientRect().top < innerHeight / 2 && s.container.getBoundingClientRect().bottom > innerHeight / 2) ?? scenes[0];
    const rect = scene.container.getBoundingClientRect();
    const item = { src, x: 50, y: round((innerHeight / 2 - rect.top) / rect.height * 100), w: 20, rot: 0, z: 2 };
    const before = scene.container.children.length; mountScene(scene.container, [item]);
    const node = scene.container.children[before];
    const m = { scene, node, item, x: item.x, y: item.y, w: item.w, rot: 0, flip: false, z: 2, deleted: false };
    models.push(m); paint(m); select(m); commit();
  };
  const save = async (payload) => {
    const ui = Object.fromEntries([...uiModels.values()].filter(m => m.dx || m.dy || m.s !== 1 || m.t !== undefined).map(m => [m.path, Object.fromEntries(Object.entries({ dx: m.dx || undefined, dy: m.dy || undefined, s: m.s !== 1 ? m.s : undefined, t: m.t }).filter(([, v]) => v !== undefined))]));
    const body = payload ?? Object.fromEntries([['ui', ui], ...scenes.filter(s => s.container).map(s => [s.id, models.filter(m => m.scene === s && !m.deleted).map(m => {
      const out = { x: m.x, y: m.y, w: m.w, rot: m.rot, flip: m.flip, z: m.z };
      if (m.item.i !== undefined) out.i = m.item.i; else { out.src = m.item.src; if (m.item.motion) out.motion = m.item.motion; if (m.item.n !== undefined) out.n = m.item.n; if (m.item.drift) out.drift = m.item.drift; }
      return out;
    })])]);
    try {
      const response = await fetch('/__layout', { method: 'POST', body: JSON.stringify(body) });
      const result = await response.json(); if (!result.ok) throw new Error(result.error);
      saved = true; status.textContent = 'Salvato in src/layout.json'; sync();
    } catch (error) { status.textContent = 'Non salvato: ' + error.message; }
  };

  // pannello
  const panel = document.createElement('div'); panel.className = 'ed-panel';
  panel.innerHTML = `<h2>Editor invito</h2><p class="ed-sel-name"></p>
    <div class="ed-grid ed-only-ui">${[['dx', 'sposta → (rem)', 0.0625], ['dy', 'sposta ↓ (rem)', 0.0625], ['s', 'scala', 0.01]].map(([f, l, st]) => `<label>${l}<input data-u="${f}" type="number" step="${st}"></label>`).join('')}</div>
    <label class="ed-only-ui ed-text" style="flex-direction:column">testo (o doppio clic sulla pagina)<textarea data-u="t"></textarea></label>
    <div class="ed-row ed-only-ui"><button data-a="parent">Seleziona contenitore</button><button data-a="clear">Ripristina elemento</button></div>
    <div class="ed-grid ed-only-decor">${['x', 'y', 'w', 'rot', 'z'].map(f => `<label>${f === 'w' ? 'larghezza %' : f === 'rot' ? 'rotazione °' : f === 'z' ? 'livello' : f + ' %'}<input data-f="${f}" type="number" step="${f === 'z' ? 1 : 0.1}"></label>`).join('')}</div>
    <div class="ed-row ed-only-decor"><button data-a="flip">Capovolgi</button><button data-a="dup">Duplica</button><button data-a="del">Elimina</button></div>
    <div class="ed-row"><button data-a="undo">Annulla</button><button data-a="redo">Ripeti</button><button data-a="add">Aggiungi…</button></div>
    <div class="ed-pick">${Object.entries(flora).map(([src, a]) => `<button data-src="${src}" title="${name(src)}"><img src="${a.src}" alt="${name(src)}" loading="lazy"></button>`).join('')}</div>
    <div class="ed-row"><button data-a="under">Anteprima: testi sopra</button></div>
    <div class="ed-row"><button class="main" data-a="save">Salva</button><button data-a="reset">Azzera layout</button></div>
    <p class="ed-status"></p><p>Fiori: trascina · angoli = misura · punto in alto = ruota (Maiusc 15°) · frecce 0,1 % · Canc · ⌘D. Testi e pulsanti: trascina · angoli = scala · doppio clic = riscrivi · frecce 1 px (Maiusc 8 px). ⌘Z annulla.</p>`;
  document.body.append(panel);
  const status = panel.querySelector('.ed-status'), label = panel.querySelector('.ed-sel-name');
  function sync() {
    label.textContent = !selected ? 'Nessun elemento: tocca un fiore, un testo o un pulsante' : selected.kind === 'ui' ? `testo/pulsante · ${selected.label}` : `${selected.scene.id} · ${name(selected.item.src)}`;
    panel.classList.toggle('is-ui', selected?.kind === 'ui'); panel.classList.toggle('is-decor', !!selected && selected.kind !== 'ui');
    const text = panel.querySelector('.ed-text'); const editable = selected?.kind === 'ui' && leaf(selected.node);
    text.hidden = !editable;
    panel.querySelectorAll('[data-u]').forEach(i => { if (selected?.kind === 'ui' && document.activeElement !== i) i.value = i.dataset.u === 't' ? selected.node.textContent : selected[i.dataset.u]; });
    panel.querySelectorAll('input[data-f]').forEach(i => { i.disabled = !selected; if (selected && document.activeElement !== i) i.value = selected[i.dataset.f]; });
    panel.querySelectorAll('[data-a="flip"], [data-a="dup"], [data-a="del"]').forEach(b => { b.disabled = !selected; });
    panel.querySelector('[data-a="undo"]').disabled = cursor <= 0; panel.querySelector('[data-a="redo"]').disabled = cursor >= history.length - 1;
    panel.querySelector('[data-a="save"]').textContent = saved ? 'Salvato' : 'Salva';
  }
  panel.addEventListener('input', event => {
    const u = event.target.dataset.u;
    if (u && selected?.kind === 'ui') { if (u === 't') { if (selected.orig === undefined) selected.orig = selected.node.textContent; selected.t = event.target.value === selected.orig ? undefined : event.target.value; } else if (event.target.value !== '') selected[u] = +event.target.value; paint(selected); placeBox(); }
  });
  panel.addEventListener('change', event => { if (event.target.dataset.u) commit(); });
  panel.addEventListener('input', event => { const f = event.target.dataset.f; if (f && selected && event.target.value !== '') { selected[f] = f === 'z' ? Math.round(+event.target.value) : +event.target.value; paint(selected); } });
  panel.addEventListener('change', event => { if (event.target.dataset.f) commit(); });
  panel.addEventListener('click', event => {
    const pick = event.target.closest('[data-src]'); if (pick) return add(pick.dataset.src);
    const a = event.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'parent' && selected?.kind === 'ui') { const up = selected.node.parentElement?.closest(UI); if (up) select(uiModel(up)); }
    else if (a === 'clear' && selected?.kind === 'ui') { Object.assign(selected, { dx: 0, dy: 0, s: 1, t: undefined }); paint(selected); placeBox(); commit(); }
    else if (a === 'flip') act(m => { m.flip = !m.flip; });
    else if (a === 'dup') duplicate();
    else if (a === 'del') act(m => { m.deleted = true; select(null); });
    else if (a === 'undo') restore(cursor - 1);
    else if (a === 'redo') restore(cursor + 1);
    else if (a === 'add') panel.querySelector('.ed-pick').classList.toggle('open');
    else if (a === 'under') event.target.classList.toggle('on', document.documentElement.classList.toggle('ed-under'));
    else if (a === 'save') save();
    else if (a === 'reset' && confirm('Tornare alle posizioni scritte nel codice? Il file layout.json viene svuotato.')) save({}).then(() => location.reload());
  });
  addEventListener('keydown', event => {
    if (event.target.closest?.('input, textarea, [contenteditable]')) return;
    if (event.target.closest?.('[contenteditable]')) return;
    const step = event.shiftKey ? 1 : 0.1;
    if (event.key === 'ArrowLeft') nudge(-step, 0, event.shiftKey); else if (event.key === 'ArrowRight') nudge(step, 0, event.shiftKey);
    else if (event.key === 'ArrowUp') nudge(0, -step, event.shiftKey); else if (event.key === 'ArrowDown') nudge(0, step, event.shiftKey);
    else if (event.key === 'Delete' || event.key === 'Backspace') act(m => { m.deleted = true; select(null); });
    else if ((event.metaKey || event.ctrlKey) && event.key === 'z') restore(event.shiftKey ? cursor + 1 : cursor - 1);
    else if ((event.metaKey || event.ctrlKey) && event.key === 'd') duplicate();
    else if (event.key === '[') act(m => { m.z -= 1; }); else if (event.key === ']') act(m => { m.z += 1; });
    else return;
    event.preventDefault();
  });
  addEventListener('beforeunload', event => { if (!saved) event.preventDefault(); });
  history = [snapshot()]; cursor = 0; saved = true; sync();
}
