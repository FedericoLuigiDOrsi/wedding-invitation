// The outer document owns only its backdrop and wheel forwarding. The invite owns its UI.
// I valori stanno in tokens.css: un modulo non aspetta i fogli di stile (WebKit con rete lenta li leggeva vuoti).
const sheet = document.querySelector('link[rel="stylesheet"]');
if (sheet && !sheet.sheet) await new Promise(done => sheet.addEventListener('load', done, { once: true }));

const root = document.documentElement;
const styles = getComputedStyle(root);
const token = name => styles.getPropertyValue(name).trim();
const number = name => parseFloat(token(name));
const media = matchMedia(`(min-width: ${token('--desktop-breakpoint')}) and (pointer: fine)`);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const frame = document.querySelector('.desktop-invitation');
const backdrop = document.querySelector('.desktop-backdrop');
let drift;
let disposed = false;

const url = new URL(location.href);
if (url.pathname.endsWith('/desktop.html')) url.pathname = url.pathname.slice(0, -'desktop.html'.length);
if (!frame.hasAttribute('src')) frame.src = url.href;

function stopDrift() { drift?.cancel(); drift = undefined; }
function sync() {
  root.classList.toggle('desktop-framed', media.matches);
  stopDrift();
  if (disposed || !media.matches || reduced.matches || document.hidden) return;
  const distance = number('--desktop-drift-percent');
  drift = backdrop.animate([
    { transform: `translate3d(${-distance}%, ${distance}%, 0)` },
    { transform: `translate3d(${distance}%, ${-distance}%, 0)` },
  ], { duration: number('--desktop-drift-duration') * 1000, easing: token('--desktop-drift-ease'), direction: 'alternate', iterations: Infinity });
}

function wheel(event) {
  if (!media.matches || event.ctrlKey || event.metaKey || event.target === frame) return;
  const child = frame.contentWindow;
  const doc = frame.contentDocument;
  if (!doc || !child) return;
  // Let an open sheet own its own scrolling; never move the page behind a modal.
  const modal = [...doc.querySelectorAll('[aria-modal="true"], dialog[open]')].some(el => !el.hidden && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  if (modal || getComputedStyle(doc.body).overflowY === 'hidden') { event.preventDefault(); return; }
  const unit = event.deltaMode === 1 ? parseFloat(getComputedStyle(doc.body).lineHeight) : event.deltaMode === 2 ? child.innerHeight : 1;
  child.scrollBy({ left: event.deltaX * unit, top: event.deltaY * unit, behavior: 'instant' });
  event.preventDefault();
}

// F51 scheda 2, D1: un clic sullo sfondo non porta via il focus dall'invito, così Esc continua a chiudere menu e finestre.
function keepFocus(event) { if (media.matches && event.target !== frame) event.preventDefault(); }

function visibility() { sync(); }
function dispose() {
  disposed = true;
  stopDrift();
  media.removeEventListener('change', sync);
  reduced.removeEventListener('change', sync);
  document.removeEventListener('visibilitychange', visibility);
  window.removeEventListener('wheel', wheel);
  document.removeEventListener('mousedown', keepFocus);
}
function restore(event) { if (event.persisted) { disposed = false; install(); } }
function install() {
  media.addEventListener('change', sync);
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('wheel', wheel, { passive: false });
  document.addEventListener('mousedown', keepFocus);
  sync();
}
// On resize the iframe becomes edge-to-edge rather than remounting a form with unsent data.
install();
addEventListener('pagehide', dispose);
addEventListener('pageshow', restore);
