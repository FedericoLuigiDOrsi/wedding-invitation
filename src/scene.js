// INV-LIB-001: posizioni stabili, dimensioni intrinseche e caricamento per capitolo.
import flora from './flora.json';
import { registerAmbient, refreshMotion, motionToken } from './motion-budget.js';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
// F03: volo breve, posa di qualche secondo, poi riparte verso l'altro punto di posa. Con riduci-movimento resta posata.
function fly(img) {
  let timer = 0;
  const rest = () => { clearTimeout(timer); timer = setTimeout(() => { if (reduce.matches) return rest(); img.classList.add('is-flying'); refreshMotion(); }, motionToken('--butterfly-rest') * 1000); };
  const land = event => {
    if (!event.animationName.startsWith('butterfly-') || event.animationName === 'butterfly-wings') return;
    img.classList.remove('is-flying'); img.classList.toggle('is-at-b'); refreshMotion(); rest();
  };
  img.addEventListener('animationend', land); rest();
  return () => { clearTimeout(timer); img.removeEventListener('animationend', land); };
}
export function mountScene(container, items, options = {}) {
  const disposers = [];
  const pending = [];
  const nodes = [];
  for (const [index, item] of items.entries()) {
    const wrap = document.createElement('div'); nodes.push(wrap);
    wrap.className = 'decor';
    wrap.style.left = item.x + '%'; wrap.style.top = item.y + '%'; wrap.style.width = item.w + '%';
    wrap.style.zIndex = String(item.z ?? 1);
    wrap.style.setProperty('--rot', String(item.rot ?? 0));
    wrap.style.setProperty('--flip', item.flip ? '-1' : '1');
    wrap.style.setProperty('--n', String(item.n ?? index));
    if (item.drift) wrap.style.setProperty('--petal-drift', String(item.drift));
    const make = cls => {
      const img = document.createElement('img');
      const asset = flora[item.src] || { src: item.src, width: 460, height: 418 };
      img.width = asset.width; img.height = asset.height;
      img.alt = ''; img.decoding = 'async'; img.loading = options.lazy ? 'lazy' : 'eager';
      // nel hero le masse grandi arrivano prima; rametti e dettagli piccoli aspettano senza contendersi la rete
      if (!options.lazy) img.fetchPriority = item.w >= 36 ? 'high' : 'low';
      if (cls) img.className = cls;
      if (options.lazy) pending.push([img, asset.src]); else img.src = asset.src;
      if (cls) disposers.push(registerAmbient(img));
      return img;
    };
    if (item.motion === 'breath') { wrap.classList.add('flower-breath'); wrap.append(make('outer'), make('inner')); }
    else if (item.motion === 'flight') { const img = make('m-flight'); wrap.append(img); disposers.push(fly(img)); }
    else wrap.append(make(item.motion ? 'm-' + item.motion : ''));
    container.append(wrap);
  }
  const load = () => { for (const [img, src] of pending) img.src = src; pending.length = 0; refreshMotion(); };
  const watcher = new IntersectionObserver(entries => {
    for (const entry of entries) {
      container.classList.toggle('is-visible', entry.isIntersecting);
      if (entry.isIntersecting) load();
    }
  }, { rootMargin: getComputedStyle(document.documentElement).getPropertyValue('--flora-nearby').trim() });
  watcher.observe(container);
  return () => { watcher.disconnect(); disposers.forEach(dispose => dispose()); nodes.forEach(node => node.remove()); };
}
