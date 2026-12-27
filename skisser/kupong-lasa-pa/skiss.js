(() => {
  const r = document.querySelector('.rum'); const $ = (s) => document.querySelector(s);
  const D = window.__sk; let ner = [];
  const rekt = (e) => e.getBoundingClientRect();
  const satt = (e, o) => { const f = e.style.cssText; Object.assign(e.style, o); ner.push(() => { e.style.cssText = f; }); };
  const el = (kl, [x, y, w, h], html = '', o = {}) => { const e = document.createElement('div'); e.className = `sk ${kl}`; e.innerHTML = html; Object.assign(e.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, ...o }); r.append(e); ner.push(() => e.remove()); return e; };
  // kupongen i handen till en given ruta
  const flytta = (x, y, w) => { const h = $('#rum-handen'); const b0 = rekt(h); satt(h, { scale: String(w / b0.width) }); let tx = 0; let ty = 0; h.style.translate = '0px 0px'; const b1 = rekt(h); h.style.translate = '100px 100px'; const b2 = rekt(h); const q = (b2.left - b1.left) / 100 || 1; tx = (x - b1.left) / q; ty = (y - b1.top) / q; h.style.translate = `${tx}px ${ty}px`; return rekt(h); };
  const term = `<div class="rum-regn framme">${D.term}</div>`;
  const tidn = (ruta, o) => { const e = el('sk-blad', ruta, `<div class="hg">${D.tidn}</div>`, o); RumTidning.passa(e.firstChild, ruta[2], 3000); return e; };
  const dator = (ruta, ff, o) => { const e = el('sk-pc', ruta, `<div class="ror">${term}</div>`, o); e.style.setProperty('--ff', `${ff}px`); return e; };
  const utskrift = (ruta, ff, o, x) => { const e = el('sk-ut', ruta, term + (x ? '<span class="sk-x">×</span>' : ''), o); e.style.setProperty('--ff', `${ff}px`); return e; };
  const X = '<svg viewBox="0 0 40 19" preserveAspectRatio="none"><path d="M6.7 2Q21 9 33 17"/><path d="M33 2Q21 10 7 17"/></svg>';
  const skriv = getComputedStyle($('#rum-handen .pp-tm')).fontFamily;
  const lapp = (ruta, fs) => el('sk-lapp', ruta, `<b>4</b><span style="font: 400 ${fs}px/1.25 ${skriv.replace(/"/g, "'")}">Leeds United<br>Ipswich Town</span><i><u>1${X}</u><u>X${X}</u><u>2</u></i>`);
  window.__forslag = (v, tel) => {
    for (const f of ner.reverse()) f(); ner = [];
    if (!v) return '';
    const h = rekt($('#rum-handen')); const W = innerWidth; const H = innerHeight; if (/2/.test(v)) satt($('#rum-hand'), { zIndex: 70 });
    const rad = $('#rum-hand'); const sk = $('#rum-skyltar');
    if (v === 'a' && !tel) {
      const m = 28; const w = h.left - 2 * m;
      tidn([m, h.top, w, h.height]);
      const s = rekt(sk); const y = s.bottom + 18;
      dator([h.right + m, y, w, h.bottom - y], Math.min((w - 40) / 17.9, (h.bottom - y - 41) / (14 * 1.12 + 0.95)));
    }
    if ((v === 'a' || v === 'a2') && tel) {
      const w = 352; const x = v === 'a' ? 30 : 392; const y = 206;
      const k = flytta(x, y, w); const hh = k.height;
      if (v === 'a') { tidn([x - w - 10, y, w, hh]); dator([x + w + 10, y, w, hh], 17); } else tidn([30, y, w, hh]);
    }
    if (v === 'b' && !tel) {
      const vis = (ruta, mask) => el('', ruta, '', { backgroundImage: 'url(/__skiss/rum-dat.png)', backgroundSize: `${W}px ${H}px`, backgroundPosition: `-${ruta[0]}px -${ruta[1]}px`, zIndex: 5, ...mask });
      vis([1072, 340, 146, 116], { clipPath: 'polygon(24.2% 17.5%, 27% 16.5%, 70% 17%, 81% 19.5%, 81.3% 65%, 79% 66.5%, 79% 83%, 41% 83%, 40.5% 85.5%, 35% 85.5%, 21% 83.5%, 4.2% 77%, 4.4% 74.5%, 12% 73%, 25.5% 73.5%, 25.5% 62%, 24.2% 60%)' });
      vis([1206, 556, 246, 166], { clipPath: 'polygon(8% 6%, 85% 1%, 96% 100%, 7% 100%)' });
    }
    if (v === 'b' && tel) {
      const s = rekt(sk); satt(sk, { scale: '0.86', translate: '0 6px' });
      const m = el('rh-pa-hg', [8, 74, 66, 92], $('#rum-helgarderat').innerHTML, { overflow: 'hidden', transform: 'rotate(-4deg)', boxShadow: '0 8px 18px rgba(0,0,0,.7)' }); m.style.setProperty('--z', '0.66');
      el('', [324, 92, 102, 81], '', { backgroundImage: 'url(/__skiss/pc-raa.png)', backgroundSize: '100% 100%', clipPath: 'polygon(24.2% 17.5%, 27% 16.5%, 70% 17%, 81% 19.5%, 81.3% 65%, 79% 66.5%, 79% 83%, 41% 83%, 40.5% 85.5%, 35% 85.5%, 21% 83.5%, 4.2% 77%, 4.4% 74.5%, 12% 73%, 25.5% 73.5%, 25.5% 62%, 24.2% 60%)' });
    }
    if (v === 'b2') {
      satt(sk, { visibility: 'hidden' }); satt($('#rum-handen'), { visibility: 'hidden' });
      el('', [0, 0, W, H], '', { background: '#0b0906' });
      dator([0, 0, W, 690], 21.4, { borderRadius: '0 0 12px 12px', padding: '10px' });
      lapp([12, 700, W - 24, 74], 15); satt(rad, { zIndex: 70 });
      const hela = rad.querySelector('[data-hela]'); const ti = rad.querySelector('[data-tillbaka]'); const t0 = ti.textContent; ti.textContent = 'Kupongen'; satt(hela, { visibility: 'hidden' }); ner.push(() => { ti.textContent = t0; });
    }
    if (v === 'c' || v === 'c2') {
      const upp = tel ? 34 : 38; let k = h;
      if (tel) k = flytta((W - 366) / 2, 192 + upp, 366); else k = flytta(h.left + 18, h.top + upp - 18, h.width - 36);
      const z = getComputedStyle($('#rum-handen')).zIndex;
      const o = (g, u) => ({ transform: `rotate(${g}deg)`, transformOrigin: u, zIndex: 0 });
      const halv = k.width * 0.55;
      const mal = $('#rum-handen').parentElement; 
      if (v === 'c') {
        const a = tidn([k.left + 8, k.top - upp, k.width - 40, upp + 40], o(-0.9, '50% 100%')); a.querySelector('.hg-folio span').style.visibility = 'hidden';
        const b = utskrift([k.left + halv, k.top - upp - 2, k.width - halv - 4, upp + 40], tel ? 15.5 : 19, o(1.3, '50% 100%'));
        b.querySelector('.reg-topp').innerHTML = '<div class="tr"><span class="v">LEEDS – IPSWICH</span></div>'; b.querySelector('.reg-rull').remove();
        a.style.clipPath = b.style.clipPath = `inset(-20px -20px ${40 - 2}px -20px)`;
      } else {
        const a = tidn([k.left + 8, k.top - upp, k.width - 40, upp + 40], o(-0.9, '50% 100%'));
        utskrift([k.left + 2, k.top - 2, k.width, k.height], (k.width - 42) / 17, { transform: 'rotate(-0.5deg)' }, true);
      }
    }
    if (v === 'd') {
      const t = rekt($('#rum-handen .row.vald .tal')); const re = rekt($('#rum-handen .remsa')); const n = rekt($('#rum-handen .row.vald .pp-nr')); const bx = rekt([...document.querySelectorAll('#rum-handen .row.vald .box')].pop());
      const l = n.left; const b = bx.right - l; const y = t.bottom + 6; const ho = re.top - y - 7; const w = (b - 14) / 2;
      const a = el('sk-klipp', [l, y, w, ho], '<div class="t">Fred har brutit ut i Leeds</div><span class="sk-tejp" style="left:-13px;top:-3px;transform:rotate(-38deg)"></span><span class="sk-tejp" style="right:-13px;top:-3px;transform:rotate(36deg)"></span>', { transform: 'rotate(-1.1deg)' }); a.style.setProperty('--ks', tel ? '16px' : '18px');
      const c = el('sk-klipp', [l + w + 14, y, w, ho], '<div class="d">LEEDS    FVVVF  52\nIPSWICH  FOFFO  45</div>', { transform: 'rotate(0.8deg)' }); c.style.setProperty('--kd', `${Math.min(22, (w - 34) / (18 * 0.4))}px`);
      return JSON.stringify([l, y, w, ho]);
    }
    if (v === 'd2') { const e = tidn([h.left + 3, h.top + 4, h.width - 4, h.height - 4], { transform: 'rotate(-0.6deg)' }); e.insertAdjacentHTML('beforeend', '<span class="sk-x" style="right:16px;top:44px">×</span>'); }
    return 'ok';
  };
})();
