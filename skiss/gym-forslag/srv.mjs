import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const HERE = import.meta.dirname; const PUB = path.join(HERE, 'pub'); const CACHE = path.join(HERE, 'cache');
const TYP = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer(async (q, s) => { try { if (q.method !== 'GET') { s.writeHead(204); return s.end(); }
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html';
  if (p === '/lskuld') { s.writeHead(200, {'Content-Type':'application/json','Cache-Control':'no-store'}); return s.end(JSON.stringify({omg:JSON.parse(fs.existsSync(path.join(HERE,'skuld.json'))?fs.readFileSync(path.join(HERE,'skuld.json'),'utf8'):'{}')})); }
  if (p.startsWith('/samtal')) { s.writeHead(404); return s.end(); }
  if (p === '/sw.js') { s.writeHead(404); return s.end(); }
  const lok = path.join(PUB, p); let b;
  if (lok.startsWith(PUB) && fs.existsSync(lok) && fs.statSync(lok).isFile()) b = fs.readFileSync(lok);
  else { const f = path.join(CACHE, encodeURIComponent(p)); if (!fs.existsSync(f)) { const r = await fetch('https://matchfixarna.se' + p); if (!r.ok) { s.writeHead(404); return s.end(); } fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); } b = fs.readFileSync(f); }
  s.writeHead(200, { 'Cache-Control': 'no-store', 'Content-Type': TYP[path.extname(p)] || 'application/octet-stream' }); s.end(b);
} catch (e) { s.writeHead(500); s.end(String(e && e.stack)); } });
srv.listen(0, '127.0.0.1', () => { fs.writeFileSync(path.join(HERE, 'port'), String(srv.address().port)); });
