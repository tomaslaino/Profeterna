'use strict';

// Omgångens kupong i tobaksaffären: var och en fyller i den för sig på pulten,
// och gängets kupong kryssas och klubbas där (Samtal.pult, rum.js). Pappersvyerna
// på den vanliga sidan (uppgörelsen, Välj matcher, Ny kupong, Ändra) togs bort
// 2026-11-28. Med gängets regel (config/kupong.js) räknar foten mot den, och
// gängets kupong sparas med postCoupon i kupong.js.
//
// Omgången heter Kupong 1, Kupong 2 … (couponNumber i kupong.js) och får
// ett namn av AI:n när matcherna är valda (data/omgangsnamn.json, skrivs av
// scripts/analyser/skriv.mjs) – samma för alla, och det följer med när gängets kupong
// sparas. Namnet står bredvid numret, som en bikommentar.
//
// Omgången och tipsen ligger i tjänsten profeterna-kupong (worker/samtal.mjs,
// GET/POST …/samtal; lokalt /api/samtal), som håller tipsen dolda. Den som
// har lämnat in ser de andras tips, på alla sina enheter. Vem man är sparas bara
// på enheten – och i tobaksaffären är ingen vald när sidan öppnas, förrän man
// klickar på sig själv (se me nedan). Gängets tecken under uppgörelsen och
// vilka matcher som är klubbade delas i realtid mellan alla som ser kupongen
// (se Gängets kupong i realtid nedan).
//
// Läses efter app.js och kupong.js och använder deras hjälpare (KP, SIGNS,
// matchById, gradeRow …). Tobaksaffären (rum.js) fyller i kupongen på pulten
// med Samtal.pult.

