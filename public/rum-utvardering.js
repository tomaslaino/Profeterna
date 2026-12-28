'use strict';

// ---------- protokollets baksida: utvärderingen ----------
//
// Användarens val 2026-12-27 (förslag A): Vänd bladet under protokollet (protokollet i rum.js) vänder på det, och
// på baksidan står varför gänget missade de matcher de missade, vilka tecken på förhand de gick förbi, och lärdomarna
// som går vidare till nästa analyser. Det går både på pulten och från korktavlan, där protokollet hänger när
// nästa kupong har kommit.
//
// Texterna är färdiga: iMacen skriver dem efter omgången (src/analyser/utvardering.mjs, data/utvardering.json).
// Fanns inget tecken står domen där i stället (Otur, Rimligt, Chansning), uträknad ur chanserna före avspark. En omgång
// utan utvärdering har ingen baksida. Det maskinskrivna är vad som hände i matchen, och rödpennan är vad gänget hade kunnat
// se: överst slutsatsen om hela omgången, och sedan tecknet i varje match.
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
    trotthet: 'Vilan', tranare: 'Tränarbytet', elvan: 'Laguttagningen', tillbaka: 'Återkomsten', borta: 'Frånvaron',
    motstand: 'Motståndet', form: 'Formen', tur: 'Turen', slutet: 'Slutminuterna', laget: 'Läget',
  };
  const DOM = { otur: 'Otur', rimligt: 'Rimligt', chansning: 'Chansning' };
  const IGEN = 5 * 60000;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // (källornas nummer hör till filen, inte till papperet)
  const text = (s) => esc(String(s || '').replace(/\s*\[[\d,\s]+\]/g, ''));
  const tal = (x) => x.toFixed(1).replace('.', ',');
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

  // → html för baksidan. sum: protokollets sammanställning (RumBlock), som har lagens korta namn. tat: den smala.
  function html(sum, { tat = false } = {}) {
    const o = av(sum.id);
    if (!o) return '';
    const missar = o.missar.map((m) => {
      const r = sum.rader.find((x) => String(x.id) === String(m.id));
      return `<span class="ub-m"><span class="ub-h"><u>${r ? r.nr : m.nr}</u><span>${r ? `${esc(r.h)} – ${esc(r.b)}` : esc(m.match)}</span><em>${streck(m.resultat)}</em></span>` +
        `<span class="ub-t">${text(m.forklaring)}</span><span class="ub-p"><b>${esc(SLAG[m.slag] || DOM[m.dom] || '')}</b> ${text(m.annorlunda)}</span></span>`;
    }).join('');
    const lard = lardomar(o.id).map((l) => `<span class="ub-l${l.struken ? ' s' : ''}"><span class="ub-p">${SLAG[l.slag] ? `<b>${SLAG[l.slag]}</b> ` : ''}${text(l.mening)}</span>` +
      `${l.n >= MINST_FACIT ? `<span class="ub-t">${facit(l)}</span>` : ''}</span>`).join('');
    return `<span class="rum-block ub${tat ? ' tat' : ''}"><span class="rb-band"><small>Matchfixarna${sum.nr ? ` · Kupong ${sum.nr}` : ''}</small><b>Utvärdering</b></span>` +
      `<span class="ub-in"><span class="ub-r"><span class="ub-e">Rätt</span><b>${o.tecken.ok} av ${o.tecken.n}</b><span class="ub-e">Väntat</span><b>${tal(o.tecken.vantat)}</b></span>` +
      (o.slutsats ? `<span class="ub-p ub-s">${text(o.slutsats)}</span>` : '') +
      `<span class="ub-g">${missar}</span>${lard ? `<span class="ub-r"><span class="ub-e">Lärdomar</span></span><span class="ub-g">${lard}</span>` : ''}</span></span>`;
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

  return { hamta, av, lardomar, html, passa };
});
