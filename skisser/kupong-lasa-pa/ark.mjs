import fs from 'node:fs'; import path from 'node:path'; import { oppna, sov } from './cdp.mjs';
const UT = path.resolve('../ut'); const A = [['A', 'Sida vid sida', 'a', 'a2'], ['B', 'Sakerna i affären', 'b', 'b2'], ['C', 'Under kupongen', 'c', 'c2'], ['D', 'Klippen', 'd', 'd2']];
const c = await oppna({ W: 2008, H: 764, D: 1, tid: 50000 });
for (const [bok, namn, t1, t2] of A) {
  fs.writeFileSync(`${UT}/ark-${bok}.html`, `<meta charset="utf-8"><style>body{margin:0;background:#fff;color:#111;font:600 40px/1 Georgia,serif;width:2008px}h1{font-size:44px;margin:0;padding:26px 24px 22px}h1 b{display:inline-block;width:56px;height:56px;margin-right:16px;background:#111;color:#fff;text-align:center;line-height:56px}div{display:flex;gap:14px;padding:0 24px 24px}img{height:636px;display:block}</style><h1><b>${bok}</b>${namn}</h1><div><img src="${t1}-dat.png"><img src="${t1}-tel.png"><img src="${t2}-tel.png"></div>`);
  await c.send('Page.navigate', { url: `file://${UT}/ark-${bok}.html` }); await c.vantaPa('document.readyState === "complete" && [...document.images].every((i) => i.complete && i.naturalWidth)', 8000); await sov(250);
  await c.bild(`${UT}/forslag-${bok}.png`);
}
c.stang();
