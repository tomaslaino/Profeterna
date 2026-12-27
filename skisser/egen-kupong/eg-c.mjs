import fs from 'node:fs';
import { start, sov, HERE } from './gem.mjs'; import { fel } from './lage.mjs';
const m = process.argv[2]; const M = { tel: { W: 412, H: 860, D: 2, mobil: true }, dat: { W: 1500, H: 722, D: 2 } }[m];
const c = await start({ ...M, tid: 60000, kupong: false });
await c.ev(`Samtal.pult.vem('DL')`); await sov(500);
for (const type of ['keyDown', 'keyUp']) await c.send('Input.dispatchKeyEvent', { type, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, ...(type === 'keyDown' ? { text: 'k' } : {}) });
await sov(2600);
for (const [r, s] of [[0, '2'], [1, '1'], [2, '1'], [2, 'X'], [3, '1'], [3, 'X']]) { await c.ev(`[...document.querySelectorAll('#rum-handen .row')][${r}].querySelector('[data-s="${s}"]').click()`); await sov(150); }
await sov(4200);
const P = fs.readFileSync(`${HERE}/paneler-${m}.json`, 'utf8');
console.log(m, await c.ev(`(() => {
  const k = document.getElementById('rum-handen'); const smal = innerWidth < 600; const kant = smal ? 20 : 56;
  if (smal) k.style.scale = '0.91';
  const b = k.getBoundingClientRect(); const R = document.querySelector('.rum');
  for (const h of ${P}) { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; e.classList.remove('utom'); e.hidden = false; const tid = e.classList.contains('tid');
    Object.assign(e.style, { top: b.top + 'px', height: b.height + 'px', width: b.width + 'px', left: (tid ? kant - b.width : innerWidth - kant) + 'px', translate: 'none' }); R.append(e); }
  const r = [...k.querySelectorAll('.row')][3]; r.style.background = 'rgba(255, 214, 10, 0.34)'; r.style.boxShadow = '0 0 0 2px rgba(255, 214, 10, 0.34), inset 0 0 0 1.6px #1e1a15'; r.style.borderRadius = '3px';
  return JSON.stringify([b.left, b.top, b.width, b.height].map(Math.round)); })()`));
await sov(500); await c.b(`eg-C-${m}.png`); console.log(fel(c)); c.stang();
