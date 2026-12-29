// Färdigmålade bilder sparade i webbläsaren mellan besöken (Cache Storage), som de bakade väggarna (BAKAT
// i rum.js) och gängets ansikten (ANS_LADA i rum-3d.js). Inredningen (rum-inredning.js) målas en gång och
// ser likadan ut vid nästa besök, men att förbereda grafikkortet och måla den tog en femtedel av tiden tills
// lysröret tändes. Nu hämtas bilderna och packas upp vid sidan av huvudtråden.
//
// En bild får aldrig bli kvar när något den målas ur har ändrats. Därför följer dess adress kontrollsummorna
// för filerna den målas ur (listan i index.html, src/filer.js: koden, three.js genom namnen på delarna den
// hämtar, typsnitten) och allt annat som anroparen räknar upp (skärpan, måtten). Utan listan (sidan utan
// bygge, medan man ändrar i koden) sparas inget. Och för säkerhets skull målas allt om efter två veckor.
//
// bildlager(filer, ovrigt) → { hamta(namn), spara(lista) } eller null när det inte går: filer är filnamn och
// uttryck, ovrigt det andra som bilderna beror på. hamta → { bild (ImageBitmap), text } eller null.
// spara([[namn, duk, text]]) packar och sparar en i taget i en egen tråd när det är lugnt, och städar.

const LADA = 'rum-malat-1';
const GAMMAL = 14 * 864e5;

// (cyrb53, som kondens i rum.js)
function kondens(s) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const inom = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms, null))]);
const lugnt = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 2000 }) : setTimeout(r, 200)));

// Packaren: bilden som PNG, eller null om den är tom (ett grafikkort som har hängt sig målar ingenting,
// och en tom bild får aldrig sparas)
const PACKA = `onmessage = async (e) => {
  let blob = null;
  try {
    const b = e.data;
    const l = new OffscreenCanvas(32, 32).getContext('2d', { willReadFrequently: true });
    l.drawImage(b, 0, 0, 32, 32);
    if (l.getImageData(0, 0, 32, 32).data.some((v, i) => i % 4 === 3 && v)) {
      const c = new OffscreenCanvas(b.width, b.height);
      c.getContext('2d').drawImage(b, 0, 0);
      blob = await c.convertToBlob({ type: 'image/png' });
    }
    b.close();
  } catch (err) { blob = null; }
  postMessage(blob);
};`;

export function bildlager(filer, ovrigt) {
  // (Safari väntar inte in inredningen innan det tänds, och där är minnet knappt: tand i rum.js)
  if (!navigator.userAgentData && /AppleWebKit/.test(navigator.userAgent)) return null;
  if (!window.caches || !window.createImageBitmap || !window.Worker || typeof OffscreenCanvas === 'undefined') return null;
  if (/[?&]rum-(baka|skuggor|fel|t)\b/.test(location.search)) return null;
  let lista = null;
  try { lista = JSON.parse(document.getElementById('rum-filer').textContent); } catch (err) { return null; }
  const med = Object.keys(lista).filter((f) => filer.some((x) => (typeof x === 'string' ? x === f : x.test(f)))).sort();
  if (!filer.every((x) => typeof x !== 'string' || lista[x])) return null;
  const version = kondens(med.map((f) => `${f} ${lista[f]}`).join('|'));
  const rot = new URL(`rum-malat/${version}/`, location.href).href;
  const adr = (namn) => `${rot}${kondens(JSON.stringify(ovrigt))}/${namn}.png`;
  const lada = inom(caches.open(LADA), 1500).catch(() => null);

  async function hamta(namn) {
    try {
      const l = await lada;
      const r = l && (await l.match(adr(namn)));
      if (!r || !(Date.now() - Number(r.headers.get('x-sparad')) < GAMMAL)) return null;
      return { bild: await createImageBitmap(await r.blob()), text: decodeURIComponent(r.headers.get('x-text') || '') };
    } catch (err) { return null; }
  }

  // Är det verkligen listans version av koden som har målat? De första tio minuterna efter en publicering kan
  // sidan vara ny och koden den gamla, ur webbläsarens egen cache (sw.js jämför likadant innan den sparar).
  async function stammer() {
    for (const f of filer) {
      if (typeof f !== 'string') continue;
      const buf = await (await fetch(new URL(f, location.href), { cache: 'force-cache' })).arrayBuffer();
      const b = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
      const h = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_');
      if (!h.startsWith(lista[f])) return false;
    }
    return true;
  }

  async function spara(bilder) {
    const l = await lada;
    if (!l || !bilder.length || !(await stammer())) return;
    const url = URL.createObjectURL(new Blob([PACKA], { type: 'text/javascript' }));
    const w = new Worker(url);
    URL.revokeObjectURL(url);
    try {
      for (const [namn, duk, text] of bilder) {
        await lugnt();
        // (duk: en duk, eller en funktion som ger den om den fortfarande ska sparas)
        const c = typeof duk === 'function' ? duk() : duk;
        if (!c) continue;
        const bild = await createImageBitmap(c);
        const blob = await inom(new Promise((r) => { w.onmessage = (e) => r(e.data); w.onerror = () => r(null); w.postMessage(bild, [bild]); }), 15000);
        if (!blob) continue;
        await l.put(adr(namn), new Response(blob, { headers: { 'content-type': 'image/png', 'x-sparad': String(Date.now()), 'x-text': encodeURIComponent(text || '') } }));
      }
    } finally { w.terminate(); }
    // det som är målat med en äldre version, och det som har blivit gammalt
    for (const q of await l.keys()) {
      const r = q.url.startsWith(rot) ? await l.match(q) : null;
      if (!r || !(Date.now() - Number(r.headers.get('x-sparad')) < GAMMAL)) await l.delete(q);
    }
  }

  return { hamta: (namn) => inom(hamta(namn), 1500), spara: (bilder) => spara(bilder).catch(() => {}) };
}
