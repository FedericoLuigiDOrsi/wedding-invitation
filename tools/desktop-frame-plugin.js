// One invitation source. Resource tags stay inert until the browsing context is selected.
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export function desktopFrame() {
  let config;
  const escape = value => JSON.stringify(value).replaceAll('<', '\\u003c');
  async function shell(invitation, desktop) {
    const tokens = await readFile(path.join(config.root, 'src/styles/tokens.css'), 'utf8');
    const breakpoint = tokens.match(/--desktop-breakpoint:\s*([^;]+);/)[1].trim();
    const head = invitation.match(/<head[^>]*>([\s\S]*?)<\/head>/i)[1];
    const body = html => html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)[1];
    const resources = html => html.match(/<head[^>]*>([\s\S]*?)<\/head>/i)[1]
      .replace(/<meta\b[^>]*>|<title>[\s\S]*?<\/title>|<link\b[^>]*rel=["']canonical["'][^>]*>/gi, '');
    const metadata = head.replace(/<script\b[\s\S]*?<\/script>|<link\b[^>]*rel=["'](?:stylesheet|preload|modulepreload)["'][^>]*>/gi, '');
    const rootTag = invitation.match(/<html[^>]*>/i)[0];
    const fallbackStyles = [...head.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)].map(m => m[0]).join('');
    const direct = resources(invitation) + body(invitation);
    const framed = resources(desktop) + body(desktop) + '<script>document.querySelector(".desktop-invitation").src = location.href;<\/script>';
    // Nested noscript closes the outer raw-text fallback early when scripting is enabled.
    const fallback = body(invitation).replace(/<\/?noscript\b[^>]*>/gi, '');
    return `<!doctype html>
${rootTag}
<head>${metadata}<noscript>${fallbackStyles}</noscript></head>
<body><script>
// The iframe keeps the exact URL; its browsing context prevents recursive framing.
(function () {
  var framed = window.self === window.top && matchMedia(${escape(`(min-width: ${breakpoint}) and (pointer: fine)`)}).matches;
  document.write(framed ? ${escape(framed)} : ${escape(direct)});
})();
<\/script><noscript>${fallback}</noscript></body></html>`;
  }
  return {
    name: 'invito-desktop-frame',
    configResolved(value) { config = value; },
    transformIndexHtml: {
      order: 'post',
      async handler(html, context) {
        if (!context.server || context.path !== '/index.html') return html;
        const desktop = await context.server.transformIndexHtml('/desktop.html', await readFile(path.join(config.root, 'desktop.html'), 'utf8'));
        return shell(html, desktop);
      },
    },
    // 'post': Vite scrive gli HTML finali nel proprio generateBundle; prima di quello non esistono.
    generateBundle: {
      order: 'post',
      async handler(options, bundle) {
        const index = bundle['index.html'], desktop = bundle['desktop.html'];
        if (!index || !desktop) this.error('cornice desktop: index.html o desktop.html assenti dal build');
        index.source = await shell(String(index.source), String(desktop.source));
      },
    },
  };
}
