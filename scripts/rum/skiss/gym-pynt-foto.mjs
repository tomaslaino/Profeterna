// node foto.mjs <typ> <ut> <W> <H> <D> [sek] : gymmet i den riktiga appen med skissens bild
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { oppna } from '/Users/tomaslaino/Kod/Profeterna/.claude/worktrees/gym-pynt/scripts/hasse/cdp.mjs';
const [typ, ut, W, H, D = 1, sek = 40] = process.argv.slice(2); const PUB = '/Users/tomaslaino/Kod/Profeterna/.claude/worktrees/gym-pynt/public'; const S = '/private/tmp/claude-503/s/655550471084/scratchpad';
const T = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const srv = http.createServer((q, r) => { if (q.method !== 'GET') { r.writeHead(405); r.end(); return; } let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; let f = path.join(PUB, p); const m = p.match(/\/rum\/(gym-dator(-ljus)?\.webp)$/); if (m && typ !== 'nu') f = `${S}/hel/${typ}/${m[1]}`; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); });
await new Promise((k) => srv.listen(0, '127.0.0.1', k));
const u = await oppna({ W, H, D, mobil: +W < 600, tid: 75000 });
await u.send('Network.enable'); await u.send('Network.setBlockedURLs', { urls: ['*workers.dev*', '*googleapis*', '*espn*', '*youtube*', '*matchfixarna.se*'] });
await u.send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/index.html?rum-gym&rum-t=${sek}&rum-gym-prov&gym-skiss=${typ}` });
const ok = await u.vantaPa('Boolean(window.__gym && window.__gym.folk)', 14000);
if (!ok) { console.log('inget gym', await u.ev('location.href + " " + document.body.className + " " + Boolean(document.querySelector(".rum-gym"))'), u.fel.slice(0, 3)); } else {
  await u.ev(`(() => { const g = __gym; g.stanna(); for (let n = 0; n < 2500; n++) g.steg(1 / 30); g.bild(); g.bild(); })()`); await u.sov(700); await u.ev('__gym.bild()'); await u.sov(300);
}
await u.bild(ut); console.log(typ, ok, JSON.stringify(await u.ev("window.__n")), u.fel.length, u.fel[0]?.slice(0, 200)); u.stang(); srv.close();
