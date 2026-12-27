import fs from 'node:fs';
import path from 'node:path';
import { oppna, sov } from './cdp.mjs';
export const HERE = path.dirname(new URL(import.meta.url).pathname);
export const UT = path.join(HERE, '..', 'ut');
process.env.PORT = fs.readFileSync(path.join(HERE, 'testport'), 'utf8').trim();
export { sov };
export async function start({ W, H, D = 1, mobil = false, kupong = true, nr = 4, sokv = '/', tid = 170000 }) {
  const c = await oppna({ W, H, D, mobil, tid });
  await c.send('Network.enable');
  await c.send('Network.setBlockedURLs', { urls: ['*espn*', '*svenskaspel*', '*workers.dev*', '*jsdelivr.net/npm/hls*'] });
  if (mobil) await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('profeterna.rum.lagda', '2026-12-05-st4982'); } catch {}` });
  await c.ga(sokv);
  await c.vantaPa('Boolean(window.Rum && window.Samtal && Samtal.pult && Samtal.pult.gang && Samtal.pult.gang())', 70000);
  await sov(5500);
  c.klick = async (css) => {
    const r = await c.ev(`(() => { const e = document.querySelector(${JSON.stringify(css)}); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (!r) { console.log('SAKNAS', css); return; }
    for (const type of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type, x: r[0], y: r[1], button: 'left', clickCount: 1 });
  };
  if (kupong) {
    await c.ev(`Samtal.pult.vem('DL')`);
    let tog = false;
    for (let i = 0; i < 30 && !tog; i++) { tog = await c.ev('Boolean(window.Rum && Rum.taGang && Rum.taGang())'); if (!tog) await sov(500); }
    console.log('tog', tog);
    await c.vantaPa('Boolean(document.getElementById("rum-handen") && document.getElementById("rum-handen").classList.contains("en"))', 12000);
    await sov(2200);
    await c.klick(`#rum-handen .remsa button:nth-child(${nr})`);
    await sov(1200);
  }
  c.b = (n) => c.bild(path.join(UT, n));
  return c;
}
