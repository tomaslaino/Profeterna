// mtSkiss('0'|'A'|'B'|'C', tecken): ritar förslaget i matchbladet som är framme
window.mtSkiss = (v, pa = '1X') => {
  const el = document.querySelector('.rum-blad');
  el.querySelectorAll('.mt').forEach((e) => e.remove());
  el.classList.remove('va', 'vb', 'vc', 'utanodds');
  const lagen = el.querySelector('.rb-sida').dataset.sida === 'lagen';
  if (v === '0') return;
  const T = window.MT; const smal = Boolean(el.closest('.smal'));
  const D = [['M6 2.6Q20 9 34 16.6', 'M33.4 2.4Q19 10 7 16.4'], ['M7 3.2Q21 8.6 33 16', 'M32 2.2Q21 10.6 6.4 17'], ['M6.6 2.4Q19 10 33.6 16.4', 'M33 3Q20 9 7.4 16.8']];
  const x = (i) => `<svg class="k" viewBox="0 0 40 19" preserveAspectRatio="none">${D[i].map((d) => `<path d="${d}"/>`).join('')}</svg>`;
  const S = ['1', 'X', '2'];
  const ruta = (i, inne, kryssIRutan = true) => { const on = pa.includes(S[i]); return `<button class="${on ? 'pa' : ''}"><i>${S[i]}${on && kryssIRutan ? x(i) : ''}</i>${inne}${on && !kryssIRutan ? x(i) : ''}</button>`; };
  const odds = T.odds.map((o) => o.toFixed(2).replace('.', ','));
  const rad = (ord, tal) => `<span class="o">${ord}</span>${tal.map((t) => `<span class="t">${t}</span>`).join('')}`;
  const pc = (a) => a.map((t) => `${Math.round(t)} %`);
  const st = (a) => `<span class="st">${a.map((t) => `<span style="flex:${t} 1 0">${Math.round(t)} %</span>`).join('')}</span>`;
  const d = document.createElement('div'); d.className = `mt ${v.toLowerCase()}`;
  if (v === 'A') {
    d.innerHTML = `<span class="o">Odds</span>${S.map((s, i) => ruta(i, `<b>${odds[i]}</b>`)).join('')}<span class="o">Favoritskap</span>${st(T.fav)}<span class="o">Svenska folket</span>${st(T.folket)}`;
    el.querySelector('.rb-flikar').after(d);
  } else if (v === 'B') {
    d.innerHTML = `<span class="rubr"></span>${S.map((s, i) => ruta(i, '', false)).join('')}${rad('Odds', odds)}${rad('Favoritskap', pc(T.fav))}${rad('Svenska folket', pc(T.folket))}`;
    el.querySelector('.rb-sida').after(d);
  } else {
    const sk = [...el.querySelectorAll('.rl-t .skold')].map((e) => e.outerHTML); const namn = [T.kort[0], smal ? 'Oavgjort' : 'Oavgjort', T.kort[1]];
    d.innerHTML = `<span class="nar">${T.nar}</span>${S.map((s, i) => ruta(i, `<b>${i === 0 ? sk[0] || '' : ''}<span>${namn[i]}</span>${i === 2 ? sk[1] || '' : ''}</b>`)).join('')}${rad('Odds', odds)}${rad('Favoritskap', pc(T.fav))}${rad('Svenska folket', pc(T.folket))}`;
    el.querySelector('.rl-topp').after(d);
  }
  el.classList.add(`v${v.toLowerCase()}`); if (lagen) el.classList.add('utanodds');
};
