import fs from 'node:fs'; import { start, sov, HERE } from './gem.mjs';
const m = process.argv[2]; const tel = m === 'tel'; const vill = (process.argv[3] || (tel ? 'a,a2,b,b2,c,c2,d,d2' : 'a,b,c,d')).split(',');
const las = (f) => fs.readFileSync(`${HERE}/skiss/${f}`, 'utf8');
const c = await start(tel ? { W: 412, H: 860, D: 2, mobil: true, tid: 80000 } : { W: 1500, H: 722, D: 2, tid: 80000 });
const css = las('skiss.css'); 
const html = las('dator-tel.html'); const term = html.slice(html.indexOf('<div class="reg-term"')).replace(/<\/div>\s*$/, '').replace(/ id="[^"]*"/g, '').replace('<div class="tr"></div>', '').replace('           LEEDS', '         LEEDS').replace('IPSWICH      <', 'IPSWICH    <');
await c.ev(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(css)}; document.head.append(s); window.__sk = { term: ${JSON.stringify(term)}, tidn: ${JSON.stringify(las('tidn-tel.html').replace(/ id="[^"]*"/g, ''))} }; })()`);
await c.ev(las('skiss.js'));
for (const v of vill) { console.log(v, await c.ev(`window.__forslag(${JSON.stringify(v)}, ${tel})`)); await sov(900); await c.b(`${v}-${m}.png`); }
console.log(c.fel.filter((f) => !/WebSocket/.test(f)).slice(0, 4).join('\n')); c.stang();
