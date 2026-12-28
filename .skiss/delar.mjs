// Skissernas delar: kvällens kurva, vågen och skotten, ur posten i utvardering.json.
import uc from '/Users/tomaslaino/Kod/Profeterna/.claude/worktrees/utvardering-djup/config/utvardering.js';
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const SLAG = uc.slag; export const DOM = uc.domar;
export const KORT = { 'Ipswich Town': 'Ipswich', 'Cardiff City': 'Cardiff', 'Lincoln City': 'Lincoln', 'West Bromwich Albion': 'West Brom', 'Stoke City': 'Stoke' };
const kort = (n) => KORT[n] || n.replace(/ (City|Town|United|Rovers|North End|Hotspur|Athletic|County)$/, '').replace('AFC ', '').replace(' & Hove Albion', '');
export const lag = (m) => m.match.split(' – ').map(kort);
const slump = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

// Kvällen: trappan med rätt just nu, dragen med penna. hojd i px.
export function kvallen(o, { b = 626, h = 120, missar = o.missar } = {}) {
  const st = o.forlopp.steg; const n = o.tecken.n; const slut = st.at(-1)[0] + 12;
  const topp = 26; const bas = h - 20;
  const x = (t) => 14 + (t / slut) * (b - 60); const y = (v) => bas - (v / n) * (bas - topp);
  let d = `M${x(0)},${y(0)}`; let f = 0; let i = 0;
  const per = []; for (const s of st) { const p = per.at(-1); if (p && p[0] === s[0]) { p[1] = s[1]; p[2].push(s); } else per.push([s[0], s[1], [s]]); }
  for (const [t, v] of per) { const j = () => (slump(i++) - 0.5) * 0.9; d += ` L${(x(t) + j()).toFixed(1)},${(y(f) + j()).toFixed(1)} L${(x(t) + j()).toFixed(1)},${(y(v) + j()).toFixed(1)}`; f = v; }
  d += ` L${x(slut)},${y(f)}`;
  const start = Date.parse(o.forlopp.start); const tim = []; for (let t = 0; t <= slut; t += 60) tim.push([t, new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', hour: 'numeric' }).format(new Date(start + t * 60000))]);
  const sist = missar.map((m) => { const s = st.filter((z) => z[2] === m.id && (z[3] < 0 || z[4] === 0)).at(-1); return s && { m, t: s[0], v: s[1], f: s[3] < 0 }; }).filter((z) => z && z.f);
  const max = per.reduce((a, c) => (c[1] > a[1] ? c : a));
  const mark = sist.map(({ m, t }) => { const p = per.find((z) => z[0] === t); const fore = per[per.indexOf(p) - 1]; const yy = y(Math.max(p[1], fore ? fore[1] : 0)) - 11; return `<circle cx="${x(t)}" cy="${yy}" r="8.5" class="uk-r"/><text x="${x(t)}" y="${yy + 4}" class="uk-n">${m.nr}</text>`; }).join('');
  return `<svg class="uk" viewBox="0 0 ${b} ${h}" width="100%"><g class="uk-l">${tim.map(([t]) => `<path d="M${x(t)},${bas}v4"/>`).join('')}<path d="M${x(0)},${bas}H${x(slut)}"/></g>${tim.map(([t, k]) => `<text x="${x(t)}" y="${bas + 15}" class="uk-t">${k}</text>`).join('')}` +
    `<path d="${d}" class="uk-p"/>${mark}<text x="${x(max[0]) + 5}" y="${y(max[1]) - 6}" class="uk-m">${max[1]}</text><text x="${x(slut) + 9}" y="${y(f) + 7}" class="uk-s">${f}</text></svg>`;
}

// Vågen: tecknen på var sin sida om mittlinjen, och balken som lutar åt det lag de väger tyngst för.
export function vagen(m, { rader = 7 } = {}) {
  const [H, B] = lag(m); const valda = new Set(m.tecken.map((t) => t.slag));
  // Ringen bara åt det håll matchen gick: vinnarens sida, och vid oavgjort laget som vi inte trodde på.
  const [mh, mb] = m.resultat.split(/[–-]/).map(Number);
  const hall = mh > mb ? 'h' : mh < mb ? 'b' : m.gang === '2' ? 'h' : m.gang === '1' ? 'b' : '';
  const ring = (v) => valda.has(v[0]) && (v[1] === 'x' || !hall || v[1] === hall);
  const unika = (l) => { const sett = new Set(); return l.filter((v) => !sett.has(v[0]) && sett.add(v[0])); };
  const sida = (s) => { const l = unika(m.vag.filter((v) => v[1] === s).sort((a, b) => b[2] - a[2])); const med = l.filter((z, i) => i < rader || ring(z)); while (med.length > rader) { const i = med.findLastIndex((z) => !ring(z)); if (i < 0) break; med.splice(i, 1); } return med; };
  const [h, b] = [sida('h'), sida('b')]; const kr = unika(m.vag.filter((v) => v[1] === 'x' && ring(v)));
  const sum = (s) => m.vag.filter((v) => v[1] === s).reduce((a, v) => a + v[2], 0);
  const lut = Math.max(-5, Math.min(5, ((sum('b') - sum('h')) / (sum('b') + sum('h'))) * 16)) * 0.55;
  const cell = (v, s) => (v ? `<span class="uv-c ${s}"><i class="${ring(v) ? 'v' : ''}">${esc(SLAG[v[0]] || v[0])}</i><b style="width:${(v[2] / 3) * 100}%"></b></span>` : `<span class="uv-c ${s}"></span>`);
  return `<span class="uv"><span class="uv-h"><em>${esc(H)}</em><em>${esc(B)}</em></span><span class="uv-b"><i style="transform:rotate(${lut.toFixed(2)}deg)"></i><svg viewBox="0 0 16 13" width="16" height="13"><path d="M8,0L15,13H1Z"/></svg></span>` +
    `<span class="uv-g">${Array.from({ length: Math.max(h.length, b.length) }, (_, i) => cell(h[i], 'h') + cell(b[i], 'b')).join('')}</span>${kr.map((v) => `<span class="uv-x"><i class="v">${esc(SLAG[v[0]])}</i></span>`).join('')}</span>`;
}

// Skotten: hemmalaget uppåt, bortalaget nedåt, långa streck för lägen inne i straffområdet och en punkt för mål.
export function skotten(m, { b = 626, h = 64 } = {}) {
  if (!m.skott) return ''; const [H, B] = lag(m); const v = 74; const x = (t) => v + (t / 90) * (b - v - 14) + (t > 45 ? 6 : 0); const y = h / 2;
  const s = m.skott.map(([t, l, mal, nara], i) => { const r = l === 'h' ? -1 : 1; const xx = x(t) + (slump(i) - 0.5) * 2; const L = nara ? 17 : 8; return mal ? `<path d="M${xx},${y + r * 2}V${y + r * 17}" class="us-g"/><circle cx="${xx}" cy="${y + r * 21}" r="5"/>` : `<path d="M${xx},${y + r * 2}V${y + r * L}"/>`; }).join('');
  return `<svg class="us" viewBox="0 0 ${b} ${h}" width="100%"><path class="us-l" d="M${v},${y}H${x(45)}M${x(45.01)},${y}H${x(90)}"/>${s}<text x="0" y="${y - 7}">${esc(H)}</text><text x="0" y="${y + 15}">${esc(B)}</text></svg>`;
}
