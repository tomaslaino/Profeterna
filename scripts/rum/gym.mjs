// node scripts/rum/gym.mjs [dator|dator-nere|dator-sten|dator-affisch|dator-band|dator-tavla|dator-spegel]: räknar fram bilderna av gymmet AK Tretton (gym.html, gym-saker.js, gym-ytor.js och
// stomme i public/rum-gym-lokal.js) till public/rum/gym-<vy>.webp och deras -ljus. Tar ett par minuter.
// Ska köras när något som står still i gymmet har ändrats. --prov <mapp>: en snabb grov png i mappen i stället.
// Kräver Google Chrome (scripts/hasse/cdp.mjs) och cwebp (brew install webp).
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { oppna, HERE } from '../hasse/cdp.mjs';
const RUM = path.dirname(new URL(import.meta.url).pathname);
const PUB = path.join(HERE, '../../public');
const VYER = ['dator', 'dator-nere', 'dator-sten', 'dator-affisch', 'dator-band', 'dator-tavla', 'dator-spegel'];
const arg = process.argv.slice(2); const pi = arg.indexOf('--prov'); const prov = pi >= 0 ? arg[pi + 1] : null;
const vyer = arg.filter((a) => VYER.includes(a)); const o = { forslag: process.env.FORSLAG ? JSON.parse(process.env.FORSLAG) : undefined, exp: Number(process.env.EXP || 0) || undefined, gata: Number(process.env.GATA || 0) || undefined, ...(prov ? { n: Number(process.env.N || 40), k: Number(process.env.K || 0.5) } : { n: Number(process.env.N || 420) }) };
const typ = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const srv = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  const f = p.startsWith('/skiss/rum/') ? path.join(RUM, p.slice(11)) : path.join(PUB, p);
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': typ[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const u = await oppna({ W: 800, H: 600, tid: 400000 });
await u.send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/skiss/rum/gym.html` });
for (let i = 0; i < 200 && !(await u.ev('window.klar === true')); i++) await u.sov(100);
for (const vy of vyer.length ? vyer : VYER) {
  const b = await u.ev(`window.baka('${vy}', ${JSON.stringify(o)})`);
  if (!b || b.fel.length) { console.log('Gick inte:', u.fel.map((x) => x.slice(0, 1800)), b && b.fel); process.exitCode = 1; break; }
  for (const [k, namn, q] of [['hel', `gym-${vy}`, ['-q', '84', '-sharp_yuv']], ['ljus', `gym-${vy}-ljus`, ['-q', '62', '-resize', String(Math.round(b.W / 3)), '0']]]) {
    if (k === 'ljus' && vy.endsWith('-spegel')) continue; // (inga skuggor faller i spegeln)
    const png = path.join(prov || os.tmpdir(), `${namn}.png`); fs.writeFileSync(png, Buffer.from(b[k].split(',')[1], 'base64'));
    if (prov) continue;
    const ut = path.join(PUB, 'rum', `${namn}.webp`); execFileSync('cwebp', ['-quiet', '-m', '6', ...q, png, '-o', ut]); fs.unlinkSync(png);
    console.log(path.basename(ut), Math.round(fs.statSync(ut).size / 1024), 'kB');
  }
  console.log(vy, b.W, 'x', b.H, b.ms, 'ms');
}
u.stang();
srv.close();
