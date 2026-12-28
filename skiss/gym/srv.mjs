// Provserver för gymskissen: worktreens public/ som den står, resten från matchfixarna.se (sparat i cache/).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const HERE = import.meta.dirname; const PUB = fs.realpathSync('/Users/tomaslaino/Kod/Profeterna/public');
const CACHE = path.join(HERE, 'cache'); fs.mkdirSync(CACHE, { recursive: true });
const TYP = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer(async (q, s) => {
  try {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html';
    const h = { 'Cache-Control': 'no-store', 'Content-Type': TYP[path.extname(p)] || 'application/octet-stream' };
    if (p === '/sw.js') { s.writeHead(404); return s.end(); }
    let b;
    const egen = path.join(HERE, 'sidor', p); const lok = path.join(PUB, p);
    if (egen.startsWith(HERE) && fs.existsSync(egen) && fs.statSync(egen).isFile()) b = fs.readFileSync(egen);
    else if (lok.startsWith(PUB) && fs.existsSync(lok) && fs.statSync(lok).isFile()) b = fs.readFileSync(lok);
    else {
      const f = path.join(CACHE, encodeURIComponent(p));
      if (!fs.existsSync(f)) { const r = await fetch('https://matchfixarna.se' + p); if (!r.ok) { s.writeHead(404); return s.end(); } fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); }
      b = fs.readFileSync(f);
    }
    if (p === '/rum-3d.js') {
      let t = b.toString(); const sok = '  return { draw, utifran, lana,'; if (t.split(sok).length !== 2) throw new Error('hittar inte return i rum-3d.js');
      t = t.replace(sok, '  if (window.__gym) window.__r3 = { THREE, r, scene, root, figs, build, sitt, PLATSER, FIGS, CHARS, LAG, OVERALLER, dress, mat, mesh, capsule, rod, place, ellipsoid, ring, hand, fingerHand, fingrar, ik, orient, canvasTex, tex, knit, denim, krom, seg, hash, UP, blandMat };\n' + sok);
      b = Buffer.from(t);
    }
    if (p === '/rum-fasad.js' && fs.existsSync(path.join(HERE, 'fasad-patch.mjs'))) b = Buffer.from((await import('./fasad-patch.mjs?' + Date.now())).default(b.toString()));
    s.writeHead(200, h); s.end(b);
  } catch (e) { s.writeHead(500); s.end(String(e && e.stack)); }
});
srv.listen(0, '127.0.0.1', () => { fs.writeFileSync(path.join(HERE, 'port'), String(srv.address().port)); console.log(srv.address().port); });
