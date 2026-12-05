/* Grava os quadros do vídeo de forma determinística.
   Uso:
     node record.mjs preview 5 13.5 24 ...   → salva quadros soltos em preview/ (tempo em segundos)
     node record.mjs frames [workers=3]      → grava todos os quadros em frames/ (em paralelo)  */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const FPS = 60, DUR = 83;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

function serve() {
  return new Promise(res => {
    const srv = http.createServer((q, r) => {
      const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
async function openPage(browser, port) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('http://127.0.0.1:' + port + '/index.html');
  await page.waitForFunction(() => window.__ready).catch(() => {});
  await page.evaluate(() => window.__ready);
  return { page, errs };
}
const mode = process.argv[2];
const srv = await serve(); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

if (mode === 'preview') {
  fs.mkdirSync(path.join(ROOT, 'preview'), { recursive: true });
  const { page, errs } = await openPage(browser, port);
  for (const s of process.argv.slice(3)) {
    const t = +s, t0 = Date.now();
    await page.evaluate(t => window.renderAt(t), t);
    await page.screenshot({ path: path.join(ROOT, 'preview', 'p_' + s.replace('.', '_') + '.jpg'), type: 'jpeg', quality: 88 });
    console.log('t=' + t, (Date.now() - t0) + 'ms');
  }
  console.log(errs.length ? 'ERROS: ' + errs.slice(0, 5).join(' | ') : 'sem erros');
} else if (mode === 'frames') {
  const N = Math.round(DUR * FPS), workers = +process.argv[3] || 3;
  const out = path.join(ROOT, 'frames'); fs.mkdirSync(out, { recursive: true });
  const t0 = Date.now(); let done = 0;
  await Promise.all(Array.from({ length: workers }, async (_, w) => {
    const { page, errs } = await openPage(browser, port);
    for (let f = w; f < N; f += workers) {
      const file = path.join(out, 'f' + String(f).padStart(5, '0') + '.jpg');
      if (fs.existsSync(file)) { done++; continue; }
      await page.evaluate(t => window.renderAt(t), f / FPS);
      await page.screenshot({ path: file, type: 'jpeg', quality: 93 });
      done++;
      if (done % 300 === 0) console.log(done + '/' + N + ' quadros · ' + Math.round((Date.now() - t0) / 1000) + 's');
    }
    if (errs.length) console.log('worker ' + w + ' erros: ' + errs.slice(0, 5).join(' | '));
  }));
  console.log('pronto: ' + N + ' quadros em ' + Math.round((Date.now() - t0) / 1000) + 's');
}
await browser.close(); srv.close();
