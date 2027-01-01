// node scripts/rum/gym-pynt.mjs [högtid …] [vy …]: räknar fram högtidspyntet i gymmet (gym-pynt.js): för varje högtid
// och vy de bitar av rummets bild som ändras, till public/rum/gym-pynt-<högtid>-<vy>.webp och deras -ljus, och var de sitter
// (public/rum-gym-pynt-rutor.js). Utan argument alla. Ska köras när pyntet har ändrats, och när något som står still i
// gymmet har flyttats eller ritats om (efter gym.mjs).
//   --ra <mapp>       spara bara png och json i mappen (på en dator utan cwebp, till exempel iMacen)
//   --packa <mapp>    gör webp och rutor av det som ligger i mappen
// N: varv (240). Kräver Google Chrome, Node 22 och cwebp, som gym.mjs.
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { oppna, HERE } from '../hasse/cdp.mjs';
const RUM = path.dirname(new URL(import.meta.url).pathname); const PUB = path.join(HERE, '../../public');
const HOGTIDER = ['jul', 'nyar', 'hjartan', 'pask', 'valborg', 'nationaldag', 'midsommar', 'brons', 'kraftor', 'tips', 'halloween', 'fars']; const VYER = ['dator', 'dator-nere', 'dator-tavla', 'dator-ventura', 'dator-sm94', 'dator-band'];
const arg = process.argv.slice(2); const val = (n) => { const i = arg.indexOf(n); return i >= 0 ? arg[i + 1] : null; };
const ra = val('--ra'); const packa = val('--packa'); const ut = packa || ra || fs.mkdtempSync(path.join(os.tmpdir(), 'gym-pynt-')); fs.mkdirSync(ut, { recursive: true });
const hog = HOGTIDER.filter((n) => arg.includes(n)); const vyer = VYER.filter((n) => arg.includes(n));
if (!packa) {
  const typ = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
  const srv = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); if (p === '/favicon.ico') { res.writeHead(204); res.end(); return; } const f = p.startsWith('/skiss/rum/') ? path.join(RUM, p.slice(11)) : path.join(PUB, p); fs.readFile(f, (e, b) => { res.writeHead(e ? 404 : 200, { 'content-type': typ[path.extname(f)] || 'application/octet-stream' }); res.end(e ? '' : b); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const u = await oppna({ W: 800, H: 600, tid: 3600000 });
  await u.send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/skiss/rum/gym.html` }); await u.vantaPa('window.klar === true', 60000);
  const o = { n: Number(process.env.N || 240), k: Number(process.env.K || 1) };
  for (const vy of vyer.length ? vyer : VYER) for (const n of hog.length ? hog : HOGTIDER) {
    // (syns det något pynt i vyn? en liten bild först)
    const b = (await u.ev(`window.lappen('${vy}', '${n}', { n: 6, k: 0.2, grans: 4 }).then((x) => { delete window.__x; return Boolean(x); })`)) ? await u.ev(`window.lappen('${vy}', '${n}', ${JSON.stringify(o)})`) : null;
    if (u.fel.length) { console.log('Gick inte:', u.fel.map((x) => x.slice(0, 1200))); process.exitCode = 1; break; }
    if (b === undefined) { console.log('Gick inte:', n, vy); process.exitCode = 1; break; }
    const fil = path.join(ut, `gym-pynt-${n}-${vy}`); fs.writeFileSync(`${fil}.json`, JSON.stringify(b ? b.rutor : null));
    if (b) { fs.writeFileSync(`${fil}.png`, Buffer.from(b.hel, 'base64')); fs.writeFileSync(`${fil}-ljus.png`, Buffer.from(b.ljus, 'base64')); }
    console.log(n, vy, b ? `${b.rutor.length} rutor, ${b.yta} % av bilden, ${b.ms} ms` : 'syns inte');
  }
  u.stang(); srv.close();
}
if (!ra) {
  const M = path.join(PUB, 'rum-gym-pynt-rutor.js'); const { RUTOR } = await import(`${M}?${Date.now()}`);
  for (const f of fs.readdirSync(ut).filter((x) => x.endsWith('.json'))) {
    const [, n, vy] = f.match(/^gym-pynt-([a-z]+)-(.+)\.json$/); const rutor = JSON.parse(fs.readFileSync(path.join(ut, f), 'utf8')); RUTOR[n] = RUTOR[n] || {}; delete RUTOR[n][vy];
    for (const [s, q] of [['', ['-q', '84', '-sharp_yuv']], ['-ljus', ['-q', '82', '-sharp_yuv']]]) { const b = `gym-pynt-${n}-${vy}${s}`; const till = path.join(PUB, 'rum', `${b}.webp`); if (!rutor) { fs.rmSync(till, { force: true }); continue; } execFileSync('cwebp', ['-quiet', '-m', '6', ...q, path.join(ut, `${b}.png`), '-o', till]); console.log(`${b}.webp`, Math.round(fs.statSync(till).size / 1024), 'kB'); }
    if (rutor) RUTOR[n][vy] = rutor;
  }
  const rad = Object.entries(RUTOR).map(([n, v]) => `  ${n}: {\n${Object.entries(v).map(([k, l]) => `    '${k}': ${JSON.stringify(l)},`).join('\n')}\n  },`).join('\n');
  fs.writeFileSync(M, `// Räknas fram av node scripts/rum/gym-pynt.mjs: högtid → vy → bitarna [x, y, bredd, höjd i bilden, x och y på lappen].\nexport const RUTOR = {\n${rad}\n};\n`);
}