(function () {
  const SM = {
    data: undefined, // omgången som tjänsten visar den; null = ingen, undefined = inte hämtad
    forra: null, // omgången före den, när dess tips visas (GET: forra)
    error: null,
    timer: null,
    pick: null, // skapa kupongen / ändra matcherna: {ids: Set, spel}
    q: '',
    comp: 'all',
    allDays: false, // välj matcher: alla dagar, inte bara närmaste omgången
    draft: null, // dina tips: {id, vem, tecken, kommentarer, inne}
    edit: false, // draft är en ändring av dina inlämnade tips
    again: false, // Spara gängets kupong trots matcher utan tecken, regeln eller låsta matcher
    names: new Map(), // omgång och matcher → {namn, syftar} | null (inget namn) | 'loading'
    writing: {}, // din kommentar i efterhand som inte är sparad än: matchens id → texten
    under: null, // siffrorna under rutorna på gängets kupong: null = modellens odds, annars sorten i Folket
    failed: {}, // matchens id → varför kommentaren inte gick att spara
    sending: new Set(), // matcher vars kommentar sparas just nu
    lyft: null, // vems tips som lyfts fram på papperet (ett tryck på porträttet överst)
    nyBock: null, // den omtvistade match som just klubbades: bocken dras när papperet ritas om
    vald: undefined, // matchen ni pratar om i uppgörelsen, hos alla (pult.gang().vald, pult.valj); undefined = nästa omtvistade
    valdAv: null, // vem som tog fram den matchen (null = du, eller ingen)
    valdV: null, // den senaste matchen från tjänsten (omgång:valdV), så att den bara följs en gång
    rumVald: false, // du har sagt vem du är under besöket (bytVem): först då är du någon i tobaksaffären (me)
    iRum: false, // tobaksaffären frågar (Samtal.pult)
    egna: null, // det var och en har ändrat sig till i uppgörelsen: {id: omgången, val: {DL: {matchens id: tecken}}} (tecknet)
  };
  const VEM = 'profeterna.samtal.vem';
  const TIPS = 'profeterna.samtal.tips';
  const DECIDE = 'profeterna.samtal.beslut';
  const NAMN = 'profeterna.samtal.namn';

  const info = () => (KP.data && KP.data.samtal) || null;
  const gang = () => (info() ? info().gang : []);
  // Vem enheten minns: den som valdes senast, här, i tobaksaffären eller hos Hasse.
  const minne = () => {
    const v = kpLoad(VEM);
    return gang().some((g) => g.id === v) ? v : null;
  };
  // Vem du är: den enheten minns – utom i tobaksaffären (allt i Samtal.pult), där ingen är vald när sidan
  // öppnas. Där är du ingen förrän du har klickat på dig själv vid bordet (eller valt namnet på kupongen eller
  // hos Hasse, eller tagit kupongen i handen: minns) under besöket, och tills dess går det bara att titta: ingen kupong att fylla i, inga dolda tips
  // och inget Hasse vet om dig. Minnet avgör ändå vem du kan bli (kanByta, bytTill): har du lämnat in här kan
  // du välja dig själv igen, men ingen annan.
  const me = () => (SM.iRum && !SM.rumVald ? null : minne());
  // Var och en med sitt porträtt (bild i config/kupong.js) i en ring i sin
  // färg – alla heter D-något, så initialerna skiljer dåligt. Initialerna om
  // bilden saknas.
  const pnum = (id) => Math.max(0, gang().findIndex((g) => g.id === id));
  const rader = (signs) => signs.reduce((a, s) => a * Math.max(1, s.length), 1);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  // Gängets regel (config/kupong.js): så många spikar, halvgarderingar och
  // helgarderingar har en kupong – på Stryktipsets tretton 4, 5 och 4. Gäller
  // omgångar med lika många matcher som regeln. → {spik, halv, hel} | null.
  const regel = (s) => (s && info() ? Tippoang.regelFor(info().regel, s.matcher.length) : null);
  // [nyckel, antal tecken, ett, flera, etiketten i foten (gängets ord)]
  const SLAG = [['spik', 1, 'spik', 'spikar', 'Spikar'], ['halv', 2, 'halvgardering', 'halvgarderingar', 'Halvgard'],
    ['hel', 3, 'helgardering', 'helgarderingar', 'Helgard']];
  // Hur många spikar, halvgarderingar och helgarderingar tecknen i t
  // ({matchens id: tecken}) har.
  const slag = (s, t) => Tippoang.slag(s.matcher.map((x) => t[x.id]));
  const och = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} och ${xs[xs.length - 1]}` : xs[0]);
  const regelText = (r) => och(SLAG.map(([k, , one, many]) => plural(r[k], one, many)));
  // Det i t som bryter mot regeln: fler spikar eller garderingar än den
  // tillåter. Med alla matcher tippade är det samma sak som att inte ha
  // precis regelns, och medan några är tomma går resten fortfarande att
  // fylla i enligt den. → en mening, eller '' om t följer regeln.
  function brott(s, t) {
    const r = regel(s);
    if (!r) return '';
    const n = slag(s, t);
    const for_ = Tippoang.regelOver(r, s.matcher.map((x) => t[x.id]));
    const over = SLAG.filter(([k]) => for_.includes(k));
    return over.length ? `${och(over.map(([k, , one, many]) => plural(n[k], one, many)))} – regeln är ${regelText(r)}.` : '';
  }
  const kicks = (s) => s.matcher.map((x) => Date.parse(x.avspark)).filter(Number.isFinite);
  const over = (s) => Date.now() >= Math.max(...kicks(s));
  // Dina inlämnade tips för omgången, som de sparades här om du lämnade in
  // på den här enheten.
  const handedIn = (s) => {
    const d = kpLoad(TIPS);
    return s && d && d.id === s.id && d.vem && d.vem === minne() && d.inne ? d : null;
  };
  // Nyckeln från inlämningen skickas med om enheten har den: tjänsten
  // krävde den till 2026-10-22, och den driftsätts för hand.
  const oldKey = (s) => {
    const d = handedIn(s);
    return d && d.nyckel ? { nyckel: d.nyckel } : {};
  };
  const submitted = (s, v) => Boolean(s && v && s.gang.some((g) => g.id === v && g.inne));
  // Dina inlämnade tips, var du än lämnade in: från tjänsten, annars som de
  // sparades här.
  const mineIn = (s, v) => (s.tips && s.tips[v]) || handedIn(s);
  // Vem enheten är går att byta (till någon som inte har lämnat in) tills du
  // har lämnat in – och när enheten står på någon som lämnade in någon
  // annanstans: hens tips sparades inte här vid inlämningen. (Tjänstens tips
  // räknas inte: dem får enheten så fort den står på någon som har lämnat in.)
  const kanByta = (s) => !submitted(s, minne()) || !handedIn(s);
  // Vilka i gänget enheten kan bli: när allas tips visas vem som helst (det
  // finns inget dolt att se), annars de som inte har lämnat in, när kanByta –
  // och alltid den enheten minns (i tobaksaffären väljer du dig själv igen).
  const bytTill = (s) => s.gang.filter((g) => s.visas || g.id === minne() || (kanByta(s) && !g.inne)).map((g) => g.id);
  // Enheten blir id, och du har sagt vem du är (SM.rumVald). Stod den på någon
  // annan som har lämnat in glöms allas tips, som bara hen fick se (load),
  // tills tjänsten svarar igen – utom när de visas för alla.
  const bytVem = (s, id) => {
    if (s && !s.visas && id !== minne() && submitted(s, minne())) Object.assign(s, { tips: null, efter: null });
    kpStore(VEM, id);
    SM.rumVald = true;
    liveKoll();
  };
  // Dina inlämnade tips går att ändra tills matcherna startar, på vilken av
  // dina enheter som helst – på papperet, så länge det bara visar dina.
  const canEdit = (s) => {
    const v = me();
    return Boolean(submitted(s, v) && !over(s) && mineIn(s, v));
  };
  // Kommentarer i efterhand skriver du när allas tips visas – eller när du
  // har lämnat in och redan ser dem. → du, eller null.
  const writer = (s) => {
    const v = me();
    return v && s && s.tips && (s.visas || submitted(s, v)) ? v : null;
  };

  // ---------- tjänsten ----------

  // Anrop som kommer medan tjänsten svarar väntar på samma svar (rummet och
  // tv:n frågar samtidigt när sidan startar).
  let laddar = null;
  function load() {
    if (!laddar) laddar = ladda().finally(() => { laddar = null; });
    return laddar;
  }
  async function ladda() {
    try {
      const res = await fetch(`${info().endpoint}?t=${Date.now()}`, { cache: 'no-store' });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.ok) throw new Error(body.error || `HTTP ${res.status}`);
      SM.data = body.samtal || null;
      SM.forra = body.forra || null;
      SM.error = null;
    } catch (err) {
      SM.error = err.message || 'ingen kontakt';
      return;
    }
    // Har du lämnat in ser du de andras inlämnade tips.
    const v = me();
    if (SM.data && !SM.data.visas && submitted(SM.data, v)) {
      await send({ gor: 'se', id: SM.data.id, vem: v, ...oldKey(SM.data) });
    }
    liveKoll();
  }

  async function send(body) {
    let res = null;
    let out = {};
    try {
      res = await fetch(info().endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      out = await res.json().catch(() => ({}));
    } catch { /* ingen kontakt */ }
    if (res && res.ok && out.ok) {
      if ('samtal' in out) SM.data = out.samtal;
      liveKoll();
      return out;
    }
    // 409: omgången har bytts, du har redan lämnat in eller tipsen visas
    // redan – sidan visar läget.
    if (res && res.status === 409 && 'samtal' in out) SM.data = out.samtal;
    return { ...out, ok: false, status: res && res.status, error: out.error || 'Ingen kontakt med servern.' };
  }

  // ---------- omgångens namn ----------

  // Namnet hämtas en gång per omgång och matcher (ändras matcherna får
  // omgången ett nytt) och sparas på enheten. Det skrivs inom en kvart efter att
  // omgången har skapats – då står numret ensamt så länge.
  const nameKey = (s) => `${s.id}:${s.matcher.map((x) => x.id).sort().join(',')}`;
  function named(s) {
    const url = info() && info().namn;
    if (!s || !url) return null;
    const k = nameKey(s);
    if (!SM.names.has(k)) {
      // Ett namn som sparats på enheten visas direkt, men filen läses ändå
      // en gång per besök – omgången kan ha fått ett nytt namn.
      const saved = kpLoad(NAMN);
      SM.names.set(k, saved && saved.key === k && saved.namn ? saved : 'loading');
      fetchName(url, k);
    }
    const n = SM.names.get(k);
    return n && n !== 'loading' ? n : null;
  }

  async function fetchName(url, k) {
    const before = SM.names.get(k);
    let n = null;
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      const j = await res.json().catch(() => ({}));
      const hit = res.ok && Array.isArray(j.namn) ? j.namn.find((x) => x.key === k) : null;
      if (hit) n = { key: k, namn: hit.namn, syftar: hit.syftar || null };
    } catch { /* inget namn den här gången */ }
    // Utan svar står ett sparat namn kvar.
    if (!n) {
      if (before === 'loading') SM.names.set(k, null);
      return;
    }
    SM.names.set(k, n);
    kpStore(NAMN, n);
    if (before && before !== 'loading' && before.namn === n.namn && before.syftar === n.syftar) return;
    if (!SM.data || nameKey(SM.data) !== k) return;
    // Byt bara rubriken, så att inget annat på sidan ritas om.
    for (const el of document.querySelectorAll(`[data-sm-namn="${CSS.escape(k)}"]`)) el.outerHTML = nameBlock(SM.data, el.dataset.smDel, 'fram', el.dataset.smLabel);
  }

  const nameOf = (s) => { const n = named(s); return n ? n.namn : null; };

  // Rubriken Kupong 1 med omgångens namn bredvid, och vad namnet syftar på
  // när man pekar på det. kind: 'ruta' = förstasidans ruta (tiden kvar
  // ovanför), 'sida' = omgångens sida (datumen ovanför, eller label), 'rad' =
  // bara raden ovanför en annan rubrik. Tills namnet finns står numret ensamt.
  function nameBlock(s, kind, cls = '', label = '') {
    const n = named(s);
    const nr = couponNumber(s.matcher.map((x) => x.id));
    if (kind === 'rad') return `<p class="kp-eyebrow">Kupong ${nr}</p>`;
    const key = info() && info().namn ? ` data-sm-namn="${esc(nameKey(s))}" data-sm-del="${kind}"` : '';
    const opts = { hint: n && n.syftar ? n.syftar : '', nameCls: `sm-namn ${cls}`.trim() };
    if (kind === 'ruta') return `<div${key}>${countdown(s)}${couponTitle(nr, n && n.namn, { ...opts, href: '#kupong' })}</div>`;
    const k = kicks(s);
    const eyebrow = label || dateRange(Math.min(...k), Math.max(...k));
    return `<div${key}${label ? ` data-sm-label="${esc(label)}"` : ''}><p class="kp-eyebrow">${esc(eyebrow)}</p>${couponTitle(nr, n && n.namn, opts)}</div>`;
  }

  // Tiden kvar att lämna in (till första avsparken; klockslaget när man
  // pekar), eller att det är dags för uppgörelsen.
  function countdown(s) {
    const stop = Math.min(...kicks(s));
    const ms = stop - Date.now();
    if (s.visas || ms <= 0) return '<p class="kp-eyebrow">Dags för uppgörelsen</p>';
    return `<p class="kp-eyebrow sm-kvar${ms < HOUR ? ' snart' : ''}" title="${esc(`Senast ${fWeekdayTime.format(new Date(stop))}`)}"><span data-kvar="${stop}">${left(ms)}</span> kvar</p>`;
  }


  // ---------- omgången ----------

  // Stämpeln på papperet: vem omgången väntar på – du först – tills alla har
  // lämnat in, och då Alla inne. Den som inte hann lämna in står i raden över
  // papperet i stället. Vilka som är inne när man pekar. I telefonen bryts
  // den bara före namnen.
  const andList = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} och ${a[a.length - 1]}` : a[0] || '');
  function stamp(s) {
    const v = me();
    const ute = s.gang.filter((g) => !g.inne).sort((a, b) => (b.id === v) - (a.id === v));
    if (!ute.length) return '<span class="pp-stamp inne">Alla inne</span>';
    if (s.visas) return '';
    const inne = s.gang.filter((g) => g.inne).sort((a, b) => (b.id === v) - (a.id === v)).map((g) => (g.id === v ? 'du' : g.id));
    const who = ute.length === s.gang.length ? 'alla' : andList(ute.map((g) => (g.id === v ? 'dig' : g.id)));
    return `<span class="pp-stamp wait" title="${esc(inne.length ? `${cap(andList(inne))} har lämnat in` : 'Ingen har lämnat in än')}">Väntar&nbsp;på ${esc(who).replace(/ /g, '&nbsp;')}</span>`;
  }

  // Hur många matcher någon har tippat. Dina egna räknas ur kupongen på
  // enheten tills du lämnar in – live: också medan du fyller i eller ändrar
  // på papperet – de andras ur det de har sparat eller lämnat in.
  function tally(s, g, live = false) {
    const d = g.id !== me() ? null : live && SM.draft ? SM.draft : g.inne ? null : kpLoad(TIPS);
    if (d && d.id === s.id && d.vem === g.id && (live || !d.inne)) return s.matcher.filter((x) => d.tecken[x.id]).length;
    return g.tippat != null ? g.tippat : g.inne ? s.matcher.length : 0;
  }
  function lage(s, g, live = false) {
    const n = tally(s, g, live);
    const all = s.matcher.length;
    if (g.inne) return n < all ? `inne · ${n} av ${all} tippade` : 'inne';
    return s.visas ? 'lämnade inte in' : n ? `${n} av ${all} tippade` : 'fyller i';
  }

  // ---------- underlaget ----------

  // Någons tecken i en match i uppgörelsen: de inlämnade, eller det hen har ändrat sig till medan ni pratar
  // (den egna raden på gängets kupong, pult.mitt). Bara uppgörelsen följer med: de inlämnade tipsen – kupongen i
  // högen och det som räknas i Tipsligan – står kvar, och när matchen har startat gäller de här också.
  function tecknet(s, v, x, m, now) {
    const t = s.tips && s.tips[v];
    if (!t) return '';
    const e = SM.egna && SM.egna.id === s.id && SM.egna.val[v];
    return (e && x.id in e && Date.parse(m ? m.kickoff : x.avspark) > now ? e[x.id] : t.tecken[x.id]) || '';
  }

  // Per match: vem som tippat vad, hur många som har med varje tecken och
  // hur oeniga vi är (kind; hög på papperet).
  //   0 alla olika · 1 två mot en · 2 samma grund, olika säkerhet
  //   3 eniga mot modellen · 4 eniga · 5 bara en (eller ingen) har tippat
  // Med regeln följer förslaget till gängets tecken den (fit).
  function analyse(s) {
    const now = Date.now();
    const rows = s.matcher.map((x) => {
      const m = matchById(x.id);
      const t = {};
      for (const g of s.gang) {
        const sign = tecknet(s, g.id, x, m, now);
        if (sign) t[g.id] = sign;
      }
      const who = Object.keys(t);
      const n = who.length;
      const cov = SIGNS.map((sg) => who.filter((k) => t[k].includes(sg)));
      const most = Math.max(0, ...cov.map((c) => c.length));
      const pr = m && m.j && m.j.p ? m.j.p : m && m.f ? m.f.p : null;
      const fav = pr ? pr.indexOf(Math.max(...pr)) : null;
      const same = n > 0 && new Set(who.map((k) => t[k])).size === 1;
      const kind = n < 2 ? 5 : most === 1 ? 0 : most < n ? 1 : !same ? 2
        : fav != null && !t[who[0]].includes(SIGNS[fav]) ? 3 : 4;
      // Förslaget till gängets tecken utan regel: det som fler än hälften
      // har med. Där alla tippat olika får uppgörelsen avgöra.
      const proposal = kind === 0 ? '' : SIGNS.filter((sg, i) => cov[i].length * 2 > n).join('');
      const notes = who.map((k) => ({ k, text: (s.tips[k].kommentarer || {})[x.id] })).filter((o) => o.text);
      const g = gradeRow({ id: x.id, sign: '1X2' }, now);
      // open: gängets tecken går att fylla i (till en stund efter avspark)
      return { x, m, t, n, cov, pr, fav, kind, proposal, notes, g, open: fillable(m, now) };
    });
    const r = regel(s);
    if (r) fit(rows, r);
    // ute: förslaget lämnar ett tecken som någon av oss har med utanför.
    // strid: matchen är omtvistad och går att fylla i – vi har inget tecken
    // gemensamt, förslaget lämnar den tom eller lämnar någons tecken utanför
    // (till exempel en spik där två har helgarderat). Samma på papperet och i
    // rummet (Samtal.pult.gang).
    for (const row of rows) {
      row.ute = Object.values(row.t).some((t) => [...t].some((sg) => !row.proposal.includes(sg)));
      row.strid = row.open && row.n >= 2 && (row.kind <= 1 || !row.proposal || (row.kind === 2 && row.ute));
    }
    return rows;
  }

  // Hur överens vi är i en match, ur allas tips – finare än högarna (kind), som nästan alltid hamnar i
  // "samma grund" när alla garderar. Fem steg, och en rad om vad som skiljer:
  //   0 helt överens (samma tecken) · 1 nästan överens (ett tecken skiljer) · 2 en sticker ut (alla andra
  //   har samma, en skiljer mer än ett tecken) · 3 spretigt (olika, men något tecken har alla med) ·
  //   4 helt oense (inget tecken har alla med)
  // → {n, ord, text} eller null när färre än två har tippat. (gang().grad, kupongen i handen i rum.js)
  const GRAD = ['Helt överens', 'Nästan överens', 'En sticker ut', 'Spretigt', 'Helt oense'];
  const TECKNET = { 1: 'ettan', X: 'krysset', 2: 'tvåan' };
  function grad(s, r) {
    const ids = s.gang.map((g) => g.id).filter((id) => r.t[id]);
    if (ids.length < 2) return null;
    // någon har suddat hela sin rad i uppgörelsen (mitt) och inte satt något nytt än
    const tom = SM.egna && SM.egna.id === s.id && s.gang.find((g) => !r.t[g.id] && (SM.egna.val[g.id] || {})[r.x.id] === '');
    if (tom) return { n: 3, ord: GRAD[3], text: `${Tippoang.kallas(tom)} har inte bestämt sig.` };
    const rad = Object.fromEntries(ids.map((v) => [v, SIGNS.filter((sg) => r.t[v].includes(sg)).join('')]));
    const alla = SIGNS.filter((sg, j) => r.cov[j].length === ids.length);
    const olika = new Set(Object.values(rad)).size;
    const skiljer = r.cov.filter((c) => c.length > 0 && c.length < ids.length).length;
    // den som ensam skiljer sig från de andra, när de andra har samma (två som har tippat: den som har fler tecken)
    const ensam = olika !== 2 ? null
      : ids.length === 2 ? ids.slice().sort((a, b) => rad[b].length - rad[a].length)[0]
        : ids.find((v) => ids.filter((x) => rad[x] === rad[v]).length === 1);
    const n = !alla.length ? 4 : olika === 1 ? 0 : skiljer === 1 ? 1 : ensam && ids.length > 2 ? 2 : 3;
    let text = '';
    if (n === 1 || n === 2) {
      const namn = Tippoang.kallas(s.gang.find((g) => g.id === ensam));
      const o = rad[ensam];
      const p = rad[ids.find((v) => v !== ensam)];
      const inne = (a, b) => [...a].every((c) => b.includes(c));
      const bara = (a, b) => TECKNET[[...a].find((c) => !b.includes(c))];
      if (inne(o, p)) text = o.length === 1 ? `${namn} spikar ${TECKNET[o]}.` : `${namn} stryker ${bara(p, o)}.`;
      else if (inne(p, o)) text = o.length === 3 ? `${namn} helgarderar.` : `${namn} garderar med ${bara(o, p)}.`;
      else text = `${namn} har ${bara(o, p)} i stället för ${bara(p, o)}.`;
    } else if (n === 3) text = `Alla har ${alla.map((sg) => TECKNET[sg]).join(' och ')} med.`;
    return { n, ord: GRAD[n], text };
  }

  // Klubbat i uppgörelsen: de omtvistade matcher som är avgjorda, på enheten
  // för omgången – samma på papperet och i rummet (rum.js). Finns inget
  // sparat för omgången är det annars (alla, när gängets kupong redan är
  // sparad). Nyckeln heter som när bara rummet hade den.
  const KLUBBAT = 'profeterna.rum.klubbat';
  function klubbat(id, annars = null) {
    try {
      const j = JSON.parse(localStorage.getItem(KLUBBAT));
      if (j && j.id === id) return new Set(j.rows || []);
    } catch (e) { /* som när inget är sparat */ }
    return new Set(annars || []);
  }
  function sparaKlubbat(id, rows) {
    try { localStorage.setItem(KLUBBAT, JSON.stringify({ id, rows: [...rows] })); } catch (e) { /* då är bara ringen kvar nästa gång */ }
  }
  // Det som är klubbat i omgången just nu (board, rummet).
  // (vilken match som helst kan klubbas – på bladet i tobaksaffären går man igenom dem en i taget – och
  // när gängets kupong är sparad är alla klubbade)
  const klar = (s, rows) => klubbat(s.id, existing(s) ? rows.map((r) => r.x.id) : null);
  // En match klubbas – eller alla (id = null), när gängets kupong sparas.
  function klubba(s, id, rows = null) {
    const k = klar(s, rows || analyse(s));
    const nya = id ? [id] : (rows || analyse(s)).map((r) => r.x.id);
    for (const x of nya) k.add(x);
    sparaKlubbat(s.id, k);
    dela(s, { klubba: nya });
  }

  // Förslaget efter regeln, ur allas tips: varje tecken får det gänget har
  // med av det – en spik väger 3, en halvgardering 2 och en helgardering 1 –
  // och spikarna, halvgarderingarna och helgarderingarna läggs så att så
  // mycket som möjligt av det kommer med. De mest eniga matcherna blir
  // spikar och de mest oeniga helgarderingar. Står två tecken lika där ett
  // av dem ska bort lämnas matchen åt uppgörelsen, som förut när alla tippat
  // olika; ett tecken som ingen har med kommer inte med.
  function fit(rows, r) {
    const per = rows.map((row) => {
      const sup = SIGNS.map((sg) => Object.values(row.t).reduce((a, t) => a + (t.includes(sg) ? 4 - t.length : 0), 0));
      const order = [0, 1, 2].sort((a, b) => sup[b] - sup[a]);
      // k tecken skär mellan två som står lika
      const tie = (k) => k < 3 && sup[order[k]] > 0 && sup[order[k]] === sup[order[k - 1]];
      // hur mycket k tecken får med; lite mindre när det skär mellan två lika,
      // så att en match som går att avgöra väljs före
      const got = (k) => order.slice(0, k).reduce((a, i) => a + sup[i], 0) - (tie(k) ? 0.01 : 0);
      return { sup, order, tie, got };
    });
    // Alla sätt att fördela spikarna och garderingarna, match för match, med
    // det bästa för varje antal spikar och halvgarderingar hittills.
    let best = new Map([['0,0', { v: 0, ks: [] }]]);
    per.forEach((p, i) => {
      const next = new Map();
      for (const [key, b] of best) {
        const [spik, halv] = key.split(',').map(Number);
        for (const k of [1, 2, 3]) {
          const n = [spik + (k === 1), halv + (k === 2), i - spik - halv + (k === 3)];
          if (n[0] > r.spik || n[1] > r.halv || n[2] > r.hel) continue;
          const v = b.v + p.got(k);
          const nk = `${n[0]},${n[1]}`;
          if (!next.has(nk) || next.get(nk).v < v) next.set(nk, { v, ks: [...b.ks, k] });
        }
      }
      best = next;
    });
    const end = best.get(`${r.spik},${r.halv}`);
    if (!end) return;
    end.ks.forEach((k, i) => {
      const { sup, order, tie } = per[i];
      rows[i].proposal = tie(k) ? '' : SIGNS.filter((sg, j) => order.indexOf(j) < k && sup[j] > 0).join('');
    });
  }

  // ---------- högarna ----------

  // Gängets tecken under uppgörelsen, på enheten. Tills man själv har tryckt på
  // rutorna (own) följer de gängets kupong, om den redan är sparad (t.ex. på
  // en annan enhet), annars förslaget – som följer med när någon lämnar in
  // eller ändrar sina tips.
  const proposal = (rows) => Object.fromEntries(rows.filter((r) => r.proposal).map((r) => [r.x.id, r.proposal]));
  function decisions(s, rows) {
    const saved = kpLoad(DECIDE);
    const c = existing(s);
    const sparat = c && Object.fromEntries(c.matches.filter((x) => rows.some((r) => r.x.id === x.id)).map((x) => [x.id, x.sign]));
    if (saved && saved.id === s.id && saved.val && saved.own) {
      if (!c) return saved.val;
      // Kryssen delas med alla, men en match som har låsts står som den sparades.
      const val = { ...saved.val };
      for (const r of rows) {
        if (r.open) continue;
        if (sparat[r.x.id]) val[r.x.id] = sparat[r.x.id];
        else delete val[r.x.id];
      }
      return val;
    }
    return c ? sparat : proposal(rows);
  }

  // Börja om: tecknen som fler än hälften har med, och inget är klubbat.
  function borjaOm(s) {
    const val = proposal(analyse(s));
    kpStore(DECIDE, { id: s.id, val, own: true });
    sparaKlubbat(s.id, []); // förslaget igen: inget är klubbat
    dela(s, { satt: { val, klar: [] } });
  }

  // ---------- gängets kupong i realtid ----------

  // Den som kryssar i uppgörelsen – på papperet här eller på pulten i tobaksaffären
  // – gör det på allas kupong: varje ändring går genom tjänsten profeterna-rummet
  // (worker/kupongen.mjs, public/samtal-live.js) till alla som ser kupongen, och
  // ritas där utan att något annat på sidan rör sig. Läget står kvar i tjänsten,
  // så att den som kommer in sent ser samma kupong, och skrivs på enheten som
  // förut (DECIDE, KLUBBAT), så att allt annat här ritas som det alltid har
  // gjorts – också utan tjänsten, då var och en bara ser sin kupong. Uppkopplingen
  // finns bara när du får se de andras tips, medan någon match går att fylla i.
  // Den som har kryssat syns i sin färg en stund runt rutan.
  const liveAdress = () => {
    const r = info() && info().rummet;
    return r ? r.replace(/\/rum$/, '/kupong') : null;
  };
  function liveKoll() {
    if (!window.SamtalLive) return;
    const s = SM.data;
    const url = liveAdress();
    const ser = s && s.tips && Object.keys(s.tips).length >= (s.visas ? 1 : 2);
    const min = (KP.data && KP.data.efterAvspark) || 0;
    if (url && ser && !document.hidden && Date.now() < Math.max(...kicks(s)) + min * 60000) SamtalLive.folj(url, s.id, me(), tagEmot);
    else SamtalLive.slapp();
  }
  document.addEventListener('visibilitychange', liveKoll);
  // En ändring till de andra. bas: vad den här enheten utgår från, som gäller när
  // ingen har kryssat än (förslaget, eller kupongen om den redan är sparad).
  function dela(s, op) {
    if (!window.SamtalLive) return;
    const rows = analyse(s);
    SamtalLive.skicka({ ...op, bas: { val: decisions(s, rows), klar: [...klar(s, rows)] } });
  }
  // Läget i tjänsten ändrades: någon har kryssat, eller du, när svaret skiljer
  // sig från det du ser.
  function tagEmot(lage, egen) {
    const s = SM.data;
    if (!s) return;
    if (!lage) {
      // Ingen har kryssat än i tjänsten, men här: de andra ska se det.
      const saved = kpLoad(DECIDE);
      if (saved && saved.id === s.id && saved.own) dela(s, {});
      return;
    }
    if (lage.id !== s.id) return;
    // Någon tog fram en match (pult.valj, pult.besluta): den följer med hit, en gång per gång.
    let lappNy = false;
    const vv = lage.valdV != null ? `${lage.id}:${lage.valdV}` : null;
    if (vv && vv !== SM.valdV) {
      SM.valdV = vv;
      if (lage.vald !== SM.vald) {
        SM.vald = lage.vald;
        SM.valdAv = lage.valdAv && lage.valdAv !== me() ? lage.valdAv : null;
        lappNy = true;
      }
    }
    const rows = analyse(s);
    const forr = decisions(s, rows);
    const forrK = klar(s, rows);
    kpStore(DECIDE, { id: s.id, val: lage.val, own: true });
    sparaKlubbat(s.id, lage.klar);
    // Någon ändrade sig: hens rad på kupongen. Det som redan stod där när man kom in är inget nytt (tyst).
    const tyst = !SM.egna || SM.egna.id !== s.id;
    SM.egna = { id: s.id, val: Object.fromEntries(Object.entries(lage.egna || {}).map(([v, t]) => [v, { ...t }])) };
    const egna = [];
    analyse(s).forEach((r, i) => {
      for (const g of s.gang) {
        const [a, b] = [rows[i].t[g.id] || '', r.t[g.id] || ''];
        if (a !== b) egna.push({ vem: g.id, match: r.x.id, forr: a, nu: b });
      }
    });
    const sparad = Boolean(lage.sparad && addPendingFrom(lage.sparad.coupon, lage.sparad.older));
    const nu = decisions(s, rows);
    const nuK = klar(s, rows);
    const andrat = rows.filter((r) => (forr[r.x.id] || '') !== (nu[r.x.id] || '')).map((r) => r.x.id);
    const klubbat = rows.filter((r) => forrK.has(r.x.id) !== nuK.has(r.x.id)).map((r) => r.x.id);
    const kupong = andrat.length || klubbat.length || sparad;
    if (!kupong && !lappNy && !egna.length) return;
    const av = egen ? null : lage.av;
    if (kupong) SM.again = false;
    // kupongen på pulten och i handen i tobaksaffären (rum.js); vald: någon tog fram en annan match, egna: vilka som
    // har ändrat sig i vad ({vem, match, forr, nu}), tyst: innan du kom
    dispatchEvent(new CustomEvent('gangets-kupong', { detail: { andrat, av: av && pnum(av), vald: lappNy, egna, tyst } }));
  }
  // Gängets kupong har sparats härifrån (postCoupon i kupong.js, också från Ny
  // kupong, Ändra och Ladda upp system): kryssen blir kupongens, och knappen Sparad hos alla.
  function sparadKupong(c, older) {
    const s = SM.data;
    if (!window.SamtalLive || !SamtalLive.foljer() || !s || !covers(c)) return;
    const ids = new Set(s.matcher.map((x) => x.id));
    const rows = analyse(s);
    const val = Object.fromEntries(c.matches.filter((x) => ids.has(x.id)).map((x) => [x.id, x.sign]));
    kpStore(DECIDE, { id: s.id, val, own: true });
    SamtalLive.skicka({ satt: { val, klar: [...klar(s, rows)] }, sparad: { coupon: c, older } });
  }

  // Gängets kupong har redan tecknen som är valda här, i varje match som
  // går att fylla i.
  function savedAsIs(c, rows, val) {
    const now = Date.now();
    const on = new Map(c.matches.map((x) => [x.id, x.sign]));
    return rows.filter((r) => fillable(r.m, now)).every((r) => (val[r.x.id] || '') === (on.get(r.x.id) || ''));
  }

  // ---------- allas tips på papperet: uppgörelsen och gängets kupong ----------

  // Fälten i foten: [[etikett, värde, title]].
  const fieldList = (list, id = '') => `<div class="pp-fields pb-fields"${id ? ` id="${id}"` : ''}>` + list.filter(Boolean).map((x) =>
    `<span class="pp-field"${x[2] ? ` title="${esc(x[2])}"` : ''}><span>${x[0]}</span><b>${x[1]}</b></span>`).join('') + '</div>';
  const oddsText = (o) => (o >= 100 ? Math.round(o).toLocaleString('sv-SE') : fmtOdds(o));

  // Kommentarerna i efterhand till en match – de andras (och dina, om du inte
  // kan skriva här) under motiveringarna. Din egen skriver du efter tiden,
  // som motiveringen när man tippar: penOf ger fältet, eller null. Pennan
  // kommer när matchen har startat – innan dess bara om du redan har skrivit.
  const afterOf = (s, id, w) => s.gang.filter((g) => g.id !== w && s.efter && s.efter[g.id] && s.efter[g.id][id])
    .map((g) => ({ k: g.id, text: s.efter[g.id][id].text }));

  // Gängets kupong för omgångens matcher – den som har flest av dem – om den
  // finns, också när alla dess matcher har startat (då är omgångens kupong
  // gjord, och underlaget ska inte be om den igen). Sparas gängets kupong på
  // nytt ändras den i stället för att en till görs.
  function existing(s) {
    const ids = new Set(s.matcher.map((x) => x.id));
    let best = null;
    let most = 0;
    for (const c of allCoupons()) {
      const n = c.matches.filter((x) => ids.has(x.id)).length;
      if (n > most) {
        best = c;
        most = n;
      }
    }
    return best;
  }

  // Gängets tecken som utkast till gängets kupong: en ändring av den om den
  // finns (låsta matcher står kvar som de är), annars en ny. Matcher som går
  // att fylla i och saknar tecken kommer inte med.
  function gangDraft(s) {
    const rows = analyse(s);
    const val = decisions(s, rows);
    const now = Date.now();
    const open = rows.filter((r) => fillable(r.m, now));
    const c = existing(s);
    const d = newDraft(c ? c.id : null);
    // Gängets kupong får omgångens namn, om den inte redan har ett.
    if (!d.name) d.name = nameOf(s) || '';
    // Är omgången Stryktipset (eller Europatipset) står gängets kupong i dess
    // ordning – matcher som bara finns på gängets kupong sist.
    if (s.spel) {
      d.spel = s.spel.namn || 'Stryktipset';
      d.order = [...new Set([...s.matcher.map((x) => x.id), ...(d.order || [])])];
    }
    for (const r of open) {
      if (val[r.x.id]) d.picks[r.x.id] = val[r.x.id];
      else {
        delete d.picks[r.x.id];
        delete d.notes[r.x.id];
      }
    }
    // late: låsta matcher som inte står på gängets kupong – de kommer inte med.
    const late = rows.filter((r) => !fillable(r.m, now) && !(c && c.matches.some((x) => x.id === r.x.id))).length;
    return { d, c, open, undecided: open.filter((r) => !val[r.x.id]).length, fel: brott(s, val), late };
  }

  // Det sidan frågar om innan gängets kupong sparas: det som bryter mot
  // regeln, matcher utan tecken och låsta matcher som inte kommer med.
  function askText({ fel, undecided, late }) {
    const min = (KP.data && KP.data.efterAvspark) || 0;
    return [
      fel,
      undecided ? `${undecided === 1 ? 'En match saknar' : `${undecided} matcher saknar`} tecken och kommer inte med.` : '',
      late ? `${late === 1 ? 'En match' : `${late} matcher`} ${min ? `startade för mer än ${min} minuter sedan` : 'har startat'} och kommer inte med.` : '',
    ].filter(Boolean).join(' ');
  }

  // ---------- kupongen ----------

  // Det du har tippat och skrivit, för att se om kupongen är sparad som den är.
  const sig = (s, d) => s.matcher.map((x) => `${d.tecken[x.id] || ''}:${(d.kommentarer[x.id] || '').trim()}`).join('|');

  // Fälten i foten för tecknen i mine ({matchens id: tecken}): hur många
  // som är tippade, garderingarna, kombinationerna (priset på Stryktipset,
  // delat på folk) och oddset för hela raden. På papperet, i uppgörelsen
  // (folk = gänget) och på kupongen på pulten.
  function footFields(s, mine, folk = 0) {
    const signs = s.matcher.map((x) => mine[x.id]).filter(Boolean);
    const odds = signs.length ? radOdds(s, mine) : null;
    const oddsField = ['Odds', odds ? oddsText(odds) : '–', `Oddset för att alla ${folk ? 'gängets' : 'dina'} tecken går in – matchernas odds gånger varandra`];
    // Med regeln spikarna och garderingarna mot den, rött när de är för
    // många, och oddset – fyra fält på en rad. Priset står inte där: med
    // regeln är det alltid detsamma.
    const r = regel(s);
    if (r) {
      const n = slag(s, mine);
      return [...SLAG.map(([k, , , many, label]) => [label, `${n[k] > r[k] ? `<em class="sm-over">${n[k]}</em>` : n[k]}/${r[k]}`, `${cap(many)} – regeln är ${r[k]}`]), oddsField];
    }
    const gard = signs.filter((x) => x.length > 1).length;
    return [
      ['Tippat', `${signs.length}/${s.matcher.length}`],
      gard ? ['Garderingar', gard] : null,
      window.Spela ? Spela.field(rader(signs), s.spel, folk) : ['Kombinationer', rader(signs)],
      odds ? oddsField : null,
    ];
  }

  // Oddset för hela din rad: matchernas odds gånger varandra, där en
  // gardering har oddset för sina tecken tillsammans. Prognosen före avspark
  // som på resten av kupongen. null om en tippad match saknar prognos.
  function radOdds(s, mine) {
    let o = 1;
    for (const x of s.matcher) {
      const t = mine[x.id];
      if (!t) continue;
      const m = matchById(x.id);
      const pr = m && (m.j && m.j.p ? m.j.p : m.f ? m.f.p : null);
      const p = pr ? t.split('').reduce((a, sg) => a + pr[SIGNS.indexOf(sg)], 0) : 0;
      if (!p) return null;
      o *= 100 / p;
    }
    return o;
  }

  // Lämnar in dina tips d – från papperet här och från kupongen på pulten i
  // tobaksaffären (Samtal.pult) – och minns på enheten att du har lämnat in.
  async function handIn(s, d) {
    // Regeln: inte fler spikar eller garderingar än den har.
    const fel = brott(s, d.tecken);
    if (fel) return { ok: false, error: fel };
    const notes = d.kommentarer || {};
    const out = await send({
      gor: 'tips',
      id: s.id,
      vem: d.vem,
      matcher: s.matcher.map((x) => x.id),
      tecken: Object.fromEntries(s.matcher.map((x) => [x.id, d.tecken[x.id]])),
      kommentarer: Object.fromEntries(s.matcher.filter((x) => (notes[x.id] || '').trim()).map((x) => [x.id, notes[x.id].trim()])),
      nyckel: d.nyckel,
    });
    if (out.ok) {
      kpStore(TIPS, { ...d, inne: d.inne || new Date().toISOString(), nyckel: out.nyckel });
      // det du ändrade medan ni pratade gäller inte längre: nu är det de här tipsen
      if (SM.egna && SM.egna.id === s.id && SM.egna.val[d.vem] && SM.data) {
        const forr = analyse(SM.data);
        delete SM.egna.val[d.vem];
        const egna = analyse(SM.data).map((r, i) => ({ vem: d.vem, match: r.x.id, forr: forr[i].t[d.vem] || '', nu: r.t[d.vem] || '' })).filter((x) => x.forr !== x.nu);
        dela(SM.data, { egen: null });
        if (egna.length) dispatchEvent(new CustomEvent('gangets-kupong', { detail: { andrat: [], av: null, vald: false, egna, tyst: true } }));
      }
    }
    return out;
  }

  // ---------- ta bort ----------

  // Omgångens kupong tas bort för alla, med tipsen som har lämnats in – efter
  // en fråga i en ruta ovanpå sidan. När allas tips visas står den kvar
  // (tipparhistoriken) – då startar man en ny. done: i stället för att
  // kupongsidan ritas om (kupongen på pulten i tobaksaffären).
  function confirmRemove(done = null) {
    const s = SM.data;
    if (!s || s.visas) return;
    let d = document.getElementById('sm-remove');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'sm-remove';
      d.className = 'kp-confirm';
      d.setAttribute('aria-label', 'Ta bort kupongen');
      // Avbryt, Esc eller ett klick utanför rutan stänger den.
      d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
      document.body.appendChild(d);
    }
    const inne = s.gang.filter((g) => g.inne).map(Tippoang.kallas);
    d.innerHTML = '<div class="kp-confirm-box"><h2>Ta bort kupongen?</h2>' +
      `<p>Den tas bort för alla${inne.length ? `, med tipsen som ${esc(inne.join(' och '))} har lämnat in` : ''}.</p>` +
      '<div class="kp-actions"><button type="button" class="kp-btn kp-danger" data-ok>Ta bort</button>' +
      '<button type="button" class="kp-btn" data-close autofocus>Avbryt</button></div>' +
      '<p class="kp-msg" role="status"></p></div>';
    d.querySelector('[data-ok]').addEventListener('click', () => removeRound(s, d, done));
    d.showModal();
  }

  async function removeRound(s, d, done = null) {
    const msg = (h) => { d.querySelector('.kp-msg').innerHTML = h; };
    const btn = d.querySelector('[data-ok]');
    btn.disabled = true;
    msg('Tar bort …');
    const out = await send({ gor: 'bort', id: s.id });
    btn.disabled = false;
    if (out.ok) {
      // Utkast och gängets tecken för omgången på enheten går inte längre att använda.
      for (const k of [TIPS, DECIDE]) {
        const x = kpLoad(k);
        if (x && x.id === s.id) kpStore(k, null);
      }
      d.close();
      if (done) done();
      return;
    }
    msg(`<span class="note">${esc(out.error)}</span>`);
  }

  // ---------- förstasidan ----------

  // Gängets kupong har matcher ur omgången.
  const covers = (c) => {
    const ids = new Set(SM.data ? SM.data.matcher.map((x) => x.id) : []);
    return c.matches.some((x) => ids.has(x.id));
  };

  // Tiden kvar att lämna in, grovt: minuter, timmar, sedan dagar.
  const HOUR = 3600000;
  function left(ms) {
    const min = Math.max(1, Math.ceil(ms / 60000));
    if (min < 60) return `${min} min`;
    const h = Math.floor(min / 60);
    if (h < 24) return h < 10 && min % 60 ? `${h} tim ${min % 60} min` : `${h} tim`;
    const d = Math.floor(h / 24);
    return d < 3 && h % 24 ? `${plural(d, 'dag', 'dagar')} ${h % 24} tim` : plural(d, 'dag', 'dagar');
  }

  // Omgången hämtas en gång när sidan laddas.
  (async function init() {
    await loadCoupons();
    if (!info()) return;
    await load();
  })();

  // ---------- kupongen på pulten ----------

  // Tobaksaffären (rum.js) har samma kupong på pulten och kan göra allt som
  // papperet här kan: samma utkast på enheten och samma inlämning, samma
  // stämpel, porträtt och fält i foten (top, fields), motiveringarna, Spara,
  // de andras tips och kommentarerna i efterhand (tips, efter), gängets
  // kupong i uppgörelsen (gang, besluta, sparaGang) och Ta bort (bort).
  // state() → null utan omgång, annars {s, vem, tecken, kommentarer, inne,
  // open, fyll, andra, hand, val, byt, sparad, tom, se, skriv, gang, efter,
  // bort, matcher, go}: tecken, kommentarer = dina tecken och motiveringar
  // (utkastet eller de inlämnade), inne = du har lämnat in, open = allas
  // tips visas inte än och första matchen har inte startat, fyll = du kan
  // fylla i den (du har inte lämnat in och omgången är öppen), andra = du
  // har lämnat in och kan ändra: tills matcherna startar, också när du ser
  // de andras tips (startade matcher står kvar), hand = kupongen kan tas i
  // handen att fylla i eller ändra, val = vilka du kan kryssa för att du är
  // – de som inte har lämnat in –, byt = vilka du kan bli med ett klick på
  // figuren i tobaksaffären (som val, och också när enheten står på någon
  // som har lämnat in någon annanstans), sparad = utkastet är sparat som det står
  // (Sparad), tom = utkastet har inget att spara, se = vilkas tips du ser,
  // skriv = du (om du kan skriva kommentarer i efterhand), gang = du ser
  // de andras tips och kan göra gängets kupong, som uppgörelsen här (board),
  // efter = dina kommentarer i efterhand ({matchens id: text}),
  // bort och matcher = Ta bort och Ändra matcherna går (finstilen här), och
  // klocka = pingklockan står bredvid kupongen i tobaksaffären (till uppgörelsen).
  // Här är du ingen förrän du har valt dig (me): då är vem null, och det går
  // bara att titta – inga dolda tips (se, gang, tips), inget att ta bort.
  const draftOf = (s, v) => {
    const d = kpLoad(TIPS);
    return d && d.id === s.id && !d.inne && (!d.vem || d.vem === v) ? d : null;
  };
  // Tipsen som inte visas för alla syns inte för den som inte har sagt vem hen är – också
  // om enheten har hämtat dem åt den den minns (load).
  const dolt = (s) => !s.visas && !me();
  const pult = {
    // Omgången före den aktuella, med allas tips (gängets lappar i rummet), eller null.
    forra: () => SM.forra,
    state() {
      const s = SM.data;
      if (!info() || !s) return null;
      const v = me();
      const inne = submitted(s, v);
      const before = Date.now() < Math.min(...kicks(s));
      const open = !s.visas && before;
      const mine = inne ? mineIn(s, v) : draftOf(s, v);
      const du = v && s.gang.find((g) => g.id === v);
      const n = du ? tally(s, du) : mine ? s.matcher.filter((x) => mine.tecken[x.id]).length : 0;
      const andra = canEdit(s);
      const hand = (open && !inne) || andra;
      const d = !inne && mine ? { tecken: mine.tecken, kommentarer: mine.kommentarer || {} } : null;
      const se = dolt(s) ? [] : s.gang.filter((g) => s.tips && s.tips[g.id]).map((g) => g.id);
      const gang = se.length >= (s.visas ? 1 : 2);
      return {
        s, vem: v, inne, open, fyll: open && !inne, andra, hand,
        tecken: { ...((mine && mine.tecken) || {}) }, kommentarer: { ...((mine && mine.kommentarer) || {}) },
        // (innan du har valt: de du kan bli, också du själv om du har lämnat in här)
        val: inne ? [] : v ? s.gang.filter((g) => !g.inne).map((g) => g.id) : bytTill(s),
        byt: open || s.visas ? bytTill(s) : [],
        sparad: Boolean(d && mine.sparad && mine.sparad === sig(s, d)),
        tom: !d || (!mine.sparad && !sig(s, d).replace(/[:|]/g, '')),
        se, skriv: writer(s), gang,
        efter: Object.fromEntries(Object.entries((v && s.efter && s.efter[v]) || {}).map(([m, x]) => [m, x.text])),
        bort: Boolean(v) && !s.visas && !s.gang.some((g) => g.inne && g.id !== v),
        matcher: Boolean(v) && !s.visas && !s.gang.some((g) => g.inne),
        klocka: !open ? Boolean(s.visas && before) : Boolean(inne && gang),
      };
    },
    // Du kryssar för vem du är; kryssen och motiveringarna på kupongen följer med.
    // Går också när enheten står på någon som har lämnat in någon annanstans
    // (kanByta): man hade klickat på hen i tobaksaffären – och till vem som
    // helst när allas tips visas (bytTill).
    // Har hen lämnat in hämtas de andras tips, som hen ser, och tobaksaffären
    // ritas om när de har kommit.
    vem(id) {
      const s = SM.data;
      if (!s || !bytTill(s).includes(id)) return false;
      const d = draftOf(s, me());
      bytVem(s, id);
      if (d) kpStore(TIPS, { id: s.id, vem: id, tecken: d.tecken, kommentarer: d.kommentarer || {} });
      if (!s.visas && submitted(s, id) && !s.tips) load().then(() => { if (window.Rum && Rum.redraw) Rum.redraw(); });
      return true;
    },
    // Vem du är här (me), också utan omgång: null tills du har valt dig.
    du: () => me(),
    // Den enheten minns, också när ingen är vald här (null: ingen har valts på enheten): kupongen som tas i
    // handen är hens (RumFolk.minns i rum-folk.js).
    minns: () => minne(),
    // Du är ingen igen, som när tobaksaffären öppnades (ett klick där inget går att
    // klicka, rum.js). Enheten minns ändå hen, så att du kan välja dig igen.
    // → om du var någon.
    ingen() {
      if (!SM.rumVald) return false;
      SM.rumVald = false;
      return true;
    },
    // Det som står överst på papperet, till kupongen på pulten: stämpeln
    // (vem omgången väntar på) och namnen, skrivna för hand. Bara det egna
    // syns (du); vem: namnen för dem du kan vara är knappar (data-vem), som
    // Vem är du? på papperet. ring: vems namnet är, om det är någon annans
    // kupong. → {stamp, namn, vem: du har inte sagt vem du är}, eller null
    // utan omgång.
    top(vem = false, ring = null) {
      const s = SM.data;
      if (!s) return null;
      const v = me();
      const choose = (g) => vem && !submitted(s, v) && (v ? !g.inne : bytTill(s).includes(g.id));
      return {
        stamp: stamp(s),
        namn: s.gang.map((g) => {
          const du = g.id === (ring || v);
          const text = esc(Tippoang.kallas(g));
          const cls = `sm-namn sm-k${pnum(g.id)}${du ? ' du' : ''}`;
          return choose(g)
            ? `<button type="button" class="${cls}" aria-pressed="${du}" data-vem="${esc(g.id)}" aria-label="${esc(g.namn || g.id)}">${text}</button>`
            : `<span class="${cls}" title="${esc(g.namn || g.id)}">${text}</span>`;
        }).join(''),
        vem: !v,
      };
    },
    // Fälten i papperets fot för tecknen ({matchens id: tecken}); gang:
    // gängets kupong, där priset delas på gänget som i uppgörelsen.
    fields(tecken, gang = false) {
      const s = SM.data;
      if (!s) return '';
      return fieldList(footFields(s, tecken, gang ? s.gang.length : 0));
    },
    // Ett tecken eller en gardering i en match ('' = inget).
    tippa(id, tecken) {
      const s = SM.data;
      if (!s || !me()) return;
      const d = draftOf(s, me()) || { id: s.id, vem: me(), tecken: {}, kommentarer: {} };
      if (tecken) d.tecken[id] = tecken;
      else delete d.tecken[id];
      kpStore(TIPS, d);
    },
    // Din motivering till en match ('' = ingen), som pennan på papperet här.
    motivera(id, text) {
      const s = SM.data;
      if (!s || !me()) return;
      const d = draftOf(s, me()) || { id: s.id, vem: me(), tecken: {}, kommentarer: {} };
      d.kommentarer = { ...(d.kommentarer || {}) };
      const t = String(text || '').slice(0, NOTE_MAX);
      if (t.trim()) d.kommentarer[id] = t;
      else delete d.kommentarer[id];
      kpStore(TIPS, d);
    },
    // Spara en kupong som inte är färdig, utan att lämna in (saveDraft): de
    // andra ser hur långt du har kommit. → svaret från tjänsten.
    async spara() {
      const s = SM.data;
      const v = me();
      const d = s && draftOf(s, v);
      if (!d || !v) return { ok: false, error: 'Vem är du?' };
      const out = await send({ gor: 'spara', id: s.id, vem: v, matcher: s.matcher.map((x) => x.id), tippat: s.matcher.filter((x) => d.tecken[x.id]).length });
      if (out.ok) {
        const k = { ...d, vem: v, kommentarer: d.kommentarer || {} };
        kpStore(TIPS, { ...k, sparad: sig(s, k) });
      }
      return out;
    },
    // → svaret från tjänsten, som för papperet här. tecken, kommentarer: en
    // ändring av dina inlämnade tips, som sparas först när den lämnas in.
    async lamnaIn(tecken = null, kommentarer = null) {
      const s = SM.data;
      const v = me();
      if (s && tecken && submitted(s, v)) {
        const t = mineIn(s, v);
        return handIn(s, { ...handedIn(s), id: s.id, vem: v, inne: t.inne, tecken, kommentarer: kommentarer || { ...(t.kommentarer || {}) } });
      }
      const d = s && draftOf(s, v);
      if (!d || !v) return { ok: false, error: 'Vem är du?' };
      return handIn(s, { ...d, vem: v });
    },
    // En inlämnad kupong i högen: dina tips eller någon annans som du ser.
    // → {tecken, kommentarer (motiveringarna), efter: {matchens id: text}},
    // eller null.
    tips(id) {
      const s = SM.data;
      if (!s || dolt(s)) return null;
      const t = id === me() && submitted(s, id) ? mineIn(s, id) : s.tips && s.tips[id];
      if (!t) return null;
      const e = (s.efter && s.efter[id]) || {};
      return { tecken: { ...t.tecken }, kommentarer: { ...(t.kommentarer || {}) }, efter: Object.fromEntries(Object.entries(e).map(([m, x]) => [m, x.text])) };
    },
    // Din kommentar i efterhand till en match, som pennan på papperet här
    // (saveAfter). '' tar bort den. → svaret från tjänsten.
    async efter(match, text) {
      const s = SM.data;
      const v = s && writer(s);
      if (!v) return { ok: false, error: 'Lämna in först.' };
      return send({ gor: 'efter', id: s.id, vem: v, match, text: String(text || '').replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX), ...oldKey(s) });
    },
    // Uppgörelsen, som på papperet här (board): gängets tecken – förslaget,
    // den sparade kupongen eller det du har kryssat (decisions) – och vilka
    // som har med varje tecken. → null om du inte ser de andras tips, annars
    // {val, who: {matchens id: [vilka på 1, X, 2]}, notes: {matchens id:
    // {vem: motivering}}, efter: {matchens id: {vem: kommentar i efterhand}},
    // open: någon match går att fylla i, same: gängets
    // kupong är sparad som den står, reset: tecknen är inte förslaget
    // (Börja om), label: guldordet, strid: de matcher som går att fylla i
    // där vi inte har något tecken gemensamt (Inget gemensamt),
    // förslaget lämnar matchen tom eller förslaget lämnar ett tecken som någon
    // av oss har med utanför (Olika modiga – till exempel en
    // spik där två har helgarderat), i kupongens ordning, avvik: {matchens id:
    // de som avviker} i dem (tom när ingen ensam avviker), klar: de matcher
    // som är klubbade (klubbat), spela: länken till Svenska Spel när gängets
    // kupong är sparad som den står (spela.js), vald: matchen ni pratar om,
    // samma hos alla – den någon tog fram senast (valj, eller kryssade i,
    // besluta), annars den första som går att fylla i och inte är klubbad (null: ingen
    // sådan) –, valdAv: vem som tog fram den (null = du, eller ingen), grad: {matchens id:
    // hur överens vi är, {n: 0–4, ord, text} (grad)}, mina: de matcher där du kan
    // ändra din egen rad (mitt)}.
    gang() {
      const s = SM.data;
      if (!s || dolt(s) || !(s.tips && Object.keys(s.tips).length >= (s.visas ? 1 : 2))) return null;
      const rows = analyse(s);
      const val = decisions(s, rows);
      const made = existing(s);
      const key = (o) => Object.keys(o).sort().map((k) => `${k}:${o[k]}`).join(',');
      const direct = Boolean(KP.data && KP.data.save);
      const same = Boolean(made && savedAsIs(made, rows, val));
      const open = rows.some((r) => r.open);
      const strid = rows.filter((r) => r.strid);
      // den som avviker: inte med i något av de tecken som flest har med
      const avvik = (r) => {
        const most = Math.max(...r.cov.map((c) => c.length));
        const med = new Set(r.cov.filter((c) => c.length === most).flat());
        return Object.keys(r.t).filter((k) => !med.has(k));
      };
      const k = klar(s, rows);
      const framme = SM.vald != null && rows.some((r) => r.x.id === SM.vald);
      const forst = rows.find((r) => r.open && !k.has(r.x.id));
      return {
        strid: strid.map((r) => r.x.id),
        avvik: Object.fromEntries(strid.map((r) => [r.x.id, avvik(r)])),
        klar: [...k],
        vald: framme ? SM.vald : forst ? forst.x.id : null,
        valdAv: framme ? SM.valdAv : null,
        spela: same && direct && window.Spela ? Spela.href(made) : null,
        val: { ...val },
        who: Object.fromEntries(rows.map((r) => [r.x.id, r.cov])),
        grad: Object.fromEntries(rows.map((r) => [r.x.id, grad(s, r)])),
        mina: me() && s.tips[me()] ? rows.filter((r) => r.open && Date.parse(r.m ? r.m.kickoff : r.x.avspark) > Date.now()).map((r) => r.x.id) : [],
        notes: Object.fromEntries(rows.map((r) => [r.x.id, Object.fromEntries(r.notes.map((o) => [o.k, o.text]))])),
        efter: Object.fromEntries(rows.map((r) => [r.x.id, Object.fromEntries(afterOf(s, r.x.id, null).map((o) => [o.k, o.text]))])),
        open,
        same: same && direct,
        reset: open && key(val) !== key(proposal(rows)),
        label: direct ? (same ? 'Sparad' : made ? 'Spara ändringen' : 'Spara gängets kupong') : made ? 'Ändra gängets kupong' : 'Gör gängets kupong',
      };
    },
    // Gängets tecken i en match ('' = inget) – eller förslaget igen, Börja om
    // (id = null), och då är inget klubbat.
    besluta(id, tecken = '') {
      const s = SM.data;
      if (!s) return;
      if (id == null) {
        borjaOm(s);
        return;
      }
      const saved = { id: s.id, val: { ...decisions(s, analyse(s)) }, own: true };
      if (tecken) saved.val[id] = tecken;
      else delete saved.val[id];
      kpStore(DECIDE, saved);
      // matchen ni pratar om följer med dit pennan är, också hos de andra
      SM.vald = id;
      SM.valdAv = null;
      dela(s, { match: id, tecken, vald: id });
    },
    // Du ändrar dig medan ni pratar: din egen rad på gängets kupong, hos alla (tecknet). Gängets förslag i matchen
    // följer med tills den är klubbad: ett tecken som nu fler än hälften har med kryssas i, och ett som inte
    // längre har det kryssas ur – men det sista tecknet står kvar.
    mitt(id, tecken = '') {
      const s = SM.data;
      const v = me();
      if (!s || !v || !s.tips || !s.tips[v]) return;
      const antal = s.gang.filter((g) => s.tips[g.id]).length;
      const flest = (rows) => {
        const r = rows.find((x) => x.x.id === id);
        return r ? SIGNS.filter((sg, i) => r.cov[i].length * 2 > antal) : [];
      };
      const rows = analyse(s);
      const val = { ...decisions(s, rows) };
      const forr = flest(rows);
      if (!SM.egna || SM.egna.id !== s.id) SM.egna = { id: s.id, val: {} };
      SM.egna.val[v] = { ...(SM.egna.val[v] || {}), [id]: tecken };
      const nu = flest(analyse(s));
      const har = val[id] || '';
      const blir = SIGNS.filter((sg) => (har.includes(sg) ? !forr.includes(sg) || nu.includes(sg) : nu.includes(sg) && !forr.includes(sg))).join('');
      const r = rows.find((x) => x.x.id === id);
      const foljer = Boolean(r && r.open && blir && blir !== har && !klar(s, rows).has(id));
      if (foljer) val[id] = blir;
      kpStore(DECIDE, { id: s.id, val, own: true });
      SM.vald = id;
      SM.valdAv = null;
      dela(s, { egen: { match: id, tecken }, vald: id, ...(foljer ? { match: id, tecken: blir } : {}) });
    },
    // Matchen ni pratar om (gang().vald) tas fram hos alla: ett tryck på raden på
    // kupongen i handen i tobaksaffären, och nästa omtvistade när en har klubbats.
    valj(id) {
      const s = SM.data;
      if (!s || SM.vald === id || !s.matcher.some((x) => x.id === id)) return;
      SM.vald = id;
      SM.valdAv = null;
      dela(s, { vald: id });
    },
    // En omtvistad match är klubbad, som ett klick på raden här (klubba).
    klubba(id) {
      if (SM.data) klubba(SM.data, id);
    },
    // Systemet ni spelade, ur en skärmbild som delats till appen (systembild.js):
    // tecken = {matchens id: tecknet, eller '' när det inte gick att läsa}. Det
    // blir gängets tecken i de matcher som går att fylla i, hos alla, och de
    // omtvistade av dem är klubbade – som om gänget hade kryssat dem. Spara gör
    // man på kupongen som vanligt. → de matcher som ändrades, eller null utan
    // gängets kupong (gang).
    systemet(tecken) {
      const s = SM.data;
      if (!s || !pult.gang()) return null;
      const rows = analyse(s);
      const forr = decisions(s, rows);
      const val = { ...forr };
      const k = klar(s, rows);
      for (const r of rows) {
        const id = String(r.x.id);
        if (!r.open || !(id in tecken)) continue;
        if (tecken[id]) val[r.x.id] = tecken[id];
        else delete val[r.x.id];
        if (tecken[id]) k.add(r.x.id);
      }
      kpStore(DECIDE, { id: s.id, val, own: true });
      sparaKlubbat(s.id, k);
      SM.again = false;
      dela(s, { satt: { val, klar: [...k] } });
      return rows.filter((r) => (forr[r.x.id] || '') !== (val[r.x.id] || '')).map((r) => r.x.id);
    },
    // Spara gängets kupong, som guldordet i uppgörelsen här (makeCoupon).
    // again: spara trots matcher utan tecken (eller över den som någon annan
    // just sparade), anyway: som en kupong till för samma dag. → {ok} | {ask: matcher utan
    // tecken, fel: det som bryter mot regeln, late: låsta matcher som inte
    // kommer med, text: allt det i ord – spara igen med again} | {error, over: någon annan hann före
    // med gängets kupong, igen: en annan kupong har samma dag, offline}.
    async sparaGang({ again = false, anyway = false } = {}) {
      const s = SM.data;
      if (!s) return { ok: false, error: 'Omgången finns inte längre.' };
      const { d, open, undecided, fel, late } = gangDraft(s);
      if (!open.length) return { ok: false, error: 'Alla matcher har startat.' };
      const ctx = couponCtx(d);
      if (!ctx) return { ok: false, error: 'Kryssa i gängets tecken först.' };
      // Regeln, matcher utan tecken och låsta matcher stoppar inte, men först
      // frågas det.
      if ((undecided || fel || late) && !again) return { ok: false, ask: undecided, fel, late, text: askText({ fel, undecided, late }) };
      // (utan tjänsten som sparar gick det förut via Ny kupong på den vanliga sidan, som är borttagen)
      if (!(KP.data && KP.data.save)) return { ok: false, error: 'Kupongen går inte att spara härifrån just nu.' };
      const r = await postCoupon(anyway ? { ...ctx, anyway: true } : ctx);
      if (r.ok) {
        klubba(s, null); // kupongen är sparad: det som inte hann klubbas är klubbat
        return { ok: true };
      }
      if (r.changed || r.taken) {
        const ours = covers(r.other);
        return { ok: false, error: ours ? 'Någon annan har just sparat gängets kupong.' : r.error, over: ours, igen: !ours };
      }
      return { ok: false, error: r.error, offline: Boolean(r.offline) };
    },
    // Ta bort omgången, med samma fråga som här (bara medan bort gäller).
    // done: när den är borttagen.
    bort(done) {
      confirmRemove(done);
    },
  };
  // Allt i pult frågas från tobaksaffären (SM.iRum, me). En asynkron metod är där
  // fram till sin första await: den läser vem du är innan dess.
  for (const [k, f] of Object.entries(pult)) {
    pult[k] = (...a) => {
      const was = SM.iRum;
      SM.iRum = true;
      try {
        return f(...a);
      } finally {
        SM.iRum = was;
      }
    };
  }

  // Omgångens matcher (liveställningen i kupong.js hämtar dem också), om
  // allas tips visas, gängets kupong ur omgången och bevakningen av
  // förstasidans ruta.
  const ids = () => (SM.data ? SM.data.matcher.map((x) => x.id) : []);
  const made = () => (SM.data && SM.data.visas ? existing(SM.data) : null);

  window.Samtal = { load, covers, ids, made, pult, sparadKupong, name: () => nameOf(SM.data) };
})();
