// node rita.mjs dat|tel [0ABC] [lagen,analys,elvor] – bilder till $PROV
import fs from 'node:fs'; import path from 'node:path';
const PROV = process.env.PROV || '/private/tmp/claude-503/s/150307328613/scratchpad/prov';
const { oppna, sov } = await import(path.join(PROV, 'cdp.mjs'));
const HERE = path.dirname(new URL(import.meta.url).pathname);
const [, , m, vilka = '0ABC', flikar = 'lagen,elvor'] = process.argv;
const c = await oppna({ ...{ dat: { W: 1440, H: 830, D: 2 }, tel: { W: 412, H: 860, D: 2, mobil: true } }[m], tid: 58000 });
await c.ga('/');
await c.vantaPa(`!!(window.Samtal && Samtal.pult && window.RumMatchblad && document.querySelector('#rum-kupong .row'))`, 30000);
await sov(1500); await c.ev(`Samtal.pult.vem('DL')`); await sov(300);
for (let i = 0; i < 4 && !(await c.ev(`!!document.querySelector('#rum-handen .row')`)); i++) {
  for (const type of ['keyDown', 'keyUp']) await c.send('Input.dispatchKeyEvent', { type, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, ...(type === 'keyDown' ? { text: 'k' } : {}) });
  await sov(2200);
}
await c.ev(`document.querySelector('#rum-handen .row[data-id="401879194"] button[data-lagen]').click()`); await sov(1500);
await c.ev(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(fs.readFileSync(`${HERE}/skiss.css`, 'utf8'))}; document.head.append(s); window.MT = { odds: [2.63, 4, 2.55], fav: [37, 24, 38], folket: [35, 29, 36], kort: ['Aston Villa', 'Liverpool'], nar: 'ons 21:15' }; })()`);
await c.ev(fs.readFileSync(`${HERE}/skiss.js`, 'utf8'));
for (const f of flikar.split(',')) {
  await c.ev(`(() => { const b = document.querySelector('.rum-blad [data-flik="${f}"]'); if (b.getAttribute('aria-selected') !== 'true') b.click(); })()`); await sov(f === 'elvor' ? 3000 : 900);
  for (const v of vilka) { await c.ev(`mtSkiss('${v}')`); await sov(150); await c.bild(`${PROV}/${m}-${v}-${f}.png`); }
}
console.log(m, 'klar'); c.stang();
