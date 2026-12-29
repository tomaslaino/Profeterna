'use strict';

// ---------- protokollets baksida: utvärderingen ----------
//
// Användarens val 2026-12-27 (förslag A): Vänd bladet under protokollet (protokollet i rum.js) vänder på det, och
// på baksidan står varför gänget missade de matcher de missade, vilka tecken på förhand de gick förbi, och lärdomarna
// som går vidare till nästa analyser. Det går både på pulten och från korktavlan, där protokollet hänger när
// nästa kupong har kommit.
//
// Användarens val 2026-12-29 (förslag B, "Just nu faller det lite platt"): baksidan är en översikt (html) med en rubrik per
// miss och tecknen i rödpenna, och ett klick på missen lägger fram matchens eget blad i samma ställe (match):
//   - vad som hände, på skrivmaskin
//   - skotten minut för minut: hemmalaget uppåt och bortalaget nedåt, långa streck inifrån straffområdet, en prick för mål
//   - vågen: det som talade för lagen före avspark, det tydligaste överst (src/analyser/parametrar.mjs), med balken åt det
//     håll där det vägde tyngst, och en ring kring det som gänget gick förbi och som syntes i matchen
//   - tecknen i rödpenna, och sist det som talade för gängets tips
//
// Texterna är färdiga: iMacen skriver dem efter omgången (src/analyser/utvardering.mjs, data/utvardering.json).
// Fanns inget tecken står domen där i stället (Otur, Rimligt, Chansning), uträknad ur chanserna före avspark. En omgång
// utan utvärdering har ingen baksida. Det maskinskrivna är vad som hände i matchen, och rödpennan är vad gänget hade kunnat
// se: överst slutsatsen om hela omgången, och sedan tecknen i varje match.
//
// Lärdomarna har samma form (2026-12-28, användaren: "Jag fattar ingenting av lärdomarna"): rådet i rödpenna under samma
// ord som i matcherna, och under det hur det faktiskt gick, på skrivmaskin: "Favoriten förlorade 5 av 10 sådana matcher.
// Normalt är 3 av 10."

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RumUtvardering = factory();
})(typeof self !== 'undefined' ? self : this, () => {
  // (samma ord som slag och domar i config/utvardering.js)
  const SLAG = {
    trotthet: 'Vilan', slitna: 'Speltiden', resan: 'Resan', planen: 'Planen', vadret: 'Vädret', grannar: 'Grannmötet',
    tranare: 'Tränarbytet', elvan: 'Laguttagningen', backlinjen: 'Backlinjen', borta: 'Frånvaron', tillbaka: 'Återkomsten',
    malskytten: 'Målskytten', malvakten: 'Målvakten', bank: 'Inhopparna', form: 'Formen', sviten: 'Sviten', spelet: 'Spelet',
    tur: 'Turen', spelschemat: 'Spelschemat', nivan: 'Nivån', motstand: 'Motståndet', uppstallning: 'Uppställningen',
    bollen: 'Bollinnehavet', inlagg: 'Inläggen', kanten: 'Kanten', fasta: 'Hörnorna', luften: 'Luftspelet',
    kontring: 'Kontringarna', lagena: 'Skottlägena', forst: 'Första målet', halvlekarna: 'Halvlekarna', slutet: 'Slutminuterna',
    korten: 'Korten', straffarna: 'Straffarna', domaren: 'Domaren', motena: 'Mötena', kryssen: 'Kryssen', laget: 'Tabelläget',
    nasta: 'Nästa match', oddsen: 'Oddsen', folket: 'Folket',
  };
  const DOM = { otur: 'Otur', rimligt: 'Rimligt', chansning: 'Chansning' };
  const IGEN = 5 * 60000;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // (källornas nummer hör till filen, inte till papperet)
  // (3-4-3 och 4–1 bryts inte över två rader)
  const text = (s) => esc(String(s || '').replace(/\s*\[[\d,\s]+\]/g, '')).replace(/\d+(?:[-–]\d+)+/g, '<span class="ub-hel">$&</span>');
  const tal = (x) => x.toFixed(1).replace('.', ',');
  const r1 = (x) => Math.round(x * 10) / 10;
  const streck = (s) => esc(String(s || '').replace(/(\d)-(\d)/, '$1–$2'));

  let fil = null;
  let bett = null;
  let nar = 0;
  // data/utvardering.json. id: omgången man vill se; saknas den frågas igen, högst var femte minut.
  // Går filen inte att läsa finns ingen baksida den gången.
  function hamta(id) {
    if (bett && ((fil && (!id || av(id))) || Date.now() - nar < IGEN)) return bett;
    nar = Date.now();
    bett = fetch('data/utvardering.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j && Array.isArray(j.omgangar)) fil = j; return fil; }, () => fil);
    return bett;
  }
  // Omgångens utvärdering, eller null.
  function av(id) {
    const o = fil && fil.omgangar.find((x) => x.id === id);
    return o && o.tecken ? o : null;
  }

  // Lärdomarna som de stod efter omgången: de som gällde då, och de som ströks då för att de inte höll. En som
  // ströks för att den aldrig gällde någon match har inte haft fel, och en som ströks redan när den föreslogs har aldrig
  // gällt, så de visas inte. Den som är yngre än omgången eller struken tidigare hör inte hit. (Omgångarnas id börjar med datumet.)
  function lardomar(id) {
    return ((fil && fil.lardomar) || []).filter((l) => l.fodd && l.fodd.omgang <= id)
      .map((l) => {
        const s = l.struken;
        const bort = s && s.omgang <= id;
        if (bort && (s.omgang !== id || s.varfor !== 'höll inte' || l.fodd.omgang === id)) return null;
        const prov = l.prov.filter((p) => p.omgang <= id);
        return { slag: l.slag, mening: l.mening || `${l.nar} ${l.da}`, facit: l.facit || 'Det stämde i {N} matcher.', struken: Boolean(bort), n: prov.length, ratt: prov.filter((p) => p.ratt).length, vantat: prov.reduce((a, p) => a + p.chans / 100, 0) };
      })
      .filter(Boolean)
      .sort((a, b) => a.struken - b.struken);
  }

  // (färre matcher än så säger ingenting om en lärdom)
  const MINST_FACIT = 3;
  // → html: hur det gick i matcherna som lärdomen gällde, bredvid det som är vanligt med sådana chanser (i hela matcher).
  function facit(l) {
    const vanligt = Math.round(l.vantat);
    return `${text(l.facit.replace('{N}', `${l.ratt} av ${l.n}`))} <span>Normalt är ${vanligt ? `${vanligt} av ${l.n}` : 'ingen'}.</span>`;
  }

  // Matchen i protokollet (RumBlock), som har lagens korta namn, och numret på kupongen.
  function raden(sum, x) {
    const r = sum.rader.find((y) => String(y.id) === String(x.id));
    const [h, b] = r ? [r.h, r.b] : String(x.match || '').split(' – ');
    return { nr: r ? r.nr : x.nr, h: h || '', b: b || '', mal: x.resultat || (r && r.mal) || '' };
  }
  const huvud = (r) => `<span class="ub-h"><u>${r.nr}</u><span>${esc(r.h)} – ${esc(r.b)}</span><em>${streck(r.mal)}</em></span>`;
  // Tecknen som gänget gick förbi. (Före den 29 december 2026 var det ett per miss.)
  const tecken = (m) => m.tecken || (m.annorlunda && m.slag ? [{ slag: m.slag, text: m.annorlunda }] : []);
  const avd = (namn) => `<span class="ub-r"><span class="ub-e">${namn}</span></span>`;
  const blad = (sum, tat, titel, inne) => `<span class="rum-block ub${tat ? ' tat' : ''}"><span class="rb-band"><small>Matchfixarna${sum.nr ? ` · Kupong ${sum.nr}` : ''}</small><b>${titel}</b></span><span class="ub-in">${inne}</span></span>`;

  // → html för baksidan: översikten. sum: protokollets sammanställning (RumBlock). tat: den smala.
  function html(sum, { tat = false } = {}) {
    const o = av(sum.id);
    if (!o) return '';
    const missar = o.missar.map((m, i) => `<button type="button" class="ub-miss" data-miss="${i}">${huvud(raden(sum, m))}` +
      `<span class="ub-mr">${text(m.rubrik)}</span><span class="ub-ord">${(tecken(m).length ? tecken(m).map((t) => SLAG[t.slag]) : [DOM[m.dom]]).filter(Boolean).map((x) => `<b>${x}</b>`).join('')}</span></button>`).join('');
    const traffar = (o.traffar || []).map((t) => `<span class="ub-tr">${huvud(raden(sum, t))}<span class="ub-t">${text(t.text)}</span></span>`).join('');
    const lard = lardomar(o.id).map((l) => `<span class="ub-l${l.struken ? ' s' : ''}"><span class="ub-p">${SLAG[l.slag] ? `<b>${SLAG[l.slag]}</b> ` : ''}${text(l.mening)}</span>` +
      `${l.n >= MINST_FACIT ? `<span class="ub-t">${facit(l)}</span>` : ''}</span>`).join('');
    return blad(sum, tat, 'Utvärdering', `<span class="ub-r"><span class="ub-e">Rätt</span><b>${o.tecken.ok} av ${o.tecken.n}</b><span class="ub-e">Väntat</span><b>${tal(o.tecken.vantat)}</b></span>` +
      (o.rubrik ? `<span class="ub-rub">${text(o.rubrik)}</span>` : '') + (o.slutsats ? `<span class="ub-p ub-s">${text(o.slutsats)}</span>` : '') +
      (missar ? avd('Missarna') + missar : '') + (traffar ? `${avd('Det som satt')}<span class="ub-g tr">${traffar}</span>` : '') +
      (lard ? `${avd('Lärdomar')}<span class="ub-g">${lard}</span>` : ''));
  }

  // Hur många missar omgången har, för pilarna mellan matchernas blad.
  const antal = (id) => { const o = av(id); return o ? o.missar.length : 0; };

  // → html för en miss: matchens eget blad. i: platsen bland missarna.
  function match(sum, i, { tat = false } = {}) {
    const o = av(sum.id);
    const m = o && o.missar[i];
    if (!m) return '';
    const r = raden(sum, m);
    const t = tecken(m);
    return blad(sum, tat, streck(r.mal), `<span class="ub-r"><span class="ub-e">Match ${r.nr}</span><b>${esc(r.h)} – ${esc(r.b)}</b><span class="ub-e">Vi tippade</span><b>${esc(m.gang)}</b></span>` +
      (m.rubrik ? `<span class="ub-rub">${text(m.rubrik)}</span>` : '') + `<span class="ub-t stor">${text(m.forklaring)}</span>` +
      skotten(m, r, tat) + vagen(m, r, t) +
      `<span class="ub-tk">${t.length ? t.map((x) => `<span class="ub-p"><b>${SLAG[x.slag] || ''}</b> ${text(x.text)}</span>`).join('') : `<span class="ub-p"><b>${DOM[m.dom] || ''}</b></span>`}</span>` +
      (m.emot ? `<span class="ub-t emot">${text(m.emot)}</span>` : ''));
  }

  // Lika varje gång bladet ritas: skrivmaskinens streck hamnar inte exakt på minuten.
  const skak = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) - 0.5; };
  // Skotten: [minut, 'h' | 'b', mål, inifrån straffområdet]. Halvlekarna har var sin linje.
  function skotten(m, r, tat) {
    if (!m.skott || !m.skott.length) return '';
    const [b, h, y] = [tat ? 363 : 626, 64, 32];
    const v = 12 + Math.max(r.h.length, r.b.length) * 6.7;
    const x = (t) => v + (Math.min(t, 90) / 90) * (b - v - 12) + (t > 45 ? 6 : 0);
    const rita = ([t, lag, mal, nara], i) => {
      const s = lag === 'h' ? -1 : 1;
      const xx = r1(x(t) + skak(i) * 2);
      return mal ? `<path class="mal" d="M${xx},${y + s * 2}V${y + s * 17}"/><circle cx="${xx}" cy="${y + s * 21}" r="5"/>` : `<path d="M${xx},${y + s * 2}V${y + s * (nara ? 17 : 8)}"/>`;
    };
    return `<svg class="ub-sk" viewBox="0 0 ${b} ${h}" aria-hidden="true"><path class="lin" d="M${r1(v)},${y}H${r1(x(45))}M${r1(x(45.01))},${y}H${r1(x(90))}"/>${m.skott.map(rita).join('')}` +
      `<text x="0" y="${y - 7}">${esc(r.h)}</text><text x="0" y="${y + 15}">${esc(r.b)}</text></svg>`;
  }

  // Vågen: tecknen före avspark, [tecknet, 'h' | 'b' | 'x' (laget det talar för), hur tydligt]. Ringen är kring dem som gänget
  // gick förbi, på den sida dit matchen gick: vinnarens, och vid oavgjort laget som gänget inte trodde på.
  const RADER = 7;
  const FULL = 3;
  function vagen(m, r, valda) {
    if (!m.vag || !m.vag.length) return '';
    const [mh, mb] = String(m.resultat).split(/[–-]/).map(Number);
    const hall = mh > mb ? 'h' : mh < mb ? 'b' : m.gang === '2' ? 'h' : m.gang === '1' ? 'b' : '';
    const ring = ([slag, lag]) => valda.some((t) => t.slag === slag) && (lag === 'x' || !hall || lag === hall);
    // (samma tecken kan stå två gånger för ett lag, ur det egna spelet och motståndarens: det tydligaste räcker)
    const unika = (lag) => m.vag.filter((v) => v[1] === lag && SLAG[v[0]]).sort((a, b) => b[2] - a[2]).filter((v, i, l) => l.findIndex((w) => w[0] === v[0]) === i);
    const sida = (lag) => {
      const l = unika(lag);
      const med = new Set(l.filter(ring).slice(0, RADER));
      for (const v of l) if (med.size < RADER) med.add(v);
      return l.filter((v) => med.has(v));
    };
    const [h, b] = [sida('h'), sida('b')];
    const vikt = (lag) => m.vag.reduce((a, v) => a + (v[1] === lag ? v[2] : 0), 0);
    const [vh, vb] = [vikt('h'), vikt('b')];
    const lut = vh + vb ? Math.max(-2.75, Math.min(2.75, ((vb - vh) / (vb + vh)) * 8.8)) : 0;
    const ord = (v) => `<i${ring(v) ? ' class="ring"' : ''}>${SLAG[v[0]]}</i>`;
    const cell = (v, lag) => `<span class="${lag}">${v ? `${ord(v)}<b style="width:${r1(Math.min(1, v[2] / FULL) * 100)}%"></b>` : ''}</span>`;
    const kryss = unika('x').filter(ring).map(ord).join('');
    return `<span class="ub-v"><span class="ub-vh"><em>${esc(r.h)}</em><em>${esc(r.b)}</em></span><span class="ub-vb"><i style="transform:rotate(${lut.toFixed(2)}deg)"></i></span>` +
      `<span class="ub-vg">${Array.from({ length: Math.max(h.length, b.length) }, (_, i) => cell(h[i], 'h') + cell(b[i], 'b')).join('')}</span>${kryss ? `<span class="ub-vx">${kryss}</span>` : ''}</span>`;
  }

  // Baksidan är samma papper som framsidan: lika hög (hojd, i bladets egna mått), och texten så stor som får plats.
  // Ryms den inte i minsta läsbara storlek (MINST, i fönstrets punkter när bladet är förstorat k gånger) blir bladet
  // längre och går att rulla. I telefonen är texten alltid lika stor.
  const MINST = 11.8;
  const TEXT = 11.6;
  const STORST = 1.16;
  function passa(blad, hojd, k) {
    const inre = blad.querySelector('.ub-in');
    if (!inre) return;
    blad.style.minHeight = `${hojd}px`;
    if (blad.classList.contains('tat')) return;
    let [a, b] = [Math.min(STORST, MINST / (TEXT * k)), STORST];
    const ryms = (z) => { inre.style.zoom = z.toFixed(3); return blad.offsetHeight <= hojd + 0.5; };
    if (ryms(b)) return;
    if (!ryms(a)) return;
    for (let i = 0; i < 6; i++) {
      const m = (a + b) / 2;
      if (ryms(m)) a = m; else b = m;
    }
    ryms(a);
  }

  return { hamta, av, lardomar, antal, html, match, passa };
});
