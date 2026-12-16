// ─────────────────────────────────────────────────────────────
//  Local dev server:  npm run dev  →  http://localhost:5173
//  Rebuilds the site whenever anything in content/, theme/, public/
//  or scripts/build.mjs changes, then reloads the browser automatically.
//  Zero dependencies (Node 18+).
// ─────────────────────────────────────────────────────────────
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 5173;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
const clients = new Set();

function build() {
  const t = Date.now();
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'build.mjs'), '--dev'], { stdio: 'pipe', encoding: 'utf8' });
  if (r.status === 0) console.log(`✔ built in ${Date.now() - t} ms — ${r.stdout.trim()}`);
  else console.error(`✖ build failed:\n${r.stderr || r.stdout}`);
  return r.status === 0;
}

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write('retry: 1000\n\n'); clients.add(res); req.on('close', () => clients.delete(res)); return;
  }
  let file = path.join(DIST, url);
  if (!file.startsWith(DIST)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  let status = 200;
  if (!fs.existsSync(file)) {
    if (!url.endsWith('/') && !path.extname(url) && fs.existsSync(path.join(DIST, url, 'index.html'))) { res.writeHead(301, { Location: url + '/' }); return res.end(); }
    file = path.join(DIST, '404.html'); status = 404;
  }
  res.writeHead(status, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});

let timer;
const onChange = (_e, f) => {
  if (f && /(^|[\\/])(\.|~)|\.tmp$/.test(f)) return;
  clearTimeout(timer);
  timer = setTimeout(() => { if (build()) clients.forEach((c) => c.write('data: reload\n\n')); }, 120);
};
for (const d of ['content', 'theme', 'public']) fs.watch(path.join(ROOT, d), { recursive: true }, onChange);
fs.watch(path.join(ROOT, 'scripts', 'build.mjs'), onChange);

build();
server.listen(PORT, () => console.log(`\n  Dr. Govind Gourh website running →  http://localhost:${PORT}\n  Edit anything in content/ or theme/ — the page reloads by itself.\n`));
