// F22: salvataggio dell'editor. Solo `vite dev` (apply: 'serve'), solo POST /__layout, scrive src/layout.json dopo aver controllato la forma dei dati.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const FIELDS = ['i', 'src', 'x', 'y', 'w', 'rot', 'flip', 'z', 'motion', 'n', 'drift'];
const cleanUi = ui => {
  if (!ui || typeof ui !== 'object' || Array.isArray(ui)) throw new Error('ui non valido');
  const out = {};
  for (const [path, edit] of Object.entries(ui)) {
    if (!/^[\w\s>.#:()+~*\[\]=\"'-]{1,300}$/.test(path)) throw new Error('percorso non valido');
    const item = {};
    for (const key of ['dx', 'dy', 's']) if (edit[key] !== undefined) { if (typeof edit[key] !== 'number' || !Number.isFinite(edit[key])) throw new Error(key + ' non valido'); item[key] = edit[key]; }
    if (edit.t !== undefined) { if (typeof edit.t !== 'string' || edit.t.length > 400) throw new Error('testo non valido'); item.t = edit.t; }
    out[path] = item;
  }
  return out;
};
const clean = data => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('forma non valida');
  const out = {};
  for (const [scene, list] of Object.entries(data)) {
    if (scene === 'ui') { out.ui = cleanUi(list); continue; }
    if (!/^[a-z-]+$/.test(scene) || !Array.isArray(list)) throw new Error('scena non valida: ' + scene);
    out[scene] = list.map(entry => {
      const item = {};
      for (const key of FIELDS) if (entry[key] !== undefined) item[key] = entry[key];
      if (typeof item.x !== 'number' || typeof item.y !== 'number' || typeof item.w !== 'number') throw new Error('x, y, w obbligatori');
      if (item.src !== undefined && !/^\/[\w./-]+\.webp$/.test(item.src)) throw new Error('src non valido');
      return item;
    });
  }
  return out;
};

export function layoutSaver() {
  return {
    name: 'invito-layout-saver',
    apply: 'serve',
    // il salvataggio non deve ricaricare la pagina: l'editor ha già lo stato davanti agli occhi
    handleHotUpdate({ file }) { if (file.endsWith('src/layout.json')) return []; },
    configureServer(server) {
      server.middlewares.use('/__layout', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
        let body = '';
        req.on('data', chunk => { body += chunk; if (body.length > 1e6) req.destroy(); });
        req.on('end', async () => {
          try {
            const data = clean(JSON.parse(body));
            await writeFile(path.resolve(server.config.root, 'src/layout.json'), JSON.stringify(data, null, 1) + '\n');
            res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ ok: true, scene: Object.keys(data).length }));
          } catch (error) { res.statusCode = 400; res.end(JSON.stringify({ ok: false, error: String(error.message) })); }
        });
      });
    },
  };
}
