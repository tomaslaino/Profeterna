import { start, sov } from './gem.mjs';
import { oppna } from './cdp.mjs';
import path from 'node:path'; import fs from 'node:fs';
const [vad, m] = process.argv.slice(2);
const o = m === 'tel' ? { W: 412, H: 860, D: 2, mobil: true } : { W: 1500, H: 722, D: 1 };
const UT = '../ut';
const c = await oppna({ ...o, tid: 75000 });
await c.send('Network.enable');
await c.send('Network.setBlockedURLs', { urls: ['*espn*', '*svenskaspel*', '*workers.dev*', '*jsdelivr.net/npm/hls*'] });
if (o.mobil) await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('profeterna.rum.lagda', '2026-12-05-st4982'); } catch {}` });
const t0 = Date.now();
if (vad === 'dator') {
  await c.ga('/?rum-t=14&rum-register=%23mote:401879211');
  await c.vantaPa('document.body && document.body.dataset.rumKlar === "1" && !!document.querySelector("#rum-regn.framme")', 60000);
  await sov(2500);
  await c.bild(`${UT}/las-dator-${m}.png`);
  const h = await c.ev(`(() => { const e = document.querySelector('#rum-regn'); return e.outerHTML; })()`);
  fs.writeFileSync(`${UT}/dator-${m}.html`, h || '');
  console.log(m, 'rutor', await c.ev(`JSON.stringify((() => { const q = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [s, Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height), getComputedStyle(e).fontSize]; }; return ['#rum-regn', '.reg-term', '.reg-ut', '#reg-ut', '.reg-rull', '.reg-rad'].map(q); })())`));
} else {
  await c.ga('/?rum-t=14');
  await c.vantaPa('document.body && document.body.dataset.rumKlar === "1"', 60000);
  await c.ev(`document.querySelector('#rum-helgarderat').click()`);
  await c.vantaPa('!!document.querySelector(".rum-tidningen .hg-uppslag")', 9000);
  await sov(800);
  console.log(await c.ev(`JSON.stringify([...document.querySelectorAll('.rum-tidningen .hg-uppslag')].slice(3, 4).map((u) => { u.scrollIntoView(); const b = u.getBoundingClientRect(); return [u.querySelector('.hg-sida').id, b.width, b.height, [...u.children].map((s) => [s.offsetWidth, s.offsetHeight, s.className])]; }))`));
  await sov(1200);
  await c.bild(`${UT}/las-tidn-${m}.png`);
  fs.writeFileSync(`${UT}/tidn-${m}.html`, await c.ev(`document.querySelectorAll('.rum-tidningen .hg-uppslag')[3].outerHTML`) || '');
}
console.log(vad, m, Math.round((Date.now() - t0) / 1000) + ' s', c.fel.filter((f) => !/WebSocket/.test(f)).slice(0, 4).join('\n'));
c.stang();
