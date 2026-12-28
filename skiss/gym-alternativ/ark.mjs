// Ett ark av bilder: node ark.mjs ut.png kolumner bredd [bild=TEXT …]. Texten syns stort i hörnet.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const [ut, kol, bredd, ...l] = process.argv.slice(2); const k = +kol; const w = +bredd;
const b = l.map((x) => { const [f, t = ''] = x.split('='); const d = fs.readFileSync(f); return { f: path.resolve(f), t, h: Math.round((d.readUInt32BE(20) * w) / d.readUInt32BE(16)) }; });
const h = Math.max(...b.map((x) => x.h)); const W = k * w + (k + 1) * 10; const H = Math.ceil(b.length / k) * (h + 10) + 10; const fs1 = Math.round(w / 15);
const html = path.join(path.dirname(path.resolve(ut)), `ark-${process.pid}.html`);
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>body{${process.env.GRA ? 'filter:grayscale(1);' : ''}margin:10px;background:#efece4;display:grid;grid-template-columns:repeat(${k},${w}px);gap:10px;font:700 ${fs1}px/1 Georgia,serif}div{position:relative;height:${h}px}img{width:${w}px;display:block}b{position:absolute;left:0;top:0;background:#111;color:#fff;padding:${fs1 * 0.28}px ${fs1 * 0.45}px}</style>${b.map((x) => `<div><img src="file://${x.f}">${x.t ? `<b>${x.t}</b>` : ''}</div>`).join('')}`);
try { execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${path.join(import.meta.dirname, `prof-ark-${process.pid}`)}`, `--window-size=${W},${H}`, `--screenshot=${path.resolve(ut)}`, `file://${html}`], { stdio: 'ignore', timeout: 25000 }); } finally { fs.rmSync(html, { force: true }); fs.rmSync(path.join(import.meta.dirname, `prof-ark-${process.pid}`), { recursive: true, force: true }); }
console.log(ut, W, H);
