import fs from 'node:fs';
import { start, sov, HERE } from './gem.mjs'; import { fel } from './lage.mjs';
const [, , m, vilka = 'AB'] = process.argv; const M = { tel: { W: 412, H: 860, D: 2, mobil: true }, dat: { W: 1500, H: 722, D: 2 } }[m];
const c = await start({ ...M, tid: 75000 });
// panelernas html, till C
fs.writeFileSync(`${HERE}/paneler-${m}.json`, await c.ev(`JSON.stringify([...document.querySelectorAll('.rum-sida')].map((e) => { const x = e.cloneNode(true); return x.outerHTML; }))`));
const css = fs.readFileSync(`${HERE}/eg-skiss.css`, 'utf8'); const js = fs.readFileSync(`${HERE}/eg-skiss.js`, 'utf8');
await c.ev(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(css)}; document.head.append(s); })()`);
await c.ev(js);
for (const v of vilka) { console.log(m, v, await c.ev(`egSkiss('${v}')`)); await sov(500); await c.b(`eg-${v}-${m}.png`); }
if (m === 'dat') { await c.ev(`document.querySelector('.rum-sida.tid .rs-fram').click()`); await sov(700); await c.b(`eg-las-${m}.png`); }
console.log(fel(c)); c.stang();
