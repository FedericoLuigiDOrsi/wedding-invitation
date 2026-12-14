// F22: posizioni salvate dall'editor (?edit, solo in sviluppo). layout.json = { scena: [{ i, ...campi }] } nell'ordine voluto;
// `i` è l'indice dell'elemento nell'elenco scritto a mano (assente = elemento aggiunto dall'editor), i campi presenti sostituiscono quelli di base.
import layout from './layout.json';
export const withLayout = (scene, base) => (layout[scene] ? layout[scene].map(entry => ({ ...(base[entry.i] ?? {}), ...entry })) : base);

// Ritocchi a testi e pulsanti: layout.json.ui = { percorso CSS: { dx, dy (rem), s (scala), t (testo) } }. Solo proprietà `translate` e `scale`, che non toccano i transform già usati.
export function applyUi(root = document) {
  for (const [path, edit] of Object.entries(layout.ui ?? {})) {
    const node = root.querySelector(path);
    if (!node) continue;
    if (edit.dx || edit.dy) node.style.translate = `${edit.dx ?? 0}rem ${edit.dy ?? 0}rem`;
    if (edit.s && edit.s !== 1) node.style.scale = String(edit.s);
    if (typeof edit.t === 'string') node.textContent = edit.t;
  }
}
