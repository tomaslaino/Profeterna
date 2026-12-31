// Kläderna i gymmet (rum-gym.js), som på 90-talet: var och en har fyra uppsättningar, och vilken det blir lottas när man
// kommer, aldrig samma som förra gången (GARDEROB i webbläsaren). Stilla (calm, frys) har alla den första.
// ?rum-klader=0–3 för bilder.
//
// De ska gå att skilja åt utan färg, på mönstret och snittet: vida byxor i zebra eller tiger och byggarlinne med
// magväska, cykelbyxor och konfetti, prasselbyxor med rand och knappar, tyngdlyftarens trikå, avklippta tröjor.
//
//   garderoben(lever) → { dl, dt, dj }
//
//   troja, kant, monster(M)   färgen, kanten och mönstret (M: penseln och måtten, rum-gym-tyg.js); arm: ärmarna
//   snitt: linne|bygg|trika|klippt (annars t-tröja); har: håret på bröstet; blank: trikåtyg
//   tryck, rygg               [text, storlek, höjd (0–1), färg, typsnitt, lutning]
//   byxa: { farg, monster(M), vid|lycra|blank }   vida, cykelbyxor eller prassel; slat: höften utan mönster
//   shorts, tights            lösa shorts, och långa tights under dem
//   strumpa: [längd, färg]    hopkorvad; sko: [skon, sulan, snörena]; vaska: [magväskan, remmen]; balte: lyftbältet

const HJALTE = '"Alfa Slab One"'; const ANTON = 'Anton';
const VIT = ['#f1eee6', '#e4e0d5', '#ffffff'];
const zebra = (a, b, fro) => ({ farg: a, monster: (M) => M.djur([a, b], { tat: 6.6, vass: 0.5, fro }), vid: true });
const tiger = (a, b, fro) => ({ farg: a, monster: (M) => M.djur([a, b], { tat: 8, vass: 0.42, fro, smal: 0.5 }), vid: true });
// en rand längs utsidan av benet (mitten av duken), i lager utifrån och in: [bredd i del av varvet, färg]
const rand = (M, ...lager) => { for (const [b, f] of lager) { M.g.fillStyle = f; M.g.fillRect(M.W * (0.5 - b / 2), 0, M.W * b, M.H); } };
const cykel = (farg, ...lager) => ({ farg, monster: (M) => rand(M, ...lager), lycra: true, slat: true });
const prassel = (farg, ...lager) => ({ farg, monster: (M) => rand(M, ...lager), blank: true, slat: true });
// tryckknapparna, hela vägen ner i randen
const knappar = (b, farg) => ({ ...b, monster: (M) => { b.monster(M); const { g, W, H, u } = M; for (let y = 7 * u; y < H; y += 8.5 * u) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(W / 2, y + 0.5 * u, 1.9 * u, 0, 7); g.fill(); g.fillStyle = farg; g.beginPath(); g.arc(W / 2, y, 1.7 * u, 0, 7); g.fill(); } } });
// ett fält mellan två linjer [grader, höjd], speglat på andra sidan
const falt = ({ g, X, Y }, farg, p) => { g.fillStyle = farg; for (const s of [-1, 1]) { g.beginPath(); p.forEach(([a, h], i) => g[i ? 'lineTo' : 'moveTo'](X(s * a), Y(h))); g.closePath(); g.fill(); } };
// Ett snett fält mellan höjderna a och b: från höften upp till axeln fram, och ner igen över ryggen, så att det går ihop mitt bak
const snett = (M, farg, a, b, lut = 0.24) => { const v = (h) => [[-180, h], [-90, h - lut / 2], [90, h + lut / 2], [180, h]]; yta(M, farg, [...v(a), ...v(b).reverse()]); };
const yta = ({ g, X, Y }, farg, p) => { g.fillStyle = farg; g.beginPath(); p.forEach(([a, h], i) => g[i ? 'lineTo' : 'moveTo'](X(a), Y(h))); g.closePath(); g.fill(); };
// skivstången i trycket, med böjd stång
const stang = ({ g, X, Y, u }, h, farg, b = 34) => { g.strokeStyle = g.fillStyle = farg; g.lineWidth = 1.5 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(-b), Y(h - 0.03)); g.quadraticCurveTo(X(0), Y(h + 0.05), X(b), Y(h - 0.03)); g.stroke(); for (const s of [-1, 1]) for (const [x, r] of [[0.7, 6], [0.82, 4.6]]) { g.save(); g.translate(X(s * b * x), Y(h - 0.012)); g.fillRect(-1.3 * u, -r * u, 2.6 * u, 2 * r * u); g.restore(); } };

