import fs from 'node:fs';
import { start, sov, HERE } from './gem.mjs'; import { fel } from './lage.mjs';
const m = process.argv[2]; const M = { tel: { W: 412, H: 860, D: 2, mobil: true }, dat: { W: 1500, H: 722, D: 2 } }[m];
const c = await start({ ...M, tid: 75000, kupong: false });
await c.ev(`Samtal.pult.vem('DL')`); await sov(500);
for (const type of ['keyDown', 'keyUp']) await c.send('Input.dispatchKeyEvent', { type, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, ...(type === 'keyDown' ? { text: 'k' } : {}) });
await sov(2600);
for (const [r, s] of [[0, '2'], [1, '1'], [2, '1'], [2, 'X'], [3, '1'], [3, 'X']]) { await c.ev(`[...document.querySelectorAll('#rum-handen .row')][${r}].querySelector('[data-s="${s}"]').click()`); await sov(120); }
await sov(3600);
const css = fs.readFileSync(`${HERE}/hj.css`, 'utf8'); const P = fs.readFileSync(`${HERE}/paneler-${m}.json`, 'utf8');
await c.ev(`(() => {
  const st = document.createElement('style'); st.textContent = ${JSON.stringify(css)}; document.head.append(st);
  const k = document.getElementById('rum-handen'); const smal = innerWidth < 600; const kant = smal ? 20 : 56; const Rm = document.querySelector('.rum'); const kb = k.getBoundingClientRect();
  const T = {}; for (const h of ${P}) { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; e.classList.remove('utom'); e.hidden = false; e.style.translate = 'none'; const n = e.classList.contains('tid') ? 'tid' : 'dat'; T[n] = e; e.style.visibility = 'visible'; Rm.append(e); }
  k.style.transition = 'none'; const w = parseFloat(T.dat.style.width), ph = parseFloat(T.dat.style.height); const mitt = smal ? 8 : (innerWidth - w) / 2;
  const topp = smal ? kb.top + (kb.height - ph) / 2 : 84;
  for (const e of Object.values(T)) e.style.top = topp + 'px';
  const x = '<svg class="hj-x" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M10 13C34 37 64 65 90 88"/><path d="M89 12C65 37 35 64 11 88"/></svg>';
  const val = [1, 1, 0], sig = ['1', 'X', '2'], nm = ['Leeds', 'Oavgjort', 'Ipswich'];
  const a = document.createElement('div'); a.className = 'hj-tid'; a.innerHTML = sig.map((s, j) => '<div><span><i>' + s + '</i>' + (val[j] ? x : '') + '</span>' + nm[j] + '</div>').join(''); T.tid.append(a);
  const b = document.createElement('div'); b.className = 'hj-dat'; b.innerHTML = sig.map((s, j) => '<div' + (val[j] ? ' class="pa"' : '') + '>' + s + '<br>' + nm[j].toUpperCase() + '</div>').join(''); T.dat.querySelector('.reg-term').append(b);
  const ord = document.getElementById('rum-hand'); const ord0 = ord.innerHTML; const ordS = ord.style.cssText;
  const rad = [...k.querySelectorAll('.row')][3];
  const h2 = (T.tid.querySelector('h2') || {}).textContent; const ing = [...T.tid.querySelectorAll('.hg-ark p')].map((p) => p.textContent.trim()).filter((t) => t.length > 60)[0];
  window.TXT = [...T.tid.querySelectorAll('.hg-ark')][0].innerText;
  const font = getComputedStyle(T.dat.querySelector('.reg-term')).fontFamily;
  const rader = [...T.dat.querySelectorAll('.reg-rull .tr')].filter((e) => e.offsetHeight).map((e) => e.innerText.replace(/\\n/g, '')).map((r) => (/DE TIO|I LIGAN/.test(r) ? ' '.repeat(Math.max(0, Math.floor((38 - r.trim().length) / 2))) + r.trim() : r.replace(/\\s+$/, '')));
  window.hj = (v) => {
    document.querySelectorAll('.hj-lapp').forEach((e) => e.remove()); rad.style.cssText = ''; ord.innerHTML = ord0; ord.style.cssText = ordS; k.style.scale = ''; k.style.opacity = ''; k.style.translate = '';
    const [f, n] = v; const las = f === 'A';
    T.tid.style.display = T.dat.style.display = las ? '' : 'none';
    if (las) {
      const vid = n === 't' ? 'tid' : 'dat', an = n === 't' ? 'dat' : 'tid';
      T[vid].classList.add('framme'); T[an].classList.remove('framme'); T[an].style.display = 'none';
      T[vid].style.left = (smal ? (n === 't' ? 8 : 30) : mitt) + 'px';
      const q = k.getBoundingClientRect(); const mal = n === 't' ? innerWidth - kant : kant - q.width; const sk = q.width / k.offsetWidth;
      const tr = (px) => { k.style.translate = px + 'px 0'; }; tr(100); const fakt = (k.getBoundingClientRect().left - q.left) / 100; tr((mal - q.left) / fakt); k.style.opacity = smal ? '0.68' : '0.42';
      const p = T[vid].getBoundingClientRect(); ord.style.left = (smal ? 12 : p.left) + 'px'; ord.style.width = (smal ? innerWidth - 24 : p.width) + 'px'; ord.style.top = (p.bottom + 20) + 'px';
      ord.querySelector('.hoger').innerHTML = '<button type="button" class="guld">Nästa</button>';
    } else {
      rad.style.background = 'rgba(255, 214, 10, 0.34)'; rad.style.boxShadow = '0 0 0 2px rgba(255, 214, 10, 0.34), inset 0 0 0 1.6px #1e1a15';
      const l = document.createElement('div'); l.className = 'hj-lapp';
      const fl = '<div class="hj-flik"><span' + (n === 't' ? ' class="pa"' : '') + '>Helgarderat</span><span' + (n === 'd' ? ' class="pa"' : '') + '>Datorn</span></div>';
      if (n === 't') l.innerHTML = '<div class="hj-klipp"><h3>' + h2 + '</h3><p>' + ing + '</p></div>';
      else l.innerHTML = '<div class="hj-ut"><pre style="font: ' + (smal ? '15.5px/22px' : '15.5px/17px') + ' ' + font.replace(/"/g, "'") + '">' + rader.slice(0, 11).join('\\n') + '</pre></div>';
      l.insertAdjacentHTML('beforeend', fl.replace('hj-flik', 'hj-flik')); l.style.top = (rad.offsetTop + rad.offsetHeight + 5) + 'px'; k.append(l);
    }
  };
})()`);
for (const v of (process.argv[3] || 'At,Ad,Bt,Bd').split(',')) { await c.ev(`hj('${v}')`); await sov(700); await c.b(`hj-${v}-${m}.png`); }
console.log(m, fel(c)); c.stang();
