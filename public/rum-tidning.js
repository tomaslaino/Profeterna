'use strict';

// ---------- Helgarderat ----------
//
// Tidningen Helgarderat: det supportrarna vet inför lördagens matcher. Det finns en enda tidning (2026-11-11,
// användarens önskemål: "Det ska alltså bara finnas en tidning"), och den ritas här, på pulten i tobaksaffären
// (tidningPult och tidningen i rum.js, och hos Hasse Backe, pultPapper i rum-hasse.js; sidan helgarderat.html togs
// bort med resten av den vanliga sidan 2026-11-28). Utseendet står i helgarderat.css. Tidningen är fem delar, inget mer (bestämt del
// för del samma dag, och familjesidan 2026-11-20):
//
//   Omslaget     på kupongens papper, utan bild (Kalenderbladet, 2026-11-13): numret och veckan, priset, namnet,
//                omgångens datum stort som ett kalenderblad (Inför Stryktipset, 14, november; två dagar under
//                varandra, 15 & 16) och devisen nertill.
//                100 × 140, förstorat med zoom: litet på pulten och så stort som ryms när tidningen läses (passa).
//                Alla andra sidor är lika
//                breda som omslaget och minst lika höga, på samma papper och i samma tryck (helgarderat.css).
//   Innehållet   efter omslaget (Förteckningen): en rad per match med numret, lagen och prickar till sidnumret och
//                matchbladets rubrik under, och sist familjesidan och sista sidan. Raden leder till sidan.
//   Matchbladen  ett uppslag (två sidor) per match, från sidan 2 (Affischen, 2026-11-13): till vänster matchens
//                affisch med numret, tavlan (lagen mot varandra med sköldarna, dagen och avsparken i omslagets
//                rutor), rubriken, sammanfattningen, vad som står på spel för vardera laget (2026-11-20) och
//                arenan; till höger lagens text efter varandra, med ett citat var under, och källorna (med en länk
//                till varje avsnitt, forumtråd och artikel).
//   Familjesidan det som har hänt i omgångens klubbar den här veckan (2026-11-20): tränare som kommer, går, leder
//                tillfälligt eller sitter löst, återseenden och besked som en klubb väntar på, ur
//                data/familjesidan.json. Bara när veckan har något att säga.
//   Sista sidan  Hasse Backes krönika, Vid sidan av (det udda om omgångens lag, som inte står i matchbladen) och
//                ett kåseri av en ny person varje vecka (Spalterna), ur data/sista-sidan.json. Utan den slutar tidningen med matchbladen.
//
// Det som förut stod i tidningen på pulten (Tipset med Tipsligan, Så mår tipslagen, Veckans analys och numret efter
// omgången med resultaten, betygen, skrällen och Hasses krönika) och sajtens baksida med källorna är borta: de ska
// finnas på andra ställen på sajten. Koden finns i historiken, före "Helgarderat: en enda tidning".
//
// Numret är data/poddsidor.json, som nattjobbet på iMacen skriver inför varje omgång, och det ligger kvar tills nästa
// kommer, också efter omgången. Nästa kommer med nästa kupong, innan matchbladen är skrivna. Utan det står provnumret (helgarderat/utkast.json, poddjobbets provomgång 2026-11-10).
// Tidningen har inga bilder sedan Affischen (2026-11-13). Familjesidan och sista sidan skriver samma nattjobb
// (src/analyser/familjesidan.mjs, src/analyser/sista-sidan.mjs).
// Inget här anropar någon språkmodell.
//
// RumTidning.hamta() → Promise: upplagan, eller null
// RumTidning.upplaga(data, prov, sista, familj) → upplagan (det som behövs för att rita tidningen), eller null
// RumTidning.tidning(upplaga) → html: omslaget, innehållet, matchbladen, familjesidan och sista sidan, i ett element med klassen hg
// RumTidning.uppslag(upplaga, id) → html: en matchs uppslag, eller '' (bredvid kupongen i handen, rum.js)
// RumTidning.forsta(upplaga) → omslaget ensamt, utan länkar (pulten). Utan upplaga står bara namnet.
// RumTidning.overst(upplaga) → raden överst på omslaget (Nr 1 · Vecka 46), som också står på löpsedeln (rum-affischer.js)
// RumTidning.omslag(upplaga) → omslagets och sista sidans ord som text, för Hasse Backes tidning (rum-hasse-tidning.js)
// RumTidning.passa(rot, bredd, hojd) ger tidningen dess storlek: omslaget så stort som ryms och alla sidor lika breda.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RumTidning = factory();
})(typeof self !== 'undefined' ? self : this, () => {
  const NAMN = 'Helgarderat';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const stor = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
  const lista = (l0) => {
    const l = [].concat(l0);
    return l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} och ${l.at(-1)}`;
  };
  // resultat och årtal (3–1, 2025–26) bryts inte vid tankstrecket
  const hel = (s) => String(s).replace(/(\d)–(\d)/g, '$1⁠–⁠$2');

  const TZ = 'Europe/Stockholm';
  const fDatum = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fDagMan = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, day: 'numeric', month: 'long' });
  const fDag = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, day: 'numeric' });
  const fMan = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, month: 'long' });
  const fVdag = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, weekday: 'short' });
  const fVdagLang = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, weekday: 'long' });
  const fTid = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
  const fKort = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, day: 'numeric', month: 'short' });
  const fYmd = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
  const giltig = (t) => Number.isFinite(Date.parse(t));
  const tid = (t) => fTid.format(new Date(t)).replace(':', '.');
  const iso = (d) => (typeof d === 'string' && /^\d{4}-\d\d-\d\d/.test(d) ? d.slice(0, 10) : '');
  const kortDatum = (d) => (giltig(d) ? fKort.format(new Date(d)).replace('.', '') : '');
  // 14 nov, och för ett datum från ett annat år 4 juni 2025 (förra klubbens supportrar: tråden när han gick)
  const medAr = (d) => (iso(d) && iso(d).slice(0, 4) !== fYmd.format(new Date()).slice(0, 4) ? `${kortDatum(d)} ${iso(d).slice(0, 4)}` : kortDatum(d));
  // lör 14 nov (över avsparken på matchbladets tavla)
  const dagen = (t) => (giltig(t) ? `${fVdag.format(new Date(t)).replace('.', '')} ${kortDatum(t)}` : '');

  // ---------- texterna ----------
  // Tidningens röst är torr och saklig. (npm run repliker kollar dem mot det som är underkänt.)
  const TEXT = {
    // Omslaget: numret, veckan och priset (tre kronor, tre rader: helgarderat), vad datumet gäller (Stryktipset när
    // omgången är dess, annars omgången) och devisen (2026-11-13, användarens val bland ett tjugotal förslag: torr på
    // ytan, och den som helgarderar har alltid rätt).
    forsta: {
      nr: (n) => `Nr ${n}`,
      vecka: (v) => `Vecka ${v}`,
      pris: '3 kr',
      prov: 'Provnummer',
      infor: { stryktipset: 'Inför Stryktipset', europatipset: 'Inför Europatipset', omgangen: 'Inför omgången' },
      // mellan omgångens två dagar på kalenderbladet (15 & 16), och mellan den första och sista när de är fler
      och: '&',
      till: 'till',
      devis: 'Sveriges säkraste tipstidning',
    },
    kupongen: {
      stryktipset: 'Stryktipset',
      europatipset: 'Europatipset',
      kupongen: 'Kupongen',
      utan: 'inget matchblad',
    },
    // Innehållet (Förteckningen): rubriken, och raderna till familjesidan och sista sidan med vad som står där.
    innehall: {
      titel: 'I detta nummer',
      familj: 'Familjesidan',
      sista: 'Sista sidan',
    },
    // Familjesidan (2026-11-20): etiketten överst och notisernas slag, i sidans ordning (src/analyser/familjesidan.mjs).
    familj: {
      titel: 'Familjesidan',
      slag: { valkommen: 'Välkommen', avflyttad: 'Avflyttad', tillforordnad: 'Tillförordnad', aterseende: 'Återseende',
        sitter_lost: 'Sitter löst', besked: 'I väntan på besked' },
    },
    // Sista sidan: krönikan, Vid sidan av och kåseriet.
    sista: {
      kronika: 'Krönika',
      vidSidanAv: 'Vid sidan av',
      kaseri: 'Kåseri',
    },
    // Matchbladen ur supportrarnas poddar, forum och insatta medier, klubben, lokaltidningen och motståndarens
    // intervju med en av lagets supportrar.
    poddar: {
      // Källans slag framför namnet: podden …, forumet …, intervjun i … (motståndarens medier) och (de insatta,
      // klubben och lokaltidningen) bara namnet.
      typord: { podd: 'podden', forum: 'forumet', media: '', lokal: '', motstand: 'intervjun i', forra: '' },
      rubrik: (h, b) => `${h}–${b}: det supportrarna vet`,
      // under tavlan, före arenan: numret på kupongen, och för en landskamp tävlingen och gruppen (Nations League ·
      // Grupp B4) där klubbarna inte har något (2026-11-13)
      match: (n) => `Match ${n}`,
      landskamp: (t, g) => [t, g ? `Grupp ${g}` : ''].filter(Boolean).map((x) => String(x).replace(/ /g, '\u00a0')).join('\u00a0· '),
      // över lagets text, som står efter varandra
      hemma: 'Hemma',
      borta: 'Borta',
      // på affischen under sammanfattningen: vad matchen betyder för vardera laget (2026-11-20)
      paSpel: 'Står på spel',
      ingen: 'Ingen supporterpodd, inget forum och inget från de insatta, klubben eller lokaltidningen att hämta något ur den här veckan.',
      kallorna: 'Källorna',
      // Källans namn som det står på sidan: forumet med ordet forumet framför, poddens namn utan undertiteln,
      // motståndarens intervju med intervjun i framför, förra klubbens supportrar med vem de skrev om (Owlstalk om
      // Murphy Cooper) och de insatta medierna, klubben och lokaltidningen med sitt eget namn.
      kalla: (k) => (k.typ === 'forum' ? `forumet ${k.podd}` : k.typ === 'motstand' ? `intervjun i ${k.podd}` : k.typ === 'forra' && k.om ? `${k.podd} om ${k.om}`
        : ['media', 'lokal', 'forra'].includes(k.typ) ? String(k.podd || '') : poddNamn(k.podd)),
      // efter citatet: det är översatt från engelska
      oversatt: 'översatt',
    },
  };

  // ---------- lagen ----------

  // Kortare lagnamn där raden är smal, som på kupongen (Papper.kort i papper.js).
  const KORT = { 'AFC Wimbledon': 'Wimbledon', 'Crewe Alexandra': 'Crewe', 'Sheffield Wednesday': 'Sheffield W', 'Sheffield United': 'Sheffield U', 'Milton Keynes Dons': 'MK Dons',
    'Preston North End': 'Preston', 'Accrington Stanley': 'Accrington', 'Queens Park Rangers': 'QPR', 'West Bromwich Albion': 'West Brom', 'Bristol City': 'Bristol City', 'Bristol Rovers': 'Bristol Rovers', 'Notts County': 'Notts County',
    'Manchester City': 'Man City', 'Manchester United': 'Man Utd', 'Tottenham Hotspur': 'Tottenham', 'Brighton & Hove Albion': 'Brighton', 'Wolverhampton Wanderers': 'Wolves',
    'Nottingham Forest': "Nott'm Forest", 'AFC Bournemouth': 'Bournemouth', 'Bosnien & Hercegovina': 'Bosnien' };
  const kort = (n) => KORT[n] || String(n || '').replace(/\s+(United|City|Town|Rovers|Athletic|County|Wanderers|Albion|Argyle|Hotspur)$/, '');
  // Adressen till lagets sköld (skoldar.js), eller ''.
  const skoldSrc = (lag) => (lag && typeof Skoldar !== 'undefined' && Skoldar.src ? Skoldar.src(lag) || '' : '');
  // Lagets sköld, gråskalig som tryck på papperet. Ett landslag har flaggan i sköldens ställe (data/skoldar.json har
  // den under lagets svenska namn), och den är bredare än hög (flagga, 2026-11-13).
  const skold = (lag, kl = '', flagga = false) => {
    const src = skoldSrc(lag);
    const k = [kl, flagga ? 'flagga' : ''].filter(Boolean).join(' ');
    return src ? `<img class="hg-skold${k ? ` ${k}` : ''}" src="${esc(src)}" alt="" width="40" height="40" decoding="async">` : '';
  };

  // ---------- numret ----------

  // Veckans nummer (ISO-veckan) för tiden t, i Stockholm.
  function vecka(t) {
    const [y, m, d] = fYmd.format(new Date(t)).split('-').map(Number);
    const dag = new Date(Date.UTC(y, m - 1, d));
    dag.setUTCDate(d + 4 - (dag.getUTCDay() || 7));
    return Math.ceil(((dag - Date.UTC(dag.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
  }
  // Helgarderats nummer för tiden t: det första numret är veckan med lördagen den 14 november 2026 (Nr 1), och sedan
  // ett nummer i veckan, räknat på veckorna (måndag–söndag) där omgången börjar. Provnumret är ett nollnummer (Nr 0).
  // → numret, eller null före det första
  const FORSTA = Date.UTC(2026, 10, 9);
  function nummer(t) {
    const [y, m, d] = fYmd.format(new Date(t)).split('-').map(Number);
    const dag = new Date(Date.UTC(y, m - 1, d));
    const mandag = dag.getTime() - ((dag.getUTCDay() + 6) % 7) * 864e5;
    const n = Math.round((mandag - FORSTA) / (7 * 864e5)) + 1;
    return n >= 1 ? n : null;
  }
  // Upplagans nummer, första dag och dagar: { nr, dag, dagar }, nr null före det första numret (provnumret 0) och dag
  // null utan tider. Dagarna är omgångens alla dagar i ordning (dagar i upplagan), eller bara den första.
  // Ett nummer som filen har (nummer, som nattjobbet räknar på de nummer som har kommit ut) går före veckan
  // (2026-11-16: Stryktipset lördag och Europatipset söndag samma vecka blev annars båda Nr 1).
  function numret(u) {
    const dag = u && Number.isFinite(u.lordag) ? new Date(u.lordag) : null;
    const dagar = u && Array.isArray(u.dagar) && u.dagar.length ? u.dagar.map((t) => new Date(t)) : dag ? [dag] : [];
    return { dag, dagar, nr: !u ? null : u.prov ? 0 : u.nummer >= 1 ? u.nummer : dag ? nummer(dag) : null };
  }
  // Omgångens datum i ord: lördag 14 november för en dag, 15 och 16 november för två och 14–16 november för fler (med
  // båda månaderna när den går över ett månadsskifte: 31 oktober och 1 november). → text, '' utan tider
  function datumOrd(dagar) {
    if (!dagar.length) return '';
    const [a, b] = [dagar[0], dagar.at(-1)];
    if (dagar.length === 1) return `${fVdagLang.format(a)} ${fDagMan.format(a)}`;
    const mellan = dagar.length === 2 ? ' och ' : '–';
    return fMan.format(a) === fMan.format(b) ? `${fDag.format(a)}${mellan}${fDagMan.format(b)}` : `${fDagMan.format(a)}${mellan}${fDagMan.format(b)}`;
  }
  // Kalenderbladet på omslaget: vad datumet gäller, dagen eller de två dagarna (den första och den sista när omgången
  // har fler), vad som står mellan dem och månaden (oktober – november över ett månadsskifte). → blad, null utan tider
  function kalender(u) {
    const { dagar } = numret(u);
    if (!dagar.length) return null;
    const [a, b] = [dagar[0], dagar.at(-1)];
    const manad = fMan.format(a) === fMan.format(b) ? fMan.format(a) : `${fMan.format(a)} – ${fMan.format(b)}`;
    return { infor: inforSpel(u), dagar: dagar.length > 1 ? [fDag.format(a), fDag.format(b)] : [fDag.format(a)],
      mellan: dagar.length > 2 ? TEXT.forsta.till : TEXT.forsta.och, manad, ord: datumOrd(dagar) };
  }
  // Sidhuvudets högra del på alla sidor efter omslaget: Nr 1 · lördag 14 november, samma datum som omslaget (A,
  // Rutorna, 2026-11-11; Nr 2 · 15 och 16 november när omgången spelas två dagar). Förut stod matchbladens datum där
  // (dagen då de skrevs) och veckan på innehållet.
  function huvudet(u) {
    const { nr, dagar } = numret(u);
    return [nr != null ? TEXT.forsta.nr(nr) : '', dagar.length ? datumOrd(dagar) : u.datumText].filter(Boolean).join(' · ');
  }

  // ---------- supportrarnas texter och källor ----------

  // "The Tilehurst End - A Reading FC Podcast" → "The Tilehurst End"
  const poddNamn = (n) => String(n || '').split(/\s+[-–|:]\s+/)[0].trim() || String(n || '');
  const kallansNamn = (k) => (k.typ === 'podd' ? poddNamn(k.podd) : k.typ === 'forra' && k.om ? `${k.podd} om ${k.om}` : String(k.podd || ''));
  // Lagets text: artikelns stycken (text), och för ett äldre nummer uppgifterna som löptext, ett stycke per ämne.
  function poddText(d) {
    if (d && Array.isArray(d.text) && d.text.some((x) => x && String(x).trim())) return d.text.map((x) => String(x || '').trim()).filter(Boolean);
    return ((d && d.grupper) || []).map((g) => (g.punkter || []).filter((p) => p && p.t).map((p) => String(p.t).trim()).join(' ')).filter(Boolean);
  }
  const harInnehall = (d) => poddText(d).length > 0;
  // Lagets källor i underlagets ordning (poddarna, forumet, de insatta, klubben och lokaltidningen, intervjun), var
  // och en en gång med alla sina datum, länken till varje datums avsnitt, tråd eller artikel (lankar) och till den
  // senaste (adress). → [{ podd, typ, adress, datum: [...], lankar: { datum: adress } }]
  function poddKallor(d) {
    const kallor = [];
    for (const k of ((d && d.kallor) || []).filter((y) => y && y.podd)) {
      const typ = ['forum', 'media', 'lokal', 'motstand', 'forra'].includes(k.typ) ? k.typ : 'podd';
      const om = typ === 'forra' && k.om ? String(k.om) : null;
      let x = kallor.find((y) => y.typ === typ && y.podd === k.podd && y.om === om);
      if (!x) kallor.push((x = { podd: k.podd, typ, om, adress: null, datum: [], lankar: {}, senast: '' }));
      const dt = iso(k.datum);
      if (dt && !x.datum.includes(dt)) x.datum = [...x.datum, dt].sort();
      if (dt && k.adress && !x.lankar[dt]) x.lankar[dt] = k.adress;
      if (k.adress && (!x.adress || dt >= x.senast)) x.adress = k.adress;
      if (dt > x.senast) x.senast = dt;
    }
    return kallor;
  }
  const lank = (adress, html) => `<a href="${esc(adress)}" target="_blank" rel="noopener">${html}</a>`;
  // ['2026-11-02', '2026-11-09'] → "2 och 9 nov", ['2026-10-28', '2026-11-03'] → "28 okt och 3 nov". Ett datum från
  // ett annat år får året (förra klubbens supportrar: tråden när han gick, "12 maj 2025"). Med lankar går varje
  // datum till sitt avsnitt, sin tråd eller artikel. → html
  function datumen(l0, lankar = null) {
    const l = [...new Set([].concat(l0).map(iso).filter(Boolean))].sort();
    const d = l.map(medAr);
    const man = d.map((x) => x.split(' ').slice(1).join(' '));
    const samma = man.every((m) => m === man[0]);
    return lista(d.map((x, i) => {
      const t = esc(samma && i < d.length - 1 ? x.split(' ')[0] : x);
      return lankar && lankar[l[i]] ? lank(lankar[l[i]], t) : t;
    }));
  }
  // Källorna som text: podden SK3 TV (9 nov) och forumet Owlstalk (2 och 10 nov). Med länkar (2026-11-11: baksidan
  // med källorna togs bort, och länkarna står här i stället): en källa med ett enda avsnitt, en tråd eller artikel har
  // länken på namnet, och en med flera på varje datum. → html
  function poddKallText(kallor, lankar = false) {
    const T = TEXT.poddar;
    return lista(kallor.map((k) => {
      const namn = esc(kallansNamn(k));
      const pa = lankar ? new Set(k.datum.map((dt) => k.lankar[dt]).filter(Boolean)) : new Set();
      const a = lankar && k.adress && pa.size < 2 ? lank(k.adress, namn) : namn;
      return `${T.typord[k.typ] ? `${esc(T.typord[k.typ])} ` : ''}${a}${k.datum.length ? ` (${datumen(k.datum, pa.size > 1 ? k.lankar : null)})` : ''}`;
    }));
  }
  // Sidans citat (redaktören väljer högst ett, och bara när det säger något): { sagt, vem, podd, typ, datum }
  // → { sagt, vem: "Stevie, The Wednesday Week, 9 nov" } eller null
  // Ett citat som redan var på svenska (SVT, Aftonbladet) har oversatt: false och står utan (översatt).
  function poddCitat(c) {
    if (!c || !c.sagt) return null;
    return { sagt: c.sagt, vem: stor([c.vem, c.podd ? TEXT.poddar.kalla(c) : '', medAr(iso(c.datum))].filter(Boolean).join(', ')), oversatt: c.oversatt !== false };
  }

  // ---------- upplagan ----------

  // Sista sidan (data/sista-sidan.json) när den är skriven för samma omgång och har allt den ska.
  function sistaSidan(x, omgang) {
    if (!x || String(x.omgang || '') !== omgang) return null;
    const text = (t) => t && t.rubrik && Array.isArray(t.stycken) && t.stycken.some(Boolean);
    return text(x.kronika) && text(x.kaseri) ? { kronika: x.kronika, kaseri: x.kaseri, sidan: (x.sidan || []).filter((n) => n && n.text) } : null;
  }
  // Familjesidan (data/familjesidan.json) när den är skriven för samma omgång och har minst två notiser av kända slag.
  function familjSidan(x, omgang) {
    if (!x || String(x.omgang || '') !== omgang || !x.rubrik) return null;
    const S = TEXT.familj.slag;
    const notiser = (Array.isArray(x.notiser) ? x.notiser : []).filter((n) => n && S[n.slag] && n.namn && n.text);
    return notiser.length >= 2 ? { rubrik: String(x.rubrik), notiser } : null;
  }
  // Det som behövs för att rita tidningen, ur numret (data/poddsidor.json eller provnumret, prov), familjesidan
  // (data/familjesidan.json) och sista sidan (data/sista-sidan.json). Kupongen är omgångens alla matcher i
  // kupongens ordning (data.matcher, också de utan matchblad), var och en med sitt matchblad om den har ett.
  // Matchbladen är uppslag med två sidor var, från sidan 2 (sida: vänstersidan, alltid jämn), och familjesidan och
  // sista sidan kommer efter dem (familjNr, sistaNr). Ett nummer kommer ut med kupongen, innan matchbladen är skrivna
  // (2026-11-17), och har då bara omslaget och innehållet, med matcherna bleka tills deras blad kommer.
  // → upplagan, eller null när numret varken har matcher eller matchblad
  function upplaga(data, prov = false, sista = null, familj = null) {
    const sidor = ((data && data.sidor) || []).filter((s) => s && Array.isArray(s.delar) && s.delar.some(harInnehall)).sort((a, b) => a.nr - b.nr);
    const l = data && Array.isArray(data.matcher) && data.matcher.length ? data.matcher : sidor;
    if (!l.length) return null;
    const blad = new Map(sidor.map((s) => [String(s.id), s]));
    const kupongen = l.map((x, i) => {
      const s = blad.get(String(x.id)) || null;
      const lag = s && s.lag ? s.lag : String(x.match || '').split(/\s+[–-]\s+/);
      return { nr: x.nr || i + 1, lag, avspark: x.avspark || (s && s.avspark) || null, sida: s };
    }).sort((a, b) => a.nr - b.nr);
    const tider = kupongen.map((m) => Date.parse(m.avspark)).filter(Number.isFinite).sort((a, b) => a - b);
    // den första avsparken varje dag, i Stockholm
    const perDag = new Map();
    tider.forEach((t) => { const k = fYmd.format(new Date(t)); if (!perDag.has(k)) perDag.set(k, t); });
    const u = {
      prov: Boolean(prov),
      omgang: String(data.omgang || ''),
      // numret och spelet, när filen har dem (nattjobbet, src/analyser/poddar.mjs)
      nummer: Number.isInteger(data.nummer) ? data.nummer : null,
      spel: data.spel && data.spel.namn ? String(data.spel.namn) : '',
      sidor,
      kupongen,
      // omgångens första dag, och alla dess dagar (2026-11-16: Europatipset 2625 spelades söndag 15 och måndag 16
      // november, och omslaget visade bara den 15)
      lordag: tider.length ? tider[0] : NaN,
      dagar: [...perDag.values()],
      datumText: giltig(data.uppdaterad) ? fDatum.format(new Date(data.uppdaterad)) : '',
      sida: new Map(sidor.map((s, i) => [s.nr, 2 * i + 2])),
      // familjesidan bara när numret har matchblad (den är skriven ur dem)
      familj: sidor.length ? familjSidan(familj, String(data.omgang || '')) : null,
      sista: sistaSidan(sista, String(data.omgang || '')),
    };
    u.familjNr = u.familj ? 2 * sidor.length + 2 : null;
    u.sistaNr = 2 * sidor.length + 2 + (u.familj ? 1 : 0);
    return u;
  }
  // Numret: veckans, och utan det provnumret. → Promise: upplagan, eller null
  const hamtaJson = (url) => fetch(url, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  function hamta() {
    return Promise.all([hamtaJson('data/poddsidor.json'), hamtaJson('data/sista-sidan.json'), hamtaJson('data/familjesidan.json')])
      .then(([veckans, sista, familj]) => upplaga(veckans, false, sista, familj) || hamtaJson('helgarderat/utkast.json').then((x) => upplaga(x, true)));
  }

  // ---------- omslaget ----------

  // Raden överst till vänster, numret och veckan (Nr 1 · Vecka 46): också på löpsedeln (rum-affischer.js), som är
  // samma nummer som tidningen på pulten. Utan upplaga, eller utan tider, så mycket som går att säga.
  function overst(u) {
    const { nr, dag } = numret(u);
    return [nr != null ? TEXT.forsta.nr(nr) : '', dag ? TEXT.forsta.vecka(vecka(dag)) : ''].filter(Boolean).join(' · ');
  }
  // Omslaget, 100 × 140: Kalenderbladet (2026-11-13, användarens val F, Lördagen, bland fyra minimalistiska skisser:
  // "något mer minimalistiskt - kanske bara tidningsnumret eller något dylikt istället för de där ikryssade rutorna?",
  // och sedan: "byta ut texten där nere … mot en devis" och "Inför stryktipset den 14 november - fast på ett snyggare
  // sätt"). På kupongens papper och utan bild: numret, veckan och priset maskinskrivna överst, namnet tryckt i
  // terrakotta över ett streck, och i mitten omgångens datum som ett kalenderblad, dagen stor mellan två etiketter
  // (Inför Stryktipset ovanför, månaden under; Inför omgången när omgången inte är Stryktipsets). En omgång på två
  // dagar har dem under varandra, lite mindre, med ett kursivt & mellan två korta streck (15 & 16; 2026-11-16,
  // användarens önskemål: "Förstasidan borde alltså ha 15 + 16 på ett passande grafiskt designsätt"), och en på fler
  // den första och den sista med till mellan. Nertill devisen, kursiv som tidningens citat. I tidningen (lankar) går kalenderbladet till innehållet; på pulten ligger omslaget i
  // en länk och har inga egna. Utan upplaga, eller utan tider, står namnet och devisen.
  // Förut (2026-11-11, C, Helgarderingen) rutorna 1, X och 2 ikryssade med pennan i mitten, lördagens datum under
  // namnet och den första matchen med sin rubrik nertill. Skisserna som inte valdes: först A Kvällstidningen, B
  // Tipsbladet, C Matchprogrammet och D Fanzinet, sedan E Numret (numret stort i mitten), G Rubriken och H Bara namnet.
  function forsta(u, lankar = false) {
    const G = TEXT.forsta;
    const { nr } = numret(u);
    const over = overst(u);
    const k = u ? kalender(u) : null;
    let mitt = '<div class="hf-mitt"></div>';
    if (k) {
      const dagen = k.dagar.length > 1
        ? `<span class="hf-dagar"><span class="hf-dag">${esc(k.dagar[0])}</span><i class="hf-och">${esc(k.mellan)}</i><span class="hf-dag">${esc(k.dagar[1])}</span></span>`
        : `<span class="hf-dag">${esc(k.dagar[0])}</span>`;
      const inne = `<span class="hf-et">${esc(k.infor)}</span>${dagen}<span class="hf-et">${esc(k.manad)}</span>`;
      mitt = lankar ? `<a class="hf-mitt" href="#hg-kupongen" aria-label="${esc(`${k.infor} ${k.ord}: ${TEXT.innehall.titel}`)}">${inne}</a>`
        : `<div class="hf-mitt">${inne}</div>`;
    }
    return `<div class="hf-forsta" aria-label="${NAMN}${nr != null ? ` nr ${nr}` : ''}">` +
      `<div class="hf-linje"><span>${esc(over)}</span>${u && u.prov ? `<em>${esc(G.prov)}</em>` : ''}<span>${esc(G.pris)}</span></div>` +
      `<div class="hf-namn">${NAMN}</div>` + mitt + `<p class="hf-devis">${esc(G.devis)}</p>` +
      '<span class="hf-blad"></span><span class="hf-yta"></span></div>';
  }
  // Omslaget och sista sidan som text, för Hasse Backes tidning, som trycker dem själv på sitt papper (rum-hasse-tidning.js):
  // samma ord som forsta och sista här. Omslaget är Kalenderbladet (blad: vad datumet gäller, dagen eller de två
  // dagarna, vad som står mellan dem och månaden; null utan tider) med devisen nertill. Utan sista sidan står innehållet där (Hasse läser dem från baksidan). Utan upplaga
  // null.
  function omslag(u) {
    if (!u) return null;
    const G = TEXT.forsta;
    const blad = kalender(u);
    const S = u.sista;
    return {
      namn: NAMN,
      over: overst(u),
      prov: u.prov ? G.prov : '',
      pris: G.pris,
      blad: blad ? { infor: blad.infor, dagar: blad.dagar, mellan: blad.mellan, manad: blad.manad } : null,
      devis: G.devis,
      huvudet: huvudet(u),
      sista: S ? { nr: u.sistaNr, kronika: S.kronika, kaseri: S.kaseri, rubriker: TEXT.sista } : null,
      innehall: {
        titel: TEXT.innehall.titel,
        rader: u.kupongen.map((m) => ({ nr: m.nr, lagen: `${kort((m.lag || [])[0])} – ${kort((m.lag || [])[1])}`,
          rubrik: m.sida ? m.sida.rubrik || TEXT.poddar.rubrik(m.lag[0], m.lag[1]) : '', sida: m.sida ? u.sida.get(m.sida.nr) : null })),
      },
    };
  }
  // Tidningens storlek (pulten i rum.js): omslaget förstorat k gånger, och alla andra ark
  // lika breda och minst lika höga (--hg-k i helgarderat.css; 2026-11-11, användarens önskemål: "sidorna ska vara
  // konkordanta med varandra"). Så stort som ryms: högst bredden, och så högt att det mesta av omslaget syns på
  // skärmen, men inte smalare än 600 px, så att matchbladets två spalter får plats, och inte bredare än 760. Papperets
  // mönster delas med förstoringen (--zz), så att de är lika fina som på pulten.
  // Matchbladens uppslag (2026-11-11) står med sidorna bredvid varandra (klassen hg-tva) när två sidor ryms på hela
  // bredden (hel, annars bredd) och är minst 600 px breda, och då krymper alla sidor hellre än att uppslaget delas.
  // Annars står sidorna under varandra, som i telefonen.
  function passa(rot, bredd, hojd, hel = bredd) {
    if (!rot) return;
    let k = Math.max(1, Math.min(bredd / 100, 7.6, Math.max((hojd - 86) / 140, 6)));
    const tva = Math.min(k, hel / 200) >= 6;
    if (tva) k = Math.min(k, hel / 200);
    rot.classList.toggle('hg-tva', tva);
    rot.style.setProperty('--hg-k', k.toFixed(3));
    const f = rot.querySelector('.hg-omslaget .hf-forsta');
    if (!f) return;
    f.style.zoom = k.toFixed(3);
    f.style.setProperty('--zz', k.toFixed(3));
  }

  // ---------- kupongen ----------

  // Gängets omgång är Stryktipsets när den har ett nummer därifrån (2026-11-07-st4978) eller tretton matcher,
  // Europatipsets när numret är därifrån (2026-11-15-et2625). Spelet i filen (spel.namn) går före: Europatipset 2625
  // fick id:t 2026-11-15-v65ft4 och har tretton matcher.
  const spelet = (u) => (/^europatipset$/i.test(u.spel) || (!u.spel && /-et\d+$/.test(u.omgang)) ? TEXT.kupongen.europatipset
    : /^stryktipset$/i.test(u.spel) || (!u.spel && (/-st\d+$/.test(u.omgang) || u.kupongen.length === 13)) ? TEXT.kupongen.stryktipset : TEXT.kupongen.kupongen);
  const inforSpel = (u) => {
    const sp = spelet(u);
    return sp === TEXT.kupongen.stryktipset ? TEXT.forsta.infor.stryktipset
      : sp === TEXT.kupongen.europatipset ? TEXT.forsta.infor.europatipset : TEXT.forsta.infor.omgangen;
  };
  // Innehållet (2026-11-11, användarens val A, Förteckningen, bland fyra skisser: "Stryktipssidan ska ju egentligen
  // vara en innehållssida för tidningen … snyggt och minimalistiskt"): tidningens namn och numret överst, rubriken och
  // en rad per match med numret, lagen, prickar till sidnumret och matchbladets rubrik under, och sist sista sidan med
  // vad som står där. Hela raden leder till sidan; en match utan matchblad är blek och har inget sidnummer. Förut
  // Uppställningen (Stryktipset på rött band, lagen mot varandra med sköldarna), som inte sa var något stod.
  function kupong(u) {
    const I = TEXT.innehall;
    const rad = (nr, namn, rub, sida) => {
      const inne = `<b class="hg-i-nr">${nr}</b><span class="hg-i-lag">${namn}</span><i class="hg-i-pr"></i><b class="hg-i-s">${sida || ''}</b>` +
        (rub ? `<em class="hg-i-rub">${esc(hel(rub))}</em>` : '');
      return sida ? `<li><a href="#hg-sida-${sida}">${inne}</a></li>`
        : `<li class="utan"><div>${inne}<span class="hg-sr"> (${esc(TEXT.kupongen.utan)})</span></div></li>`;
    };
    const rader = u.kupongen.map((m) => {
      const lag = m.lag || [];
      const rub = m.sida ? m.sida.rubrik || TEXT.poddar.rubrik(lag[0], lag[1]) : '';
      return rad(m.nr, `${esc(kort(lag[0]))} – ${esc(kort(lag[1]))}`, rub, m.sida ? u.sida.get(m.sida.nr) : null);
    }).join('');
    const S = u.sista;
    const efter = (u.familj ? rad('', esc(I.familj), u.familj.rubrik, u.familjNr) : '') +
      (S ? rad('', esc(I.sista), [S.kronika.av, S.sidan.length ? TEXT.sista.vidSidanAv : '', S.kaseri.av].filter(Boolean).join(' · '), u.sistaNr) : '');
    return `<section class="hg-kupong" id="hg-kupongen" aria-label="${esc(I.titel)}"><header class="hg-i-hd"><a href="#hg-forsta">${NAMN}</a><span>${esc(huvudet(u))}</span></header>` +
      `<h2 class="hg-i-titel">${esc(I.titel)}</h2><ol>${rader}</ol>${efter ? `<ol class="hg-i-sista">${efter}</ol>` : ''}</section>`;
  }

  // ---------- familjesidan ----------

  // Familjesidan (2026-11-20, användarens val C bland sex skisser, när tidningen skulle få "mer information - som
  // självklart inte är statistik som redan finns på datorn"): det som har hänt i omgångens klubbar den här veckan, som
  // en dagstidnings familjesida. Etiketten och rubriken överst, sedan Välkommen, Avflyttad, Tillförordnad och Återseende
  // i var sin ruta med klubbens sköld, slaget, namnet och texten som fortsätter efter namnet (två rutor i bredd på
  // datorn, och den sista över hela bredden när de är udda), och sist Sitter löst och I väntan på besked som listor
  // över hela bredden. Klubbens namn står i listan när namnet är en person.
  function familj(u) {
    const F = u.familj;
    const S = TEXT.familj.slag;
    const nr = u.familjNr;
    const LISTOR = ['sitter_lost', 'besked'];
    const ordning = Object.keys(S);
    const rutor = F.notiser.filter((n) => !LISTOR.includes(n.slag)).sort((a, b) => ordning.indexOf(a.slag) - ordning.indexOf(b.slag));
    const ruta = (n, i) => `<div class="hg-f-ruta${rutor.length % 2 && i === rutor.length - 1 ? ' hg-f-bred' : ''}">${skold(n.lag, 'hg-f-skold')}` +
      `<span class="hg-f-slag">${esc(S[n.slag])}</span><b class="hg-f-namn">${esc(n.namn)}</b><p>${esc(hel(n.text))}</p></div>`;
    const listor = LISTOR.map((sl) => [sl, F.notiser.filter((n) => n.slag === sl)]).filter(([, l]) => l.length).map(([sl, l]) =>
      `<div class="hg-f-ruta hg-f-bred hg-f-lista"><span class="hg-f-slag">${esc(S[sl])}</span><ul>${l.map((n) =>
        `<li><b>${esc(n.namn)}</b>${n.namn !== n.lag && kort(n.namn) !== kort(n.lag) ? ` <i>${esc(kort(n.lag))}</i>` : ''} ${esc(hel(n.text))}</li>`).join('')}</ul></div>`).join('');
    return `<section class="hg-ark hg-sida hg-familj" id="hg-sida-${nr}" aria-label="Sidan ${nr}: ${esc(TEXT.familj.titel)}">${folio(u, nr)}` +
      `<p class="hg-etikett">${esc(TEXT.familj.titel)}</p><h2 class="hg-rub">${esc(hel(F.rubrik))}</h2>` +
      `<div class="hg-f-grid">${rutor.map(ruta).join('')}${listor}</div></section>`;
  }

  // ---------- sista sidan ----------

  // Sista sidan (2026-11-11, användarens önskemål: "någon kort krönika av Hasse Backe och bara allmän
  // intressant/alternativ spännande information … som du inte har skrivit om i bladet … nåt kort kåseri av någon
  // person", och val 1, Spalterna, bland tre skisser): Hasse Backes krönika i två spalter med porträttet vid namnet och
  // en röd anfang, Vid sidan av i en smal spalt bredvid med källan efter varje notis, och kåseriet under krönikan, med
  // kåsörens namn och vem hen är sist (en ny varje vecka; före det Ombudet, som inte har något om). Sedan Ett tryck
  // (samma kväll) står Krönika och Kåseri som etiketter (hg-etikett) över porträttet och rubriken, som lagen i
  // matchbladen.
  function sista(u) {
    const S = u.sista;
    const T = TEXT.sista;
    const nr = u.sistaNr;
    const stycken = (l) => l.filter(Boolean).map((p) => `<p>${esc(hel(p))}</p>`).join('');
    const notiser = S.sidan.map((n) => `<li><b>${esc(kort(n.lag))}</b> ${esc(hel(n.text))}` +
      (n.kalla && n.kalla.url ? ` <span class="hs-kalla">${lank(n.kalla.url, esc(n.kalla.source || ''))}</span>` : '') + '</li>').join('');
    return `<section class="hg-ark hg-sida hg-sista" id="hg-sida-${nr}" aria-label="Sidan ${nr}: ${esc(TEXT.innehall.sista)}">${folio(u, nr)}<div class="hs-grid">` +
      `<article class="hs-kronika"><p class="hg-etikett">${esc(T.kronika)}</p><div class="hs-by"><span class="hs-portratt" aria-hidden="true"></span><b>${esc(S.kronika.av)}</b></div>` +
      `<h2 class="hg-rub">${esc(hel(S.kronika.rubrik))}</h2><div class="hs-text">${stycken(S.kronika.stycken)}</div>` +
      `<section class="hs-kaseri"><p class="hg-etikett">${esc(T.kaseri)}</p><h3>${esc(hel(S.kaseri.rubrik))}</h3>` +
      `<div class="hs-ktext">${stycken(S.kaseri.stycken)}<p class="hs-sign">${esc(S.kaseri.av)}${S.kaseri.om ? `<span>${esc(stor(S.kaseri.om))}</span>` : ''}</p></div></section></article>` +
      (notiser ? `<aside class="hs-sido"><h4>${esc(T.vidSidanAv)}</h4><ul>${notiser}</ul></aside>` : '') + '</div></section>';
  }

  // ---------- matchbladen ----------

  // Sidhuvudet som i en tidning: sidnumret ytterst, namnet (tillbaka till omslaget) och numret med lördagen (huvudet).
  const folio = (u, nr) => `<div class="hg-folio${nr % 2 ? ' h' : ''}"><b>${nr}</b><a href="#hg-forsta">${NAMN}</a><span>${esc(huvudet(u))}</span></div>`;
  // c: { sagt, vem } (poddCitat). Citaten är översatta från engelska, och det står efter namnet.
  const citat = (c) => `<blockquote class="hg-citat"><p>”${esc(hel(c.sagt))}”</p><cite>${esc(c.vem)}${c.oversatt === false ? '' : ` (${esc(TEXT.poddar.oversatt)})`}</cite></blockquote>`;
  // Lagets stycken som html, med personerna (namn: spelarna och tränaren som redaktören säger står i texten) i fetstil
  // första gången de nämns. De längsta namnen först, så att Max Lowe blir fet och inte bara Lowe.
  function fetaNamn(stycken, namn) {
    const l = [...new Set([].concat(namn || []).map((n) => String(n || '').trim()).filter((n) => n.length > 2))].sort((a, b) => b.length - a.length);
    const re = (n) => new RegExp(`(^|[^\\p{L}\\p{N}])(${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![\\p{L}\\p{N}])`, 'gu');
    const inne = (h, i) => (h.slice(0, i).match(/<strong>/g) || []).length > (h.slice(0, i).match(/<\/strong>/g) || []).length;
    const sett = new Set();
    return stycken.map((t) => {
      let h = esc(hel(t));
      for (const n of l) {
        if (sett.has(n)) continue;
        for (const m of h.matchAll(re(esc(n)))) {
          const i = m.index + m[1].length;
          if (inne(h, i)) continue;
          h = `${h.slice(0, i)}<strong>${m[2]}</strong>${h.slice(i + m[2].length)}`;
          sett.add(n);
          break;
        }
      }
      return h;
    });
  }
  // Matchbladets affisch, hela vänstersidan (2026-11-13, användarens val F, Affischen, bland sju skisser A–G: "hur
  // skulle du göra den här bättre? … ge mig lite visuella alternativ", och efter A–C "Jag är inte riktigt nöjd. Kan du
  // komma på fler/bättre varianter"): numret på kupongen (och turneringen i en landskamp) mellan två streck överst,
  // tavlan, rubriken stort, sammanfattningen under ett kort streck och arenan med orten nertill. Det väsentliga om matchen
  // ryms på en sida; lagens text står på högersidan. Tavlan är omslagets tre rutor (A, Rutorna, 2026-11-11):
  // hemmalagets sköld, avsparken och bortalagets sköld i var sin tryckt ruta, med lagen och dagen ovanför där omslaget
  // har 1, X och 2. Arenan och orten är s.arena och s.ort, som bygget lägger till ur ESPN:s spelprogram. Förut stod
  // tavlan överst på vänstersidan med rubriken och hemmalagets text under (Tavlan, B, 2026-11-11), och före det på ett
  // tryckt block i terrakotta.
  function affisch(s, namn, rubrik) {
    const T = TEXT.poddar;
    const kol = (over, inne, kl = '') => `<div class="hg-tavla-kol"><span class="hg-tavla-over">${esc(over)}</span><span class="hg-ruta${kl}">${inne}</span></div>`;
    const L = s.landskamp;
    const lagK = (i) => kol(namn(i), skold(namn(i), 'mot', Boolean(L)));
    const mitt = giltig(s.avspark) ? kol(dagen(s.avspark), esc(tid(s.avspark)), ' hg-ruta-tid') : '<div class="hg-tavla-kol"></div>';
    const over = [s.nr ? T.match(s.nr) : '', L ? T.landskamp(L.turnering, L.grupp) : ''].filter(Boolean).join('\u00a0· ');
    const ort = s.ort && !String(s.arena || '').includes(s.ort) ? s.ort : '';
    const plats = s.arena ? [s.arena, ort].filter(Boolean).join(', ') : '';
    // Sammanfattningen under rubriken; ett äldre blad utan en har introduktionen där. Ord med bindestreck (A-divisionen)
    // bryts inte, för i den centrerade texten blir ett avbrutet ord en ensam stavelse.
    const dek = s.summering || s.ingress;
    // Står på spel (2026-11-20, användarens val E bland sex skisser): en mening per lag om vad matchen betyder för det,
    // under lagets namn, i två spalter som tavlans lag (en mitt på sidan när bara ett lag har en). Bara när redaktören
    // har skrivit någon (paSpel på lagets del i data/poddsidor.json, config/poddar.js).
    const spel = [0, 1].map((i) => ({ lag: namn(i), t: s.delar && s.delar[i] && s.delar[i].paSpel })).filter((x) => x.t);
    const paSpel = spel.length ? `<div class="hg-paspel"><p class="hg-etikett">${esc(T.paSpel)}</p><div class="hg-paspel-par${spel.length < 2 ? ' en' : ''}">` +
      spel.map((x) => `<div><b>${esc(x.lag)}</b><p>${esc(hel(x.t))}</p></div>`).join('') + '</div></div>' : '';
    // Rubriken blir högst så stor att det längsta ordet ryms på raden (Peterboroughpodden): --ord är dess bredd i em.
    const langst = Math.max(...String(rubrik).split(/[\s-]+/).map((o) => o.length));
    const ord = langst > 12 ? ` style="--ord:${(langst * 0.56).toFixed(1)}"` : '';
    return '<div class="hg-affisch">' + (over ? `<p class="hg-etikett">${esc(over)}</p>` : '') +
      `<div class="hg-tavla-rad">${lagK(0)}${mitt}${lagK(1)}</div><h2 class="hg-rub"${ord}>${esc(hel(rubrik))}</h2>` +
      (dek ? `<p class="hg-dek">${esc(hel(dek)).replace(/[^\s-]+(?:-[^\s-]+)+/g, '<span class="hg-hel">$&</span>')}</p>` : '') + paSpel +
      (plats ? `<p class="hg-plats"><span>${esc(plats)}</span></p>` : '') + '</div>';
  }
  // Matchbladet. Först 2026-11-10 (användarens önskemål: "ett matchblad med information. Först en kort introduktion,
  // sen diskussion om ena laget, sen det andra och sist en sammanfattning", snygga artiklar och en aktuell bild för
  // varje match), och sedan 2026-11-11 lagen efter varandra, hemmalaget först, var och en under sitt namn, så att det
  // inte blir ett tomt hål bredvid ett lag med lite text. Spelarnas namn i fetstil, lagets citat under dess text och
  // källorna per lag. Citatet är lagets (d.citat, ett per lag sedan 2026-11-11); ett äldre nummer har ett för sidan
  // (s.citat), och det står under laget vars källa sa det.
  //
  // Uppslaget (2026-11-11, användarens val A bland tre skisser, när matchbladen var två–tre omslag långa): varje match
  // är två sidor, bredvid varandra när de ryms (passa), annars under varandra. Sedan Affischen (2026-11-13) är
  // vänstersidan (jämn) matchens affisch och högersidan (udda) lagens text och källorna. Bilden är borta sedan dess
  // (skissen hade ingen, och användaren valde samma dag att hämtningen skulle bort: "Ta bort hämtningen"). Förut stod
  // tavlan, rubriken och hemmalaget till vänster och bilden, bortalaget, sammanfattningen och källorna till höger.
  //
  // Sedan 2026-11-12 (kortare text, "Vi har inte så mycket tid på oss när vi fattar de där besluten") skrivs bladen
  // utan introduktion. Ett äldre blad som har både en introduktion och en sammanfattning får introduktionen överst på
  // högersidan.
  function matchblad(u, s) {
    const T = TEXT.poddar;
    const nr = u.sida.get(s.nr);
    const lag = s.lag || [];
    const delar = [0, 1].map((i) => s.delar[i] || { lag: lag[i] });
    const namn = (i) => lag[i] || delar[i].lag || '';
    const c0 = !delar.some((d) => d.citat) && s.citat ? s.citat : null;
    const c0lag = c0 ? delar.findIndex((d) => poddKallor(d).some((k) => k.podd === c0.podd)) : -1;
    const citatFor = (i) => poddCitat(delar[i].citat || (i === c0lag ? c0 : null));
    const lagen = delar.map((d, i) => {
      const text = poddText(d);
      const c = citatFor(i);
      return `<div class="hg-lagen"><section class="hg-lagdel"><h3><span>${esc(namn(i))} <em>${esc(i ? T.borta : T.hemma)}</em></span></h3>` +
        `<div class="hg-lagtext">${text.length ? fetaNamn(text, d.namn).map((t) => `<p>${t}</p>`).join('') : `<p class="hg-ingen">${esc(T.ingen)}</p>`}</div>` +
        (c ? citat(c) : '') + '</section></div>';
    });
    // ett citat för sidan som ingen av lagens källor sa står under lagen
    const ensamt = c0 && c0lag < 0 ? poddCitat(c0) : null;
    const kallor = delar.map((d, i) => {
      const k = poddKallor(d);
      return `<p><b>${esc(namn(i))}</b>${k.length ? stor(poddKallText(k, true)) : '–'}</p>`;
    }).join('');
    const match = esc(lag.join('–'));
    return `<div class="hg-uppslag"><section class="hg-ark hg-sida hg-vanster" id="hg-sida-${nr}" aria-label="Sidan ${nr}: ${match}">${folio(u, nr)}` +
      affisch(s, namn, s.rubrik || T.rubrik(lag[0], lag[1])) + '</section>' +
      `<section class="hg-ark hg-sida hg-hoger" id="hg-sida-${nr + 1}" aria-label="Sidan ${nr + 1}: ${match}">${folio(u, nr + 1)}` +
      '<article class="hg-matchblad">' + (s.summering && s.ingress ? `<p class="hg-ingress">${esc(hel(s.ingress))}</p>` : '') + lagen.join('') +
      (ensamt ? `<div class="hg-ensamt">${citat(ensamt)}</div>` : '') +
      `<div class="hg-kallor"><h4>${esc(T.kallorna)}</h4><div>${kallor}</div></div></article></section></div>`;
  }

  // ---------- tidningen ----------

  // Hela tidningen: omslaget, innehållet, matchbladen, familjesidan och sista sidan. Utan upplaga står bara omslaget med namnet.
  function tidning(u) {
    const omslag = `<section class="hg-omslaget" id="hg-forsta" aria-label="Omslaget">${forsta(u, Boolean(u))}</section>`;
    return u ? omslag + kupong(u) + u.sidor.map((s) => matchblad(u, s)).join('') + (u.familj ? familj(u) : '') + (u.sista ? sista(u) : '') : omslag;
  }

  // Matchens uppslag ensamt, bredvid gängets kupong i handen (sidor i rum.js). Tomt när numret inte har matchen.
  const skrivna = new WeakMap();
  function uppslag(u, id) {
    const s = u && u.sidor.find((x) => String(x.id) === String(id));
    if (!s) return '';
    // (samma uppslag slås upp många gånger när man går igenom kupongen)
    if (!skrivna.has(s)) skrivna.set(s, matchblad(u, s));
    return skrivna.get(s);
  }

  return { hamta, upplaga, tidning, uppslag, forsta, omslag, passa, nummer, overst, TEXT };
});