const KLADER = {
  dl: [
    { snitt: 'bygg', troja: '#efeade', kant: '#8f2430', monster: (M) => stang(M, 0.5, '#8f2430', 30), tryck: [['TRETTON', 13, 0.34, '#8f2430']], rygg: [['AK', 15, 0.34, '#8f2430']], byxa: zebra('#efe9da', '#17181c', 11), vaska: ['#8f2430', '#1c1d21'], svett: '#efeade', sko: VIT },
    { snitt: 'trika', troja: '#1f3f94', kant: '#efeade', blank: true, monster: (M) => { falt(M, '#efeade', [[52, -0.1], [66, 0.5], [128, 0.5], [128, -0.1]]); falt(M, '#c4202e', [[60, -0.1], [73, 0.5], [118, 0.5], [118, -0.1]]); }, tryck: [['AKT', 12, 0.38, '#efeade']], byxa: cykel('#1f3f94', [0.5, '#efeade'], [0.36, '#c4202e']), balte: true, svett: '#efeade', strumpa: [18, '#ece8dc'] },
    { troja: '#f3eee2', kant: '#5b2a86', arm: '#5b2a86', monster: (M) => M.konfetti(['#f3eee2', '#e0287a', '#14a49a', '#5b2a86', '#f2b21c', '#1c1d21'], { fro: 19 }), byxa: cykel('#17181c', [0.3, '#e0287a'], [0.18, '#17181c'], [0.08, '#14a49a']), svett: '#5b2a86', strumpa: [22, '#ece8dc'], sko: VIT },
    { snitt: 'klippt', troja: '#a9a8a1', tryck: [['AK', 15, 0.6, '#26282d'], ['TRETTON', 15, 0.42, '#26282d']], byxa: prassel('#0e6d7a', [0.42, '#efeade'], [0.3, '#5b2a86']), svett: '#23262c', sko: VIT },
  ],
  dt: [
    { snitt: 'linne', troja: '#17181c', kant: '#f0487a', monster: (M) => M.konfetti(['#17181c', '#f0487a', '#23c3b2', '#f5d33a', '#f3eee2', '#8a4fd0'], { fro: 5 }), byxa: cykel('#f0487a', [0.34, '#17181c'], [0.12, '#f5d33a']), band: '#f0487a', svett: '#f5d33a', strumpa: [20, '#ece8dc'] },
    { snitt: 'klippt', troja: '#d9d3c1', tryck: [['TRETTON', 18, 0.5, '#26324f', ANTON, 0.18]], rygg: [['13', 34, 0.5, '#26324f', ANTON]], byxa: tiger('#1b2036', '#e9dfc6', 23), band: '#ece6d6', svett: '#ece6d6' },
    { troja: '#f1ede2', kant: '#26324f', monster: (M) => stang(M, 0.72, '#c8313a', 26), tryck: [['SM 1994', 15, 0.55, '#26324f'], ['TYNGDLYFTNING', 6.4, 0.42, '#c8313a']], rygg: [['FUNKTIONÄR', 12, 0.66, '#26324f']], shorts: '#c8313a', shortsKant: '#f1ede2', tights: '#1b2036', band: '#c8313a', svett: '#c8313a', strumpa: [16, '#ece8dc'] },
    { snitt: 'trika', troja: '#c8313a', kant: '#f1ede2', blank: true, monster: (M) => { snett(M, '#f1ede2', -0.4, 0.36, 0.5); snett(M, '#17181c', -0.4, 0.29, 0.5); }, byxa: cykel('#17181c', [0.14, '#f1ede2'], [0.07, '#c8313a']), balte: true, band: '#f1ede2', svett: '#f1ede2', strumpa: [24, '#ece8dc'] },
  ],
  dj: [
    { snitt: 'linne', troja: '#f1ede2', kant: '#1a4f96', monster: ({ g, X, H, W }) => { g.fillStyle = '#1a5cab'; for (let a = -165; a < 180; a += 30) g.fillRect(X(a) - W / 48, 0, W / 24, H); }, byxa: knappar(prassel('#1a4f96', [0.34, '#f1ede2'], [0.26, '#14376b']), '#f4f1e8'), har: '#2a1a11', svett: '#1a5cab', sko: VIT },
    { snitt: 'bygg', troja: '#17181c', kant: '#17181c', monster: (M) => stang(M, 0.52, '#f1ede2', 32), tryck: [['TRETTON', 14, 0.36, '#f1ede2']], rygg: [['13', 22, 0.36, '#f1ede2']], byxa: zebra('#efe9da', '#1a4f96', 41), vaska: ['#1c1d21', '#8b8c89'], har: '#2a1a11', svett: '#1a5cab', sko: VIT },
    { troja: '#1b2740', kant: '#14a49a', arm: '#14a49a', monster: (M) => { snett(M, '#f3eee2', 0.67, 1.4); snett(M, '#14a49a', 0.74, 1.4); snett(M, '#e0287a', 0.32, 0.41); }, shorts: '#17181c', shortsKant: '#e0287a', tights: '#14a49a', svett: '#e0287a', strumpa: [24, '#ece8dc'], sko: VIT },
    { snitt: 'trika', troja: '#f1ede2', kant: '#1a4f96', blank: true, monster: (M) => yta(M, '#1a5cab', [[0, -0.1], [0, 1.1], [180, 1.1], [180, -0.1]]), tryck: [['13', 22, 0.36, '#17181c']], byxa: { farg: '#1a5cab', lycra: true, slat: true }, balte: true, har: '#2a1a11', svett: '#e9e4d6', strumpa: [30, '#ece8dc'] },
  ],
};

