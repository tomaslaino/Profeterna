'use strict';

// ---------- kupongen ----------
//
// Gängets kupong för omgången: utvalda matcher med ett tecken var (1, X, 2
// eller en gardering som 1X). Kupongerna ligger som filer i data/kuponger/ i
// repot och läses av bygget till data/kuponger.json (src/coupons.js). Här
// rättas de mot matches.json och – medan matcherna pågår – mot
// liveställningen från ESPN:s öppna API, som hämtas direkt i webbläsaren varje
// minut. Tecknet gäller ställningen efter 90 minuter, som prognosen.
//
// En ny kupong görs under Kupong → Ny kupong och sparas med en commit på
// GitHub: sidan öppnar GitHub med filen ifylld. Tills bygget publicerat den
// visas den i den här webbläsaren, märkt "väntar på GitHub".
//
// Läses efter app.js och använder dess hjälpare ($, esc, state, getJSON,
// fmt, fTime, fDay, dayKey, cap, compOf).

const KP = {
  data: null, // data/kuponger.json
  live: new Map(), // matchid → { state, name, detail, score }
  liveAt: null,
  liveError: false,
  timer: null,
  wasLive: false,
  view: null, // { mode: 'show', id } | { mode: 'new', edit } | { mode: 'saved', ... }
  draft: null,
  q: '',
  comp: 'all',
  allDays: false, // Ny kupong: alla PICK_DAYS dagar, inte bara närmaste omgången
  flash: null, // en rad överst i kupongvyn nästa gång den ritas (t.ex. "sparad")
};
const SIGNS = ['1', 'X', '2'];
const LIVE_EVERY_MS = 60000;
const PICK_DAYS = 14;
// Så lång får en anteckning om en match vara (samma gräns som src/coupons.js).
const NOTE_MAX = 140;
const KP_PENDING = 'profeterna.kupong.osparad';
// ESPN:s ligakoder, om meta.json byggts före kupongen (annars därifrån).
const ESPN_CODE = { pl: 'eng.1', ch: 'eng.2', l1: 'eng.3', l2: 'eng.4', fac: 'eng.fa', lc: 'eng.league_cup' };
// Matcher som inte spelas, i spelprogrammet eller i liveställningen (samma
// som worker/kupong.mjs och src/history.js). De räknas inte på kupongen.
const OFF = /POSTPONED|CANCEL|ABANDON|SUSPEND/;
const offLabel = (s) => (/CANCEL/.test(s) ? 'inställd' : /ABANDON|SUSPEND/.test(s) ? 'avbruten' : 'uppskjuten');

