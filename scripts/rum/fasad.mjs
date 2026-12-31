// node scripts/rum/fasad.mjs [vanlig|jul|sno|julsno …]: räknar fram bilderna av fasaden (fasad.html, fasad-hus.js) till
// public/rum/fasad-<lager>-<ruta>[-jul|-sno|-julsno].webp, ett lager per ljus i nio rutor (RUTOR och LAGER i
// public/rum-fasad-ljus.js, som lägger ihop dem), och listan över dem som finns där (public/rum/fasad.json). Ungefär en
// minut per uppsättning. Ska köras när något i huset har ändrats, eller måtten i rum-fasad.js.
// --prov <mapp>: grova png i mappen i stället (N omgångar, PX bildpunkter per enhet, LAGER=him,mul bara de lagren).
// Kräver Google Chrome (scripts/hasse/cdp.mjs) och cwebp (brew install webp).
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util';
import { oppna, HERE } from '../hasse/cdp.mjs';
import { RUTOR, LAGER, HELA, PX } from '../../public/rum-fasad-ljus.js';
const RUM = path.dirname(new URL(import.meta.url).pathname); const PUB = path.join(HERE, '../../public'); const kor = promisify(execFile);
const SORTER = ['vanlig', 'jul', 'sno', 'julsno'];
const arg = process.argv.slice(2); const pi = arg.indexOf('--prov'); const prov = pi >= 0 ? arg[pi + 1] : null;
const sorter = arg.filter((a) => SORTER.includes(a)); const bara = (process.env.LAGER || '').split(',').filter(Boolean);
const px = Number(process.env.PX || (prov ? 0.6 : PX));
const typ = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]); if (p === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  const f = p.startsWith('/skiss/rum/') ? path.join(RUM, p.slice(11)) : path.join(PUB, p);
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': typ[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const u = await oppna({ W: 800, H: 600, tid: 1500000 });
await u.send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/skiss/rum/fasad.html` });
for (let i = 0; i < 300 && !(await u.ev('window.klar === true')) && !u.fel.length; i++) await u.sov(100);
if (u.fel.length) { console.log(u.fel.map((x) => String(x).slice(0, 1500))); u.stang(); process.exit(1); }
const LISTA = path.join(PUB, 'rum/fasad.json'); let lista = {}; try { lista = JSON.parse(fs.readFileSync(LISTA)); } catch { /* ingen än */ }
for (const sort of sorter.length ? sorter : SORTER) {
  const finns = {}; let kb = 0; const jobb = [];
  for (const [namn, { skala, n, q }] of Object.entries(LAGER)) {
    if (bara.length && !bara.includes(namn)) continue;
    const ms = await u.ev(`window.baka(${JSON.stringify({ W: HELA, px, lager: namn, n: prov ? Number(process.env.N || 24) : n, jul: sort.startsWith('jul'), sno: sort.endsWith('sno') })})`);
    if (u.fel.length || ms == null) { console.log('Gick inte:', u.fel.map((x) => String(x).slice(0, 1800))); process.exitCode = 1; break; }
    finns[namn] = [];
    for (const [ruta, R] of Object.entries(RUTOR)) {
      const b = await u.ev(`window.ruta(${JSON.stringify(R)}, ${skala})`);
      if (!b) continue;
      finns[namn].push(ruta);
      const fil = `fasad-${namn}-${ruta}${sort === 'vanlig' ? '' : `-${sort}`}`;
      const png = path.join(prov || os.tmpdir(), `${fil}.png`); fs.writeFileSync(png, Buffer.from(b.split(',')[1], 'base64'));
      if (prov) continue;
      const ut = path.join(PUB, 'rum', `${fil}.webp`);
      jobb.push(kor('cwebp', ['-quiet', '-m', '6', '-q', String(q), '-sharp_yuv', '-alpha_q', '100', '-exact', png, '-o', ut]).then(() => { fs.unlinkSync(png); kb += fs.statSync(ut).size / 1024; }));
    }
    console.log(sort, namn, ms, 'ms', finns[namn].join(' '));
  }
  await Promise.all(jobb);
  if (!prov) { lista[sort] = finns; fs.writeFileSync(LISTA, JSON.stringify(lista)); console.log(sort, Math.round(kb), 'kB'); }
}
u.stang(); srv.close();