const GARDEROB = 'gym-klader';
export function garderoben(lever) {
  const K = KLADER; const q = new URLSearchParams(location.search).get('rum-klader');
  let forra = {}; if (lever) try { forra = JSON.parse(localStorage.getItem(GARDEROB) || '{}') || {}; } catch { /* första gången */ }
  const nu = {};
  for (const k of Object.keys(K)) {
    const n = K[k].length; let i = Math.floor(Math.random() * n); if (i === forra[k]) i = (i + 1 + Math.floor(Math.random() * (n - 1))) % n;
    nu[k] = q != null ? Math.abs(Number(q) || 0) % n : lever ? i : 0;
  }
  if (lever && q == null) try { localStorage.setItem(GARDEROB, JSON.stringify(nu)); } catch { /* då kan det bli samma igen */ }
  return Object.fromEntries(Object.keys(K).map((k) => [k, fardig(K[k][nu[k]])]));
}
// Det som resten av gymmet frågar efter: bara armar (linne), långa byxor (lang), cykelbyxor (tajt), och hur långt låret når ut (tjock)
function fardig(x) {
  const b = x.byxa || {}; const lang = Boolean(b.vid || b.blank);
  return { ...x, linne: Boolean(x.snitt && x.snitt !== 'klippt'), lang, tajt: Boolean(b.lycra), tjock: b.vid ? 1.6 : lang ? 1.28 : b.lycra ? 1.4 : 1.56, D: lang ? { ben: 'lang', byxa: [b.farg, b.farg], ...(b.blank ? { prassel: true } : {}) } : {} };
}
