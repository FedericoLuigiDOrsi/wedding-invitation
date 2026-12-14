import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const ignored = new Set(['node_modules', '.git', 'dist', '.agents', '.codex', 'assets', 'test-results', 'playwright-report', '.lighthouseci', 'previews', 'tools', 'output', '.claude']);
const failures = [];
async function files(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const location = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await files(location));
    else if (/\.(?:css|html|js|mjs|svg)$/.test(entry.name)) result.push(location);
  }
  return result;
}
const colors = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\(/gi;
const times = /(?<![\w-])(?:\d*\.)?\d+(?:ms|s)\b/g;
const easings = /\b(?:cubic-bezier|steps|linear)\s*\(|\b(?:ease(?:-in(?:-out)?|-out)?|linear)\b/g;
const namedColors = /\b(?:transparent|currentcolor|black|white|red|green|blue|yellow|gray|grey|orange|purple|pink|brown|navy|teal|olive|silver|maroon|aqua|fuchsia|lime|rebeccapurple)\b/gi;
const dimensions = /(?<![\w-])(?:\d*\.)?\d+(?:px|rem|em|vh|vw|vmin|vmax|ch|%)\b/g;
function inspect(file, text, expression, label) {
  for (const match of text.matchAll(expression)) {
    const line = text.slice(0, match.index).split('\n').length;
    failures.push(`${path.relative(root, file)}:${line}: ${label}: ${match[0]}`);
  }
}
for (const file of await files(root)) {
  const relative = path.relative(root, file);
  if (relative === 'src/styles/tokens.css' || relative === 'scripts/check-tokens.mjs' || relative.startsWith('tests/')) continue;
  const source = await readFile(file, 'utf8');
  const text = source.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, match => match.replace(/[^\n]/g, ' '));
  inspect(file, text, colors, 'colore grezzo');
  if (file.endsWith('.css') || file.endsWith('.svg')) {
    inspect(file, text, times, 'durata grezza');
    inspect(file, text, easings, 'easing grezzo');
    inspect(file, text, namedColors, 'colore nominale');
    inspect(file, text, dimensions, 'dimensione/spazio grezzo');
    if (file.endsWith('.css')) inspect(file, text, /:\s*0(?=\s*(?:;|}|\s))/g, 'zero dimensionale grezzo');
  } else {
    // Nei sorgenti JS/HTML controlla le durate CSS; i timer funzionali usano millisecondi numerici.
    inspect(file, text, times, 'durata grezza');
    inspect(file, text, /\b(?:cubic-bezier|steps)\s*\(/g, 'easing grezzo');
    for (const match of text.matchAll(/\b(?:duration|delay|ease)\s*:\s*(?:\d+(?:\.\d+)?|['"][^'"]+['"])/g)) {
      failures.push(`${relative}: durata/easing di animazione non tokenizzato: ${match[0]}`);
    }
    for (const match of text.matchAll(/\bstyle\s*=\s*["']([^"']+)["']/gi)) {
      inspect(file, match[1], namedColors, 'colore inline nominale');
      inspect(file, match[1], dimensions, 'dimensione inline grezza');
      inspect(file, match[1], easings, 'easing inline grezzo');
    }
  }
}
if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; }
else console.log('Token OK: nessun colore, durata o easing grezzo nei sorgenti; spazi CSS centralizzati.');
