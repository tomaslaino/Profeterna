window.egSkiss = (v) => {
  const k = document.getElementById('rum-handen');
  const id = '401879211';
  const rad = Folket.info({ namn: 'Stryktipset', nr: 4982 });
  const r = (rad && rad.rader && rad.rader[id]) || null;
  const row = k.querySelector('.row.vald');
  const folk = [...row.querySelectorAll('.box .tal')].map((t) => parseInt(t.textContent, 10) || 0);
  let odds = r && r.odds ? r.odds.map((x) => 1 / x) : null;
  if (odds) { const s = odds.reduce((a, b) => a + b); odds = odds.map((x) => Math.round((100 * x) / s)); }
  const f = r && r.folket ? r.folket.map(Math.round) : folk;
  const o = odds || folk;
  const img = [...document.querySelectorAll('.rum-sida.tid .hg-ark img')].slice(0, 2).map((i) => i.src);
  document.getElementById('rum-skyltar').style.display = 'none';
  document.querySelector('.rum').classList.add('egen');
  k.querySelectorAll('.eg').forEach((e) => e.remove());
  const x = (n) => `<svg class="eg-x" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${n ? 'M12 15C35 38 62 64 89 86' : 'M9 12C34 36 66 66 91 89'}"/><path d="${n ? 'M88 13C64 38 36 63 11 88' : 'M90 14C66 36 34 66 10 87'}"/></svg>`;
  const val = [1, 1, 0];
  const namn = ['Leeds United', 'Oavgjort', 'Ipswich Town'];
  const smal = document.querySelector('.rum').classList.contains('smal');
  const tips = ['2', '1', '1X', '1X', '', '', '', '', '', '', '', '', ''];
  const e = document.createElement('div');
  e.className = `eg eg-${v}`;
  const skold = (j) => (j === 1 ? `<span class="eg-par"><img src="${img[0]}"><img src="${img[1]}"></span>` : `<img src="${img[j ? 1 : 0]}">`);
  if (v === 'A') {
    e.innerHTML = `<div class="eg-rad">${['1', 'X', '2'].map((s, j) => `<div class="eg-sp"><div class="eg-ruta"><i>${s}</i>${skold(j)}${val[j] ? x(j) : ''}</div><b>${smal ? namn[j].split(' ')[0] : namn[j]}</b><em>${f[j]} %</em></div>`).join('')}</div>`;
  } else {
    const H = smal ? 118 : 150;
    e.innerHTML = `<div class="eg-namn">Leeds United${smal ? ' –<br>' : ' – '}Ipswich Town</div><div class="eg-rad">${['1', 'X', '2'].map((s, j) => `<div class="eg-sp"><div class="eg-st" style="height:${H + 18}px"><span class="od" style="height:${Math.max(3, (H * o[j]) / 80)}px"><u>${o[j]}</u></span><span class="fo" style="height:${Math.max(3, (H * f[j]) / 80)}px"><u>${f[j]}</u></span></div><div class="eg-ruta"><i>${s}</i>${val[j] ? x(j) : ''}</div></div>`).join('')}</div><div class="eg-ord"><span><s class="od"></s>Oddsen</span><span><s class="fo"></s>Folket</span></div>`;
  }
  k.append(e);
  // remsan: dina tecken i blyerts under numren
  [...k.querySelectorAll('.remsa button')].forEach((b, i) => { const t = b.querySelector('i'); if (t) t.remove(); let q = b.querySelector('q'); if (!q) { q = document.createElement('q'); b.append(q); } q.textContent = tips[i]; b.querySelectorAll('.rum-bock').forEach((z) => z.remove()); b.classList.remove('klar'); });
  const g = document.querySelector('#rum-hand .hoger'); g.innerHTML = '<button type="button" class="guld">Nästa</button>';
  return JSON.stringify({ o, f, img: img.map((s) => s.slice(-40)), h: k.offsetHeight, w: k.offsetWidth });
};