const kpNum = (x) => x.toLocaleString('sv-SE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fDayNum = fmt({ day: 'numeric' });
const fMonth = fmt({ month: 'short' });
const fWeekdayTime = fmt({ weekday: 'short', hour: '2-digit', minute: '2-digit' });

// localStorage kan saknas eller kasta (privat läge) – då finns bara inget utkast.
function kpLoad(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}
function kpStore(key, v) {
  try { if (v == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch { /* inget */ }
}

// ---------- data ----------

function whenMatches() {
  if (state.all || state.matchesForsokt) return Promise.resolve();
  return new Promise((res) => document.addEventListener('matches-loaded', res, { once: true }));
}

// Anrop som kommer medan filen hämtas väntar på samma hämtning (rummet och
// tv:n frågar samtidigt när sidan startar).
async function loadCoupons() {
  if (KP.data) return KP.data;
  if (!KP.laddar) {
    KP.laddar = getJSON('data/kuponger.json')
      .catch(() => ({ coupons: [], errors: [], repo: null, branch: 'main', dir: 'data/kuponger' }))
      .then((d) => { KP.data = d; KP.laddar = null; return d; });
  }
  return KP.laddar;
}

let kpIndex = { src: null, map: new Map() };
function matchById(id) {
  if (kpIndex.src !== state.all) {
    kpIndex = { src: state.all, map: new Map((state.all ? state.all.matches : []).map((m) => [m.id, m])) };
  }
  return kpIndex.map.get(id) || null;
}

// Kuponger som sparats (eller tagits bort, removed) här men ännu inte
// publicerats av bygget, per id, med versionerna (sha) som de ersätter
// (older: den som ändringen utgick från, den som bygget visade då och de som
// tidigare osparade ersatte). Efter tre dygn antas de aldrig ha committats
// och glöms.
function pendingCoupons() {
  const all = kpLoad(KP_PENDING) || {};
  const keep = {};
  for (const [id, p] of Object.entries(all)) {
    if (p && (p.coupon || p.removed) && Date.now() - new Date(p.savedAt).getTime() < 3 * 86400000) keep[id] = p;
  }
  if (Object.keys(keep).length !== Object.keys(all).length) kpStore(KP_PENDING, keep);
  return keep;
}
function setPending(coupon, base, removed = false) {
  const all = pendingCoupons();
  const pub = KP.data ? KP.data.coupons.find((c) => c.id === coupon.id) : null;
  const older = [...new Set([base, pub && pub.sha, ...((all[coupon.id] && all[coupon.id].older) || [])].filter(Boolean))];
  kpStore(KP_PENDING, { ...all, [coupon.id]: { savedAt: new Date().toISOString(), ...(removed ? { removed: true } : { coupon }), older } });
}
// Någon annan i gänget sparade den just (samtal.js, gängets kupong i realtid):
// den visas här också tills bygget har publicerat den. → om något ändrades.
function addPendingFrom(coupon, older) {
  const all = pendingCoupons();
  const had = all[coupon.id];
  const pub = KP.data ? KP.data.coupons.find((c) => c.id === coupon.id) : null;
  if ((had && had.coupon && had.coupon.sha === coupon.sha) || (pub && (pub.sha === coupon.sha || !(older || []).includes(pub.sha)))) return false;
  kpStore(KP_PENDING, { ...all, [coupon.id]: { savedAt: new Date().toISOString(), coupon, older: older || [] } });
  return true;
}
function clearPending(id) {
  const all = pendingCoupons();
  delete all[id];
  kpStore(KP_PENDING, all);
}

const signature = (c) => c.matches.map((x) => `${x.id}:${x.sign}:${x.note || ''}`).sort().join(',');

// Den osparade ersätter den publicerade bara så länge bygget visar en äldre
// version. Visar bygget den – eller en senare, som någon annan sparat –
// gäller den publicerade. En borttagen döljs så länge bygget visar en version
// som togs bort.
function allCoupons() {
  const list = (KP.data ? KP.data.coupons : []).slice();
  for (const [id, { coupon, removed, older }] of Object.entries(pendingCoupons())) {
    const i = list.findIndex((c) => c.id === id);
    if (removed) {
      if (i >= 0 && (older || []).includes(list[i].sha)) list.splice(i, 1);
      else if (i >= 0) clearPending(id);
      continue;
    }
    const p = { ...coupon, pending: true };
    if (i < 0) { list.push(p); continue; }
    const pub = list[i];
    if (signature(pub) === signature(p) || (p.sha && pub.sha === p.sha) || !(older || []).includes(pub.sha)) clearPending(p.id);
    else list[i] = p;
  }
  return list;
}

// ---------- kupongernas nummer ----------

// Kupongerna heter Kupong 1, Kupong 2 … i den ordning de spelas (första
// avsparken). Omgången som gänget tippar (samtal.js) har sitt nummer redan
// innan gängets kupong ur den finns: de har matcher gemensamma och räknas som
// en. ids = matcherna på kupongen eller i omgången → numret.
function couponNumber(ids) {
  const kick = (id) => { const m = matchById(String(id)); return m ? Date.parse(m.kickoff) : NaN; };
  const groups = [];
  const add = (list, made) => {
    const set = new Set(list.map(String));
    if (!set.size) return;
    // Utan matcherna i spelprogrammet: när kupongen gjordes.
    const kicks = [...set].map(kick).filter(Number.isFinite);
    const g = { set, first: kicks.length ? Math.min(...kicks) : made || Infinity };
    for (const o of groups.filter((x) => [...x.set].some((id) => set.has(id)))) {
      for (const id of o.set) g.set.add(id);
      g.first = Math.min(g.first, o.first);
      groups.splice(groups.indexOf(o), 1);
    }
    groups.push(g);
  };
  for (const c of allCoupons()) add(c.matches.map((x) => x.id), Date.parse(c.created) || null);
  if (hasSamtal()) add(Samtal.ids());
  groups.sort((a, b) => a.first - b.first);
  const want = ids.map(String);
  const i = groups.findIndex((g) => want.some((id) => g.set.has(id)));
  if (i >= 0) return i + 1;
  const kicks = want.map(kick).filter(Number.isFinite);
  const first = kicks.length ? Math.min(...kicks) : Infinity;
  return groups.filter((g) => g.first < first).length + 1;
}

// Rubriken: Kupong 1 och omgångens namn bredvid, som en bikommentar i
// kursiv. href gör numret till en länk, hint är vad namnet syftar på (när man
// pekar på det) och nameCls namnets egna klasser (sm-namn, fram i samtal.js).
function couponTitle(n, name, { tag = 'h2', cls = 'page-title', href = '', hint = '', nameCls = '' } = {}) {
  const nr = `Kupong ${n}`;
  return `<${tag} class="${[cls, 'kp-titel'].filter(Boolean).join(' ')}">${href ? `<a href="${esc(href)}">${nr}</a>` : nr}` +
    (name ? ` <span class="kp-bi${nameCls ? ` ${nameCls}` : ''}"${hint ? ` title="${esc(hint)}"` : ''}>${esc(name)}</span>` : '') +
    `</${tag}>`;
}

// En kupong som tjänsten svarat med (filens format) → sidans format.
function fromStored(k) {
  if (!k || !Array.isArray(k.matcher)) return null;
  const sign = (s) => { const t = String(s || '').toUpperCase(); return SIGNS.filter((x) => t.includes(x)).join(''); };
  const matches = k.matcher.filter((r) => r && r.id != null && sign(r.tecken))
    .map((r) => ({ id: String(r.id), sign: sign(r.tecken), label: r.match ? String(r.match) : null, ...(r.kommentar ? { note: String(r.kommentar) } : {}) }));
  return matches.length ? { id: String(k.id), name: k.namn || null, created: k.skapad || null, sha: k.sha || null, ...(k.spel === 'Stryktipset' || k.spel === 'Europatipset' ? { spel: k.spel } : {}), matches } : null;
}

// ---------- rättning ----------

const signIdx = (s) => (s.home > s.away ? 0 : s.home === s.away ? 1 : 2);

function gradeRow(x, now) {
  const m = matchById(x.id);
  const r = { id: x.id, sign: x.sign, label: x.label, note: x.note || null, m, state: 'missing', res: null, hit: null, score: null, clock: null, p: null, pr: null, tip: null, kick: null };
  if (!m) return r;
  r.kick = new Date(m.kickoff).getTime();
  // Prognosen före avspark ur journalen om den finns, annars sajtens prognos.
  const pr = m.j && m.j.p ? m.j.p : m.f ? m.f.p : null;
  if (pr) {
    r.pr = pr;
    r.p = x.sign.split('').reduce((a, s) => a + pr[SIGNS.indexOf(s)], 0);
    r.tip = pr.indexOf(Math.max(...pr));
  }
  const L = KP.live.get(m.id);
  // Uppskjuten, inställd eller avbruten – enligt bygget, eller enligt
  // liveställningen innan nästa bygge vet om det (ESPN ger dem läget "post",
  // som en slutspelad match).
  const off = OFF.test(m.status || '') ? m.status : !m.completed && L && OFF.test(L.name || '') ? L.name : null;
  if (off) {
    r.state = 'off';
    r.off = offLabel(off);
  } else if (m.completed) {
    r.state = 'final';
    r.score = m.score;
    const s90 = m.score90 || (/STATUS_(FULL_TIME|FINAL)$/.test(m.status) ? m.score : null);
    r.res = s90 ? signIdx(s90) : null;
    if (m.status === 'STATUS_FINAL_AET') r.extra = 'e.fl.';
    if (m.shootout) r.extra = `str. ${m.shootout.home}–${m.shootout.away}`;
  } else if (L && (L.state === 'in' || L.state === 'post')) {
    r.state = L.state === 'in' ? 'live' : 'final';
    r.score = L.score;
    r.clock = L.state === 'in' ? L.detail : null;
    // Förlängning och straffar: ställningen efter 90 minuter kommer med
    // nästa bygge (målminuterna), inte ur liveställningen. ESPN säger ibland
    // bara "pågår" – då avgör matchminuten (90'+3' är ordinarie tid).
    const minute = Number((/^(\d+)'/.exec(L.detail || '') || [])[1]);
    const regular = L.state === 'in'
      ? /^STATUS_(FIRST_HALF|HALFTIME|SECOND_HALF|END_PERIOD)$/.test(L.name) || (L.name === 'STATUS_IN_PROGRESS' && minute <= 90)
      : /STATUS_(FULL_TIME|FINAL)$/.test(L.name);
    r.res = regular ? signIdx(L.score) : null;
  } else if (r.kick <= now) {
    r.state = 'started';
  } else {
    r.state = 'upcoming';
  }
  // Slutspelad – också när spoilerskyddet döljer resultatet: att matchen är
  // slut avslöjar inget.
  r.over = r.state === 'final';
  // Spoilerskyddet: startad match utan ställning och utan rättning.
  if (r.state !== 'upcoming' && r.state !== 'off' && isHidden(m)) {
    return { ...r, state: 'hidden', score: null, res: null, clock: null, extra: null };
  }
  if (r.res != null) r.hit = x.sign.includes(SIGNS[r.res]);
  return r;
}

// Raderna efter avsparken – eller, på en kupong för Stryktipset (c.spel), i
// dess ordning.
function gradeCoupon(c, now = Date.now()) {
  const rows = c.matches.map((x) => gradeRow(x, now));
  if (!c.spel) rows.sort((a, b) => (a.kick || 0) - (b.kick || 0));
  const kicks = rows.map((r) => r.kick).filter((k) => k != null);
  const counted = rows.filter((r) => r.state !== 'off' && r.state !== 'missing');
  const is = (st, hit) => counted.filter((r) => r.state === st && (hit === undefined || r.hit === hit)).length;
  const g = {
    rows,
    n: counted.length,
    ok: is('final', true),
    no: is('final', false),
    live: is('live'),
    liveOk: is('live', true),
    left: is('upcoming') + is('started'),
    hidden: is('hidden'),
    modelOk: counted.filter((r) => r.state === 'final' && r.res != null && r.tip === r.res).length,
    first: kicks.length ? Math.min(...kicks) : null,
    last: kicks.length ? Math.max(...kicks) : null,
  };
  g.max = g.n - g.no;
  g.done = counted.every((r) => r.over);
  // Väntat antal rätt: klara matcher räknas som de gick, resten med
  // modellens sannolikhet för vårt tecken före avspark.
  g.expected = counted.reduce((a, r) => a + (r.state === 'final' && r.hit != null ? (r.hit ? 1 : 0) : (r.p || 0) / 100), 0);
  g.started = counted.some((r) => r.state !== 'upcoming');
  return g;
}

// Omgångens kupong (förstasidan och Kupong → Omgången): gängets kupong ur
// omgången som alla tippade (samtal.js) tills den är färdigspelad, annars den
// som pågår, annars nästa, annars den som spelades färdigt senast.
function currentCoupon(now = Date.now()) {
  const made = hasSamtal() ? Samtal.made() : null;
  if (made && !gradeCoupon(made, now).done) return made;
  const graded = allCoupons().map((c) => ({ c, g: gradeCoupon(c, now) })).filter((x) => x.g.first);
  const running = graded.filter((x) => x.g.started && !x.g.done).sort((a, b) => b.g.first - a.g.first);
  if (running.length) return running[0].c;
  const next = graded.filter((x) => !x.g.started).sort((a, b) => a.g.first - b.g.first);
  if (next.length) return next[0].c;
  const last = graded.filter((x) => x.g.done).sort((a, b) => b.g.last - a.g.last);
  return last.length ? last[0].c : null;
}

// ---------- liveställningen ----------

function espnCode(comp) {
  const c = state.meta && state.meta.competitions.find((x) => x.id === comp);
  return (c && c.espn) || ESPN_CODE[comp] || null;
}

// Matcher på kupongerna – och i omgången som gänget tippar (samtal.js), också
// innan gängets kupong finns – som pågår enligt spelprogrammet men inte är
// klara i matches.json.
function liveNeeded(now = Date.now()) {
  const ids = new Set(allCoupons().flatMap((c) => c.matches.map((x) => x.id)));
  if (window.Samtal) for (const id of Samtal.ids()) ids.add(id);
  const out = [];
  for (const id of ids) {
    const m = matchById(id);
    if (!m || m.completed || OFF.test(m.status || '')) continue;
    const t = new Date(m.kickoff).getTime();
    if (t <= now + 2 * 60000 && t >= now - 5 * 3600000) out.push(m);
  }
  return out;
}

async function fetchLive(matches) {
  const keys = new Set();
  for (const m of matches) {
    const code = espnCode(m.comp);
    if (code) keys.add(`${code}|${m.kickoff.slice(0, 10).replace(/-/g, '')}`);
  }
  let failed = false;
  await Promise.all([...keys].map(async (k) => {
    const [code, date] = k.split('|');
    try {
      const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${date}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      for (const e of d.events || []) {
        const c = e.competitions && e.competitions[0];
        if (!c) continue;
        const h = c.competitors.find((t) => t.homeAway === 'home');
        const a = c.competitors.find((t) => t.homeAway === 'away');
        const st = c.status.type;
        KP.live.set(String(e.id), {
          state: st.state, name: st.name, detail: st.shortDetail || c.status.displayClock,
          score: { home: Number(h.score), away: Number(a.score) },
        });
      }
    } catch {
      failed = true;
    }
  }));
  KP.liveError = failed;
  KP.liveAt = new Date().toISOString();
}

// Varje minut: hämta liveställningen om någon kupongmatch pågår och rita om
// (en gång till när den sista slutat). En död källa ger bara ingen
// liveställning – sidan fortsätter som vanligt.
async function liveTick() {
  clearTimeout(KP.timer);
  try {
    const need = liveNeeded();
    if (need.length && !document.hidden) await fetchLive(need);
    // tobaksaffären: kupongen på pulten och i handen (levande i rum.js)
    if ((need.length || KP.wasLive) && window.Rum && Rum.redraw) Rum.redraw();
    KP.wasLive = need.length > 0;
  } finally {
    KP.timer = setTimeout(liveTick, LIVE_EVERY_MS);
  }
}

// ---------- gemensamma bitar ----------

function dateRange(a, b) {
  if (!a) return '';
  const A = new Date(a);
  const B = new Date(b || a);
  const mon = (d) => fMonth.format(d).replace('.', '');
  if (dayKey.format(A) === dayKey.format(B)) return `${fDayNum.format(A)} ${mon(A)}`;
  if (mon(A) === mon(B)) return `${fDayNum.format(A)}–${fDayNum.format(B)} ${mon(B)}`;
  return `${fDayNum.format(A)} ${mon(A)} – ${fDayNum.format(B)} ${mon(B)}`;
}

function rowClass(r) {
  if (r.state === 'hidden') return 'hid';
  if (r.state === 'final') return r.hit === true ? 'ok' : r.hit === false ? 'no' : 'unk';
  if (r.state === 'live') return r.hit === true ? 'live ok' : r.hit === false ? 'live no' : 'live';
  if (r.state === 'off' || r.state === 'missing') return 'off';
  return 'wait';
}

function teamsOf(r) {
  return r.m ? `${r.m.home} – ${r.m.away}` : r.label || `match ${r.id}`;
}

function scoreText(r) {
  return r.score ? `${r.score.home}–${r.score.away}` : '';
}

// ---------- kupongvyn ----------

// Ny kupong börjar med att någon väljer omgångens matcher, som var och en
// sedan fyller i för sig inför samtalet (samtal.js). Utan samtalstjänsten
// görs gängets kupong direkt.
const hasSamtal = () => Boolean(window.Samtal && KP.data && KP.data.samtal);

// ---------- förstasidan ----------

function liveLine(g) {
  if (!KP.liveAt && !g.live) return '<p class="legend kp-src">Efter 90 minuter</p>';
  return '<p class="legend kp-src">Efter 90 minuter · ' +
    (KP.liveError ? '<span class="note">ESPN svarar inte – ställningen kan vara gammal</span>'
      : `aktuell ställning från ESPN, ${esc(fTime.format(new Date(KP.liveAt)))}`) + '</p>';
}

// ---------- ny kupong ----------

// base = versionen (sha) av kupongen som en ändring utgår från. Tjänsten
// sparar bara över den versionen, så att ingen skriver över någon annans
// ändring utan att veta om den. En kupong för Stryktipset (spel) behåller
// sin ordning (order: matchernas id), också för matcher som läggs till.
function newDraft(editId) {
  const d = { edit: editId, name: '', picks: {}, notes: {}, locked: [], base: null };
  if (!editId) return d;
  const c = allCoupons().find((x) => x.id === editId);
  if (!c) return d;
  d.name = c.name || '';
  d.created = c.created;
  d.base = c.sha || null;
  // Ur omgången som alla tippade (samtal.js) står de i omgångens ordning,
  // så att en match som tas bort och läggs till igen får tillbaka sitt nummer.
  if (c.spel) {
    d.spel = c.spel;
    d.order = [...new Set([...(window.Samtal && Samtal.covers(c) ? Samtal.ids() : []), ...c.matches.map((x) => x.id)])];
  }
  for (const x of c.matches) {
    d.picks[x.id] = x.sign;
    if (x.note) d.notes[x.id] = x.note;
  }
  settleDraft(d);
  return d;
}

// Matchen går att fylla i på gängets kupong: till efterAvspark minuter efter
// avsparken (config/kupong.js, 30), så att kupongen kan föras in också när
// den spelades hos Svenska Spel i sista stund. Var och ens egna tips i
// omgången stänger vid avsparken (isOpen). Tjänsten har samma gräns.
const fillable = (m, now) => Boolean(m && !m.completed && !OFF.test(m.status || '') &&
  new Date(m.kickoff).getTime() + ((KP.data && KP.data.efterAvspark) || 0) * 60000 > now);

// Låsta matcher (fillable) går inte att ändra. På en kupong som ändras ligger
// de kvar som de stod (locked) – också om de valts bort eller fått ett annat
// tecken i utkastet innan de låstes – och på en ny kupong tas de bort.
// Körs varje gång listan ritas och när kupongen sparas, så att en match som
// låses medan man väljer inte följer med. Tjänsten kontrollerar detsamma.
function settleDraft(d, now = Date.now()) {
  const pub = d.edit ? allCoupons().find((c) => c.id === d.edit) : null;
  const was = new Map((pub ? pub.matches : []).map((x) => [x.id, x]));
  const out = { dropped: 0, reverted: 0 };
  for (const [id, sign] of Object.entries(d.picks)) {
    if (fillable(matchById(id), now)) continue;
    delete d.picks[id];
    delete d.notes[id];
    if (!was.has(id)) out.dropped++;
    else if (was.get(id).sign !== sign) out.reverted++;
  }
  d.locked = [...was.values()].filter((x) => !fillable(matchById(x.id), now));
  return out;
}

// Gemener utan accenter, så att "malmo" hittar "Malmö" och "wolves" inte
// behöver stora bokstäver.
const fold = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Ordningen på kupongen: Stryktipsets (d.order) på en kupong för
// Stryktipset – matcher som lagts till efteråt sist – annars avsparken.
// kick(x) → avsparken som text.
function draftSort(d, list, kick) {
  const at = new Map((d.spel && d.order ? d.order : []).map((id, i) => [id, i]));
  const pos = (x) => (at.has(x.id) ? at.get(x.id) : Infinity);
  return list.slice().sort((a, b) => pos(a) - pos(b) || kick(a).localeCompare(kick(b)));
}

function draftMatches(d = KP.draft) {
  return Object.entries(d.picks)
    .map(([id, sign]) => ({ id, sign, note: ((d.notes || {})[id] || '').trim().slice(0, NOTE_MAX), m: matchById(id) }))
    .filter((x) => x.m);
}

// Utkastet → det som sparas: filen, raderna och kupongen som sidan visar
// den. En ny kupong får första lediga id från datumet för första matchen.
// null om ingen match är vald. Används också av samtalsunderlaget, som
// sparar gängets kupong direkt (samtal.js).
function couponCtx(d) {
  const sel = draftMatches(d).filter((x) => x.sign);
  if (!sel.length && !d.locked.length) return null;
  let id = d.edit;
  if (!id) {
    const first = sel.map((x) => x.m.kickoff).sort()[0];
    const base = fmt({ year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(first));
    const taken = new Set(allCoupons().map((c) => c.id));
    id = base;
    for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
  }
  const name = (d.name || '').trim();
  const kick = (r) => { const m = matchById(r.id); return m ? m.kickoff : ''; };
  const rows = draftSort(d, [
    ...d.locked.map((x) => ({ id: x.id, match: x.label || teamsOf({ m: matchById(x.id), id: x.id }), tecken: x.sign, ...(x.note ? { kommentar: x.note } : {}) })),
    ...sel.map((x) => ({ id: x.id, match: `${x.m.home} – ${x.m.away}`, tecken: x.sign, ...(x.note ? { kommentar: x.note } : {}) })),
  ], kick);
  const kicks = rows.map(kick).filter(Boolean).sort();
  const file = {
    ...(name ? { namn: name } : {}),
    ...(d.spel ? { spel: d.spel } : {}),
    skapad: d.created || new Date().toISOString(),
    ...(d.edit ? { 'ändrad': new Date().toISOString() } : {}),
    matcher: rows,
  };
  return {
    id, edit: d.edit, base: d.base || null, name, rows, file,
    range: dateRange(kicks[0] || null, kicks[kicks.length - 1] || null),
    coupon: { id, name: name || null, created: file.skapad, ...(d.spel ? { spel: d.spel } : {}), matches: rows.map((r) => ({ id: r.id, sign: r.tecken, label: r.match, ...(r.kommentar ? { note: r.kommentar } : {}) })) },
  };
}

// Skickar kupongen till tjänsten. Tillbaka:
//   {ok, coupon, commit}        sparad – och visas här tills bygget publicerat den
//   {other, changed | taken}    någon annan hann före: changed = kupongen har
//                               ändrats sedan versionen ändringen utgick från,
//                               taken = en kupong som sidan inte kände till har
//                               sparats för samma dag. other visas här tills
//                               bygget publicerat den, och sparas inte över
//                               utan att man sett den.
//   {error, offline}            tjänsten kan inte spara just nu (inte påslaget,
//                               GitHub svarar inte, ingen kontakt) – GitHub-vägen
//                               finns kvar; utan offline: kupongen har fel e.d.
async function postCoupon(ctx) {
  let res = null;
  let body = {};
  try {
    res = await fetch(KP.data.save, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        andra: ctx.edit || null,
        ...(ctx.edit ? { bas: ctx.base } : {}),
        ...(ctx.anyway ? { 'ändå': true } : {}),
        kupong: { id: ctx.id, namn: ctx.name, skapad: ctx.file.skapad, ...(ctx.file.spel ? { spel: ctx.file.spel } : {}), matcher: ctx.rows },
      }),
    });
    body = await res.json().catch(() => ({}));
  } catch {
    res = null;
  }
  if (res && res.ok && body.ok) {
    const coupon = { ...ctx.coupon, id: body.id || ctx.id, created: body.skapad || ctx.coupon.created, sha: body.sha || null };
    setPending(coupon, ctx.edit ? ctx.base : null);
    if (window.Samtal) Samtal.sparadKupong(coupon, (pendingCoupons()[coupon.id] || {}).older || []);
    return { ok: true, coupon, commit: body.commit || null };
  }
  const other = res && res.status === 409 ? fromStored(body.kupong) : null;
  if (other && body.changed) {
    setPending(other, ctx.base);
    return { other, changed: true, error: body.error };
  }
  if (other && body.taken) {
    setPending(other, null);
    return { other, taken: true, error: body.error };
  }
  if (res && [400, 409].includes(res.status)) return { error: body.error || 'Det gick inte att spara.' };
  return { offline: true, error: (body && body.error) || 'Ingen kontakt med servern.' };
}

// ---------- start ----------

(async function initCoupons() {
  await Promise.all([whenMatches(), loadCoupons()]);
  liveTick();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) liveTick(); });
})();
