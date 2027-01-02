#!/usr/bin/env node
// Skriver allt AI-innehåll på sajten från den här datorn, med Claude Code
// (claude -p) på användarens Claude-konto. Startas av launchd på analysernas tider och
// var 15:e minut (se README, Analyserna); de flesta körningar har inget att göra och
// slutar direkt.
//
//   - Omgångens matcher och namn: så snart gängets omgång finns (oftast
//     Stryktipset, måndag kl. 16) skrivs matcherna i data/analyser.json och namnet
//     i data/omgangsnamn.json.
//   - Analyserna: så snart omgången finns, och sedan på varje tid i config/analyser.js
//     (tider), skrivs en ny analys per match som inte har börjat, och Hasse Backes text
//     ur den. Misslyckas en match
//     sparas de andra, en gammal analys ligger kvar tills en ny finns, och nästa
//     körning försöker igen med högst perMatch försök per tid.
//   - Hasses tre skrällar på kupongen i data/skrallar.json: när kandidaternas analyser är skrivna
//     (de skrivs först), och sedan hans texter till de matcherna (src/analyser/skrallar.mjs).
//     Kommer matchbladen efter valet skriver han om det han säger om dem, en gång och med samma lag.
//   - Tidningen inför omgången (Hasse Backe läser den): en notis per match i
//     data/tidning.json, när omgången kommer och sedan på tiderna i config/tidning.js,
//     med en bild från veckan per lag (src/analyser/tidning-bilder.mjs, utan Claude).
//     Bilderna läggs i grenen tidning-bilder, en enda commit som skrivs över.
//   - Helgarderats sista sida (Hasse Backes krönika, Vid sidan av och Ombudets
//     kåseri) i data/sista-sidan.json: en gång per omgång, när matchbladen har kommit
//     (src/analyser/sista-sidan.mjs). Krönikan har ett eget uppdrag och en egen version
//     (src/analyser/kronika.mjs), så att den kan skrivas om utan resten av sidan.
//   - Veckans löpsedel (det mest uppseendeväckande ur matchbladen och notiserna) i
//     data/lopsedel.json: när matchbladen har kommit och igen när de har uppdaterats,
//     fram till första avsparken (src/analyser/lopsedel.mjs).
//   - Helgarderats familjesida (tränare som kommer, går och sitter löst, återseenden och
//     besked som klubbarna väntar på) i data/familjesidan.json: som löpsedeln, ur
//     matchbladens underlag (src/analyser/familjesidan.mjs).
//   - Kommentarerna till färdiga kuponger: i data/kupong-historik.json.
//   - Utvärderingen efter en färdig omgång och lärdomarna till nästa analyser: i
//     data/utvardering.json och data/analys-arkiv.jsonl (src/analyser/utvardering.mjs).
//
// Publicering: varje färdig text sparas först i vantande.json utanför repot, sedan
// commitas och pushas den till main, och GitHub Actions bygger om sajten. Går det
// inte att pusha ligger texten kvar i vantande.json till nästa körning. Med
// --publicera arbetar skriptet i en egen klon (installera.sh) som återställs till
// origin/main varje gång, så att en arbetskopia aldrig rörs.
//
//   node scripts/analyser/skriv.mjs                      skriver i data/ här, utan git
//   node scripts/analyser/skriv.mjs --publicera          som launchd: commit och push
//   node scripts/analyser/skriv.mjs --en-match <id>      en match, oavsett tid
//   node scripts/analyser/skriv.mjs --ut <mapp>          filerna där i stället för i data/
//   node scripts/analyser/skriv.mjs --torrt              visar vad som skulle göras
//   node scripts/analyser/skriv.mjs --tvinga             skriver om omgångens analyser
//   node scripts/analyser/skriv.mjs --skrallar           bara Hasses skrällar, ur analyserna som finns
//   node scripts/analyser/skriv.mjs --tidning            bara tidningen, oavsett tid
//   node scripts/analyser/skriv.mjs --tidning-bilder     bara veckans bilder till tidningen
//                                                        som finns, utan Claude
//   node scripts/analyser/skriv.mjs --sista-sidan        bara Helgarderats sista sida, oavsett tid
//   node scripts/analyser/skriv.mjs --kronika            bara Hasse Backes krönika på sista sidan, oavsett tid
//   node scripts/analyser/skriv.mjs --lopsedel           bara veckans löpsedel, oavsett tid
//   node scripts/analyser/skriv.mjs --familjesidan       bara Helgarderats familjesida, oavsett tid
//   node scripts/analyser/skriv.mjs --utvardering <id>   bara utvärderingen av den omgången, oavsett tid
//                    … --utan-lardomar                    och låter lärdomarna stå som de är

import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ac from '../../config/analyser.js';
import hc from '../../config/hasse.js';
import kupongCfg from '../../config/kupong.js';
import poddCfg from '../../config/poddar.js';
import { betalvagar, inloggning, Stopp } from '../../src/analyser/claude.mjs';
import { skrivAnalys } from '../../src/analyser/artikel.mjs';
import { skrivHasse, hasseKlar } from '../../src/analyser/hasse.mjs';
import { kandidater, laktaren, nyttStoff, raderna, skrallarKlara, skrallfilen, valjSkrallar } from '../../src/analyser/skrallar.mjs';
import { skrivNamn, namnNyckel } from '../../src/analyser/namn.mjs';
import { skrivKommentar } from '../../src/analyser/kommentar.mjs';
import { skrivTidning, attSkrivaTidning } from '../../src/analyser/tidning.mjs';
import { skrivSista, attSkrivaSista } from '../../src/analyser/sista-sidan.mjs';
import { skrivLopsedel, attSkrivaLopsedel } from '../../src/analyser/lopsedel.mjs';
import { skrivFamilj, attSkrivaFamilj } from '../../src/analyser/familjesidan.mjs';
import { poddsidor, medSidojobbet } from '../../src/analyser/poddar.mjs';
import { veckansBilder, lagenI } from '../../src/analyser/tidning-bilder.mjs';
import { attSkriva, knuffaPoddar } from '../../src/analyser/tider.mjs';
import { attUtvardera, utvardera } from '../../src/analyser/utvardering.mjs';
import { tillAnalysen } from '../../src/analyser/lardomar.mjs';
import { kortTecken, tecknen } from '../../src/analyser/tecken.mjs';
import { skickaLoggarna } from '../../src/analyser/loggar.mjs';

const require = createRequire(import.meta.url);
const { readHistory, writeHistory } = require('../../src/history.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ARGV = process.argv.slice(2);
const flagga = (n) => ARGV.includes(n);
const varde = (n) => { const i = ARGV.indexOf(n); return i >= 0 ? ARGV[i + 1] : null; };

const PUBLICERA = flagga('--publicera');
const TORRT = flagga('--torrt');
const TVINGA = flagga('--tvinga');
const EN_MATCH = varde('--en-match');
const BARA_SKRALLAR = flagga('--skrallar');
const BARA_TIDNING = flagga('--tidning');
const BARA_BILDER = flagga('--tidning-bilder');
const BARA_KRONIKA = flagga('--kronika');
const BARA_SISTA = flagga('--sista-sidan') || BARA_KRONIKA;
const BARA_LOPSEDEL = flagga('--lopsedel');
const BARA_FAMILJ = flagga('--familjesidan');
const UTVARDERA = varde('--utvardering');
const UTAN_LARDOMAR = process.argv.includes('--utan-lardomar');
const UT = varde('--ut');

const HEM = os.homedir();
const TILLSTAND = process.env.ANALYSER_TILLSTAND || path.join(HEM, 'Library', 'Application Support', 'Matchfixarna');
const LOGG = process.env.ANALYSER_LOGG || path.join(HEM, 'Library', 'Logs', 'Matchfixarna', 'analyser.log');
const MARKOR = path.join(ROOT, '.analyser-klon');
const LAS = path.join(TILLSTAND, 'las');
const VANTANDE = path.join(TILLSTAND, UT || !PUBLICERA ? 'vantande-lokalt.json' : 'vantande.json');
const FORSOK = path.join(TILLSTAND, 'forsok.json');

const dataDir = UT ? path.resolve(UT) : path.join(ROOT, 'data');
const FIL = {
  analyser: path.join(dataDir, 'analyser.json'),
  namn: path.join(dataDir, 'omgangsnamn.json'),
  historik: path.join(dataDir, 'kupong-historik.json'),
  tidning: path.join(dataDir, 'tidning.json'),
  poddsidor: path.join(dataDir, 'poddsidor.json'),
  sista: path.join(dataDir, 'sista-sidan.json'),
  lopsedel: path.join(dataDir, 'lopsedel.json'),
  familj: path.join(dataDir, 'familjesidan.json'),
  skrallar: path.join(dataDir, 'skrallar.json'),
  utvardering: path.join(dataDir, 'utvardering.json'),
  arkiv: path.join(dataDir, 'analys-arkiv.jsonl'),
};
// Missarna som redan är skrivna när en utvärdering stoppas på vägen.
// (lagens spelade matcher i korthet, till tecknen på förhand)
const MATCHMINNE = path.join(TILLSTAND, 'matcher');
const UTV_DELAR = path.join(TILLSTAND, UT || !PUBLICERA ? 'utvardering-delar-lokalt.json' : 'utvardering-delar.json');

const H = 3600000;
const MINUT = 60000;
const MAX_LOGG = 1024 * 1024;
const site = String(process.env.ANALYSER_SAJT || kupongCfg.site).replace(/\/+$/, '');
const samtalUrl = kupongCfg.endpoint.replace(/kupong$/, 'samtal');
const stryktipsetUrl = kupongCfg.endpoint.replace(/kupong$/, 'stryktipset');

// ---------- logg, filer och lås ----------

function logg(text) {
  const rad = `${new Date().toISOString()} ${text}`;
  // Under launchd går stdout till launchd.log, som bara ska ha det oväntade.
  if (process.stdout.isTTY || !PUBLICERA) console.log(rad);
  try {
    fs.mkdirSync(path.dirname(LOGG), { recursive: true });
    if (fs.existsSync(LOGG) && fs.statSync(LOGG).size > MAX_LOGG) fs.renameSync(LOGG, `${LOGG}.1`);
    fs.appendFileSync(LOGG, `${rad}\n`);
  } catch (err) {
    console.error(`Loggen gick inte att skriva: ${err.message}`);
  }
}

function lasJson(fil, annars) {
  try {
    return JSON.parse(fs.readFileSync(fil, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') logg(`${path.basename(fil)} gick inte att läsa: ${err.message}`);
    return annars;
  }
}

// Hel fil eller ingen: en krasch mitt i får inte lämna en halv fil.
function skrivJson(fil, v) {
  fs.mkdirSync(path.dirname(fil), { recursive: true });
  const tmp = `${fil}.tmp${process.pid}`;
  fs.writeFileSync(tmp, `${JSON.stringify(v, null, 1)}\n`);
  fs.renameSync(tmp, fil);
}

// En körning i taget. Ett lås från en process som inte längre finns räknas inte.
let harLas = false;
function tagLas() {
  fs.mkdirSync(TILLSTAND, { recursive: true });
  try {
    const pid = Number(fs.readFileSync(LAS, 'utf8'));
    if (pid) {
      try {
        process.kill(pid, 0);
        return false;
      } catch { /* processen finns inte längre */ }
    }
  } catch { /* inget lås */ }
  fs.writeFileSync(LAS, String(process.pid));
  harLas = true;
  return true;
}
const slappLas = () => { if (!harLas) return; try { fs.rmSync(LAS, { force: true }); } catch { /* */ } };
process.on('exit', slappLas);
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { logg(`avbruten (${s})`); process.exit(1); });

// ---------- försöken ----------

const forsok = lasJson(FORSOK, { poster: {}, pausTill: null });
const sparaForsok = () => skrivJson(FORSOK, forsok);
// Försöken för tider som har passerat behövs inte längre.
function rensaForsok() {
  const gans = Date.now() - 8 * 24 * H;
  for (const [k, f] of Object.entries(forsok.poster)) if (Date.parse(f.senast) < gans) delete forsok.poster[k];
}

// Får saken försökas nu? Högst perMatch försök, med nyttForsokMinuter emellan.
function far(nyckel) {
  if (EN_MATCH || TVINGA || BARA_TIDNING || BARA_SKRALLAR) return true;
  const f = forsok.poster[nyckel];
  return !f || (f.n < ac.perMatch && Date.now() - Date.parse(f.senast) >= ac.nyttForsokMinuter * MINUT);
}
const uttomt = (nyckel) => Boolean(forsok.poster[nyckel] && forsok.poster[nyckel].n >= ac.perMatch);
function misslyckat(nyckel, error) {
  const f = forsok.poster[nyckel] || { n: 0 };
  forsok.poster[nyckel] = { n: f.n + 1, senast: new Date().toISOString(), fel: String(error).slice(0, 200) };
  sparaForsok();
}
function lyckat(nyckel) {
  if (!forsok.poster[nyckel]) return;
  delete forsok.poster[nyckel];
  sparaForsok();
}

// ---------- hämtning ----------

async function hamta(url) {
  let sista;
  // Direkt efter att datorn vaknat kan nätet dröja en stund.
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { accept: 'application/json' } });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      sista = err;
      if (i < 2) await new Promise((ok) => setTimeout(ok, 15000));
    }
  }
  throw new Error(`${url.replace(/\?.*$/, '')}: ${sista.message}`);
}
const fardata = (p) => hamta(`${site}/data/${p}?t=${Date.now()}`);

// ---------- det som väntar på att sparas ----------

const tomtVantande = () => ({ analyser: {}, hasse: {}, namn: {}, kommentarer: {}, omgang: null, tidning: null, poddsidor: null, sista: null, lopsedel: null, familj: null, skrallar: null, utvardering: null });
let vantande = { ...tomtVantande(), ...lasJson(VANTANDE, {}) };
const sparaVantande = () => skrivJson(VANTANDE, vantande);
const finnsVantande = () => Boolean(vantande.omgang || vantande.tidning || vantande.poddsidor || vantande.sista || vantande.lopsedel || vantande.familj || vantande.skrallar || vantande.utvardering) || ['analyser', 'hasse', 'namn', 'kommentarer'].some((k) => Object.keys(vantande[k]).length);

function lasAnalyser() {
  const d = lasJson(FIL.analyser, null) || {};
  return { uppdaterad: d.uppdaterad || null, omgang: d.omgang || null, analyser: Array.isArray(d.analyser) ? d.analyser : [] };
}
function lasNamn() {
  const d = lasJson(FIL.namn, null) || {};
  return Array.isArray(d.namn) ? d.namn : [];
}

// Lägger in det väntande i filerna. Spelade matcher som är äldre än sparasDagar
// faller bort; allt annat ligger kvar tills en ny text finns.
function laggIn() {
  const d = lasAnalyser();
  const per = new Map(d.analyser.map((a) => [String(a.id), a]));
  let nytt = false;
  for (const [id, a] of Object.entries(vantande.analyser)) { per.set(id, a); nytt = true; }
  for (const [id, h] of Object.entries(vantande.hasse)) {
    const a = per.get(id);
    if (a) { a.hasse = h; nytt = true; }
  }
  const gans = Date.now() - ac.sparasDagar * 24 * H;
  const analyser = [...per.values()].filter((a) => Date.parse(a.avspark) > gans).sort((a, b) => a.avspark.localeCompare(b.avspark) || a.match.localeCompare(b.match));
  const omgang = vantande.omgang || d.omgang;
  const ut = { uppdaterad: nytt ? new Date().toISOString() : d.uppdaterad, omgang, analyser };
  if (JSON.stringify(ut) !== JSON.stringify(d)) skrivJson(FIL.analyser, ut);

  const nyaNamn = Object.values(vantande.namn);
  if (nyaNamn.length) {
    const lista = lasNamn().filter((n) => !nyaNamn.some((x) => x.key === n.key));
    skrivJson(FIL.namn, { namn: [...lista, ...nyaNamn] });
  }

  if (vantande.tidning) skrivJson(FIL.tidning, vantande.tidning);
  if (vantande.poddsidor) skrivJson(FIL.poddsidor, vantande.poddsidor);
  if (vantande.sista) skrivJson(FIL.sista, vantande.sista);
  if (vantande.lopsedel) skrivJson(FIL.lopsedel, vantande.lopsedel);
  if (vantande.familj) skrivJson(FIL.familj, vantande.familj);
  if (vantande.skrallar) skrivJson(FIL.skrallar, vantande.skrallar);
  if (vantande.utvardering) {
    skrivJson(FIL.utvardering, vantande.utvardering.fil);
    fs.writeFileSync(FIL.arkiv, vantande.utvardering.arkiv.map((r) => `${JSON.stringify(r)}\n`).join(''));
  }

  const ids = Object.keys(vantande.kommentarer);
  if (ids.length) {
    const h = readHistory(FIL.historik);
    if (!h.broken) {
      for (const e of h.raw) if (e && vantande.kommentarer[e.id]) e.ai = vantande.kommentarer[e.id];
      writeHistory(h.raw, FIL.historik);
    }
  }
}

function git(...args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', timeout: 180000, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

// Klonen till origin/main. Bara i klonen: den har inget eget arbete att förlora.
function tillMain() {
  if (!fs.existsSync(MARKOR)) throw new Error(`${ROOT} är inte analysernas klon (installera.sh), så git rörs inte.`);
  git('fetch', '-q', 'origin', 'main');
  git('checkout', '-q', '-f', 'main');
  git('reset', '-q', '--hard', 'origin/main');
}

// Sparar det väntande: i filerna och, med --publicera, med commit och push.
function spara(vad) {
  sparaVantande();
  if (TORRT) return true;
  if (!PUBLICERA) {
    laggIn();
    vantande = tomtVantande();
    sparaVantande();
    return true;
  }
  for (let i = 0; i < 3; i++) {
    try {
      // Har main ändrats (botens journal, ny kod) läggs texten ovanpå det senaste.
      tillMain();
      laggIn();
      // (tidning.json finns inte förrän den första tidningen är skriven)
      git('add', '--', ...['analyser.json', 'omgangsnamn.json', 'kupong-historik.json', 'tidning.json', 'poddsidor.json', 'sista-sidan.json', 'lopsedel.json', 'familjesidan.json', 'skrallar.json', 'utvardering.json', 'analys-arkiv.jsonl'].map((f) => `data/${f}`).filter((f) => fs.existsSync(path.join(ROOT, f))));
      if (git('status', '--porcelain', '--', 'data').trim()) {
        git('commit', '-q', '-m', vad);
        git('push', '-q', 'origin', 'HEAD:main');
        logg(`publicerat: ${vad}`);
      }
      vantande = tomtVantande();
      sparaVantande();
      return true;
    } catch (err) {
      logg(`publiceringen misslyckades (försök ${i + 1}): ${String(err.stderr || err.message).trim().slice(0, 300)}`);
    }
  }
  // Texten ligger kvar i vantande.json till nästa körning.
  return false;
}

// ---------- jobben ----------

const lage = { stoppad: null };
function hanteraFel(err, nyckel, vad) {
  if (err instanceof Stopp) {
    lage.stoppad = err;
    logg(`STOPP (${err.slag}) vid ${vad}: ${err.message}`);
    if (err.slag === 'grans') {
      forsok.pausTill = new Date(Date.now() + H).toISOString();
      sparaForsok();
    }
    return;
  }
  misslyckat(nyckel, err.message);
  logg(`FEL ${vad}: ${err.message}`);
}

const metaText = (m) => `${m.seconds} s, ${m.searches} sökningar, ${m.fetches} sidor${m.dollars ? `, uppskattat värde ca ${m.dollars.toFixed(2)} USD` : ''}`;

// Omgångens matcher i data/analyser.json, så att sidan vet vilka som får en analys.
function omgangenIFilen(round) {
  const ny = { id: round.id, matcher: round.matcher.map((x) => String(x.id)) };
  const nu = lasAnalyser().omgang;
  if (JSON.stringify(nu) === JSON.stringify(ny)) return;
  logg(`ny omgång i filen: ${round.id}, ${ny.matcher.length} matcher`);
  if (TORRT) return;
  vantande.omgang = ny;
  spara(`Analyser: omgång ${round.id}`);
}

async function namnet(round) {
  const key = namnNyckel(round);
  const lista = lasNamn();
  if (lista.some((n) => n.key === key) || vantande.namn[key] || !far(`namn:${key}`)) return;
  if (TORRT) { logg(`skulle döpa omgången ${round.id}`); return; }
  try {
    const list = await Promise.all(round.matcher.map((x) => fardata(`match/${x.id}.json`).catch(() => null)));
    const details = Object.fromEntries(round.matcher.map((x, i) => [String(x.id), list[i]]).filter(([, d]) => d));
    const history = await fardata('historik.json').catch(() => null);
    const recent = lista.filter((n) => n.id !== round.id).slice(-12).reverse();
    const r = await skrivNamn(round, { site: { details, history }, recent });
    if (!r.ok) throw new Error(r.error);
    vantande.namn[key] = r.entry;
    lyckat(`namn:${key}`);
    logg(`namn: "${r.entry.namn}" (${round.id})`);
    spara(`Omgångens namn: ${r.entry.namn}`);
  } catch (err) {
    hanteraFel(err, `namn:${key}`, `namnet på ${round.id}`);
  }
}

// ---------- tidningens bilder ----------

// Grenen med bilderna: en enda commit med filerna, som skrivs över varje gång, så att main inte
// växer och förra veckans bilder inte ligger kvar. Workflowen
// hämtar den till data/tidning-bilder/. → commitens id
const BILDGREN = 'tidning-bilder';
function bildGrenen(mapp, filer, vad) {
  const kor = (args, { env, input } = {}) => execFileSync('git', args, {
    cwd: ROOT, encoding: 'utf8', timeout: 180000, input, maxBuffer: 64 * 1024 * 1024,
    env: env ? { ...process.env, ...env } : process.env,
    stdio: [input == null ? 'ignore' : 'pipe', 'pipe', 'pipe'],
  }).trim();
  const index = path.join(TILLSTAND, `bild-index${process.pid}`);
  fs.rmSync(index, { force: true });
  try {
    const ider = kor(['hash-object', '-w', '--stdin-paths'], { input: `${filer.map((f) => path.join(mapp, f)).join('\n')}\n` }).split('\n');
    kor(['update-index', '--add', '--index-info'], { env: { GIT_INDEX_FILE: index }, input: filer.map((f, i) => `100644 ${ider[i]}\t${f}\n`).join('') });
    const trad = kor(['write-tree'], { env: { GIT_INDEX_FILE: index } });
    const commit = kor(['commit-tree', trad, '-m', vad]);
    kor(['push', '-q', '-f', 'origin', `${commit}:refs/heads/${BILDGREN}`]);
    return commit;
  } finally {
    fs.rmSync(index, { force: true });
  }
}

// Omgångens matchfiler ur den publicerade sajten: match-id → data/match/<id>.json.
async function matchfilerna(round) {
  const list = await Promise.all(round.matcher.map((x) => fardata(`match/${x.id}.json`).catch(() => null)));
  return Object.fromEntries(round.matcher.map((x, i) => [String(x.id), list[i]]).filter(([, d]) => d));
}

// En bild från veckan per lag i tidningen (src/analyser/tidning-bilder.mjs): lagen i
// notiserna (lag: [hemma, borta]) och bilderna (bilder: [{fil, kalla, foto, sida} | null, …]).
// Med --publicera hamnar filerna i grenen tidning-bilder; går den inte att pusha blir det inga
// bilder, och sidan visar lagens sköldar.
async function tidningensBilder(t, details) {
  const par = t.notiser.map((n) => lagenI(n, details));
  t.notiser.forEach((n, i) => { n.lag = par[i]; delete n.bilder; });
  if (TORRT) return;
  const mot = {};
  const kallor = {};
  for (const [i, [a, b]] of par.entries()) {
    if (!a || !b) continue;
    mot[a] = b;
    mot[b] = a;
    kallor[a] = kallor[b] = t.notiser[i].kallor || [];
  }
  try {
    const skoldar = await fardata('skoldar.json').catch(() => null);
    const espnId = Object.fromEntries(Object.entries((skoldar && skoldar.lag) || {}).map(([k, v]) => [k, v[0]]));
    const mapp = path.join(PUBLICERA ? TILLSTAND : dataDir, 'tidning-bilder');
    fs.rmSync(mapp, { recursive: true, force: true });
    const t0 = Date.now();
    const bilder = await veckansBilder(par.flat(), { mapp, espnId, kallor, mot, logg: PUBLICERA ? () => {} : logg });
    const lag = par.flat().filter(Boolean).length;
    if (!bilder.size) { logg(`bilder: inga av ${lag} lag fick en bild`); return; }
    if (PUBLICERA) {
      const commit = bildGrenen(mapp, [...bilder.values()].map((b) => b.fil), `Tidningens bilder: ${t.omgang}, ${bilder.size} lag`);
      logg(`grenen ${BILDGREN} pushad (${commit.slice(0, 7)})`);
    }
    t.notiser.forEach((n, i) => {
      n.bilder = par[i].map((x) => { const b = bilder.get(x); return b ? { fil: b.fil, kalla: b.kalla, foto: b.foto, sida: b.sida } : null; });
    });
    logg(`bilder: ${bilder.size} av ${lag} lag (${Math.round((Date.now() - t0) / 1000)} s)`);
  } catch (err) {
    t.notiser.forEach((n) => { delete n.bilder; });
    logg(`bilder: ${String(err.stderr || err.message).trim().slice(0, 300)}`);
  }
}

// Tidningen inför omgången: en gång när omgången kommer och sedan på tidningens tider.
async function tidningen(round) {
  const nu = vantande.tidning || lasJson(FIL.tidning, null);
  // Det mest intressanta ur lagens supporterpoddar, uttaget av scripts/tidning/poddar.mjs.
  const poddar = omgangsfilen(round);
  const v = attSkrivaTidning(round, nu, { now: Date.now(), tvinga: BARA_TIDNING, poddar });
  const nyckel = `tidning:${round.id}:${v.tid}`;
  if (!v.skriv || !far(nyckel)) return;
  if (TORRT) { logg(`skulle skriva tidningen för ${round.id} (${v.varfor})`); return; }
  try {
    const details = await matchfilerna(round);
    const r = await skrivTidning(round, { details, poddar });
    if (!r.ok) throw new Error(r.error);
    await tidningensBilder(r.tidning, details);
    vantande.tidning = r.tidning;
    lyckat(nyckel);
    logg(`tidning: ${round.id}, ${r.tidning.notiser.length} notiser${r.saknas.length ? ` (utan ${r.saknas.join(', ')})` : ''} (${metaText(r.meta)}; ${v.varfor})`);
    spara(`Tidningen inför omgången ${round.id}`);
  } catch (err) {
    hanteraFel(err, nyckel, `tidningen för ${round.id}`);
  }
}

// Omgångens fil från poddjobbet, med det som sidojobbet har läst (sidojobbet nedan).
const SIDOMAPP = path.join(TILLSTAND, 'Tidning', 'utland');
const omgangsfilen = (round) => medSidojobbet(lasJson(path.join(TILLSTAND, 'Tidning', 'omgang.json'), null), lasJson(path.join(SIDOMAPP, 'omgang.json'), null), round.id);

// Informationssidorna ur supporterpoddarna (scripts/tidning/poddar.mjs skriver dem på poddarnas tider):
// läggs ut när de har ändrats. Inget anrop till Claude här. En ny omgång ger ett nytt nummer direkt, innan något blad
// är skrivet (2026-11-17: numret kommer ut när kupongen kommer).
function poddsidorna(round) {
  // Bladen som ligger ute står kvar för matcher som jobbet inte har något eget blad till (landskamperna).
  const nu = vantande.poddsidor || lasJson(FIL.poddsidor, null);
  const ny = poddsidor(omgangsfilen(round), round, nu);
  if (!ny) return;
  const nytt = !nu || nu.omgang !== ny.omgang;
  if (!nytt && JSON.stringify([nu.matcher, nu.sidor]) === JSON.stringify([ny.matcher, ny.sidor])) return;
  if (TORRT) { logg(`skulle lägga ut ${nytt ? 'ett nytt nummer med ' : ''}${ny.sidor.length} matchblad av ${ny.matcher.length}`); return; }
  vantande.poddsidor = ny;
  logg(`poddsidor: ${round.id}, ${ny.sidor.length} matchblad av ${ny.matcher.length}${nytt ? `, nytt nummer${ny.nummer ? ` (Nr ${ny.nummer})` : ''}` : ''}`);
  spara(nytt ? `Helgarderat${ny.nummer ? ` Nr ${ny.nummer}` : ''} inför omgången ${round.id}` : `Supporterpoddarna inför omgången ${round.id}`);
}

// Poddjobbet (scripts/tidning/poddar.mjs, launchd: se.matchfixarna.poddar) väcks när kupongen kommer, så att
// poddarna, forumen och de insatta medierna är lästa och matchbladen skrivna inför numret (2026-11-17, användarens
// önskemål: "att det görs automatiskt inför tidningspublikationerna - så att det är klart"). launchd startar det
// annars bara kl. 02.15 och lördag kl. 08.00, och Stryktipsets kupong kommer på måndagskvällen. Bara jobbet på iMacen
// (--publicera) väcker det; knuffaPoddar i src/analyser/tider.mjs säger när. Poddjobbet skriver sina blad i
// Tidning/omgang.json, och poddsidorna här lägger ut dem vid nästa körning. Sedan 2026-11-18 väcks det också när en
// av dess tider har slagit (config/poddar.js, tider): fredag kl. 13.00 startar launchd det inte. Ett jobb som redan går
// (låset Tidning/las med en levande process) väcks inte.
const PODDJOBB = 'se.matchfixarna.poddar';
const KNUFF = path.join(TILLSTAND, 'poddar-knuff.json');
const lasLever = (mapp) => {
  try {
    const pid = Number(fs.readFileSync(path.join(mapp, 'las'), 'utf8'));
    if (!pid) return false;
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
const poddjobbetGar = () => lasLever(path.join(TILLSTAND, 'Tidning')) || lasLever(SIDOMAPP);
function poddjobbet(round) {
  if (process.platform !== 'darwin' || !PUBLICERA || UT) return;
  const tider = lasJson(path.join(TILLSTAND, 'Tidning', 'tider.json'), null);
  if (!knuffaPoddar(round, tider, lasJson(KNUFF, null), { now: Date.now(), schema: (poddCfg.tider || []).filter((t) => t.vacks) })) return;
  if (poddjobbetGar()) return;
  if (TORRT) { logg(`skulle väcka poddjobbet för ${round.id}`); return; }
  try {
    execFileSync('launchctl', ['kickstart', `gui/${process.getuid()}/${PODDJOBB}`], { timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'] });
    logg(`poddjobbet väckt för ${round.id}${tider && tider.omgang === round.id ? ' (en av dess tider har slagit)' : ''}`);
  } catch (err) {
    logg(`poddjobbet gick inte att väcka: ${String(err.stderr || err.message).trim().slice(0, 200)}`);
  }
  skrivJson(KNUFF, { omgang: round.id, at: new Date().toISOString() });
}

// Sidojobbet (2027-01-02): forumen och poddarna för klubbarna i de utländska ligorna, bredvid ett poddjobb som redan
// går. Poddjobbet tar med dem själv sedan samma dag, men det som gick för dagens omgång hade startat med den förra
// koden. Omgången står i config/poddar.js (sidojobb), så för andra omgångar händer inget här. Det går i en egen mapp,
// för sig självt (launchd avslutar annars det som analysjobbet har startat), och försöks igen efter en halvtimme om
// det stannar, högst tre gånger.
const SIDOKNUFF = path.join(TILLSTAND, 'poddar-sidojobb.json');
function sidojobbet(round) {
  if (process.platform !== 'darwin' || !PUBLICERA || UT || TORRT) return;
  if (!poddCfg.sidojobb || poddCfg.sidojobb.omgang !== round.id) return;
  const varv = poddCfg.sidojobb.varv || 1;
  const galler = (x) => Boolean(x) && x.omgang === round.id && (x.varv || 1) === varv;
  if (galler(lasJson(path.join(SIDOMAPP, 'tider.json'), null)) || lasLever(SIDOMAPP)) return;
  const k = lasJson(SIDOKNUFF, null);
  const gjorda = galler(k) ? k.forsok : 0;
  if (gjorda >= 3 || (gjorda && Date.now() - Date.parse(k.at) < H / 2)) return;
  skrivJson(SIDOKNUFF, { omgang: round.id, varv, at: new Date().toISOString(), forsok: gjorda + 1 });
  try {
    fs.mkdirSync(SIDOMAPP, { recursive: true });
    const ut = fs.openSync(path.join(path.dirname(LOGG), 'poddar-launchd.log'), 'a');
    const barn = spawn(process.execPath, [path.join(ROOT, 'scripts', 'tidning', 'poddar.mjs'), '--bara-utlandsklubbar'], {
      cwd: ROOT, detached: true, stdio: ['ignore', ut, ut],
      env: { ...process.env, PODDAR_MAPP: SIDOMAPP, PODDAR_BAS: path.join(TILLSTAND, 'Tidning', 'omgang.json') },
    });
    barn.on('error', (err) => logg(`sidojobbet gick inte att starta: ${err.message}`));
    barn.unref();
    logg(`sidojobbet startat för ${round.id} (försök ${gjorda + 1})`);
  } catch (err) {
    logg(`sidojobbet gick inte att starta: ${err.message}`);
  }
}

// Helgarderats sista sida: en gång per omgång, när omgångens matchblad har kommit.
async function sistaSidan(round) {
  const blad = vantande.poddsidor || lasJson(FIL.poddsidor, null);
  const nu = vantande.sista || lasJson(FIL.sista, null);
  const v = attSkrivaSista(round, nu, blad, { now: Date.now(), tvinga: BARA_KRONIKA ? 'kronika' : BARA_SISTA });
  const nyckel = `sista:${round.id}`;
  if (!v.skriv || !far(nyckel)) return;
  if (TORRT) { logg(`skulle skriva ${v.bara === 'kronika' ? 'krönikan på ' : ''}sista sidan för ${round.id} (${v.varfor})`); return; }
  try {
    const s = skrallfil();
    const redan = ((s && s.omgang === round.id && s.skrallar) || []).map((x) => x.skal);
    const r = await skrivSista(round, blad, { forra: nu, tidning: vantande.tidning || lasJson(FIL.tidning, null), redan, bara: v.bara });
    if (!r.ok) throw new Error(r.error);
    vantande.sista = r.sida;
    lyckat(nyckel);
    logg(`sista sidan: ${round.id}, ${v.bara === 'kronika' ? 'bara krönikan' : `${r.sida.sidan.length} notiser`} (${metaText(r.meta)}; ${v.varfor})`);
    spara(v.bara === 'kronika' ? `Hasse Backes krönika inför omgången ${round.id}` : `Helgarderats sista sida inför omgången ${round.id}`);
  } catch (err) {
    hanteraFel(err, nyckel, `sista sidan för ${round.id}`);
  }
}

// Veckans löpsedel: när omgångens matchblad har kommit och igen när de har uppdaterats, fram till
// första avsparken. Utan verktyg, så ett anrop kostar lite.
async function lopsedeln(round) {
  const blad = vantande.poddsidor || lasJson(FIL.poddsidor, null);
  const nu = vantande.lopsedel || lasJson(FIL.lopsedel, null);
  const v = attSkrivaLopsedel(round, nu, blad, { now: Date.now(), tvinga: BARA_LOPSEDEL });
  // Medan poddjobbet går skrivs matchbladen om match för match, och poddsidorna läggs ut var 15:e minut. Löpsedeln
  // väntar tills det är klart: fredagen 2026-11-27 skrevs den annars om tio gånger under en körning.
  if (v.skriv && v.varfor === 'nya matchblad' && poddjobbetGar()) return;
  // (nya matchblad ger nya försök)
  const nyckel = `lopsedel:${round.id}:${(blad && blad.uppdaterad) || ''}`;
  if (!v.skriv || !(BARA_LOPSEDEL || far(nyckel))) return;
  if (TORRT) { logg(`skulle skriva löpsedeln för ${round.id} (${v.varfor})`); return; }
  try {
    const tidning = vantande.tidning || lasJson(FIL.tidning, null);
    const r = await skrivLopsedel(round, blad, { tidning });
    if (!r.ok) throw new Error(r.error);
    vantande.lopsedel = r.sedel;
    lyckat(nyckel);
    const rb = r.sedel.rubrik;
    logg(`löpsedeln: ${round.id}, ${rb.rad.map(([t]) => t).join(' ')} (${metaText(r.meta)}; ${v.varfor})`);
    spara(`Veckans löpsedel inför omgången ${round.id}`);
  } catch (err) {
    hanteraFel(err, nyckel, `löpsedeln för ${round.id}`);
  }
}

// Helgarderats familjesida: som löpsedeln, när omgångens matchblad har kommit och igen när de har
// uppdaterats, fram till första avsparken. Utan verktyg, så ett anrop kostar lite.
async function familjesidan(round) {
  const blad = vantande.poddsidor || lasJson(FIL.poddsidor, null);
  const nu = vantande.familj || lasJson(FIL.familj, null);
  const v = attSkrivaFamilj(round, nu, blad, { now: Date.now(), tvinga: BARA_FAMILJ });
  // (väntar som löpsedeln medan poddjobbet går)
  if (v.skriv && v.varfor === 'nya matchblad' && poddjobbetGar()) return;
  // (nya matchblad ger nya försök)
  const nyckel = `familj:${round.id}:${(blad && blad.uppdaterad) || ''}`;
  if (!v.skriv || !(BARA_FAMILJ || far(nyckel))) return;
  if (TORRT) { logg(`skulle skriva familjesidan för ${round.id} (${v.varfor})`); return; }
  try {
    const r = await skrivFamilj(round, blad);
    if (!r.ok) throw new Error(r.error);
    vantande.familj = r.sida;
    lyckat(nyckel);
    logg(`familjesidan: ${round.id}, ${r.sida.notiser.length} notiser (${metaText(r.meta)}; ${v.varfor})`);
    spara(`Helgarderats familjesida inför omgången ${round.id}`);
  } catch (err) {
    hanteraFel(err, nyckel, `familjesidan för ${round.id}`);
  }
}

async function kommentarerna() {
  const h = readHistory(FIL.historik);
  if (h.broken) return;
  const saknas = h.entries.filter((e) => !(e.ai && e.ai.text) && !vantande.kommentarer[e.id] && far(`kommentar:${e.id}`)).slice(0, 5);
  if (!saknas.length) return;
  let pub;
  try {
    pub = await fardata('historik.json');
  } catch (err) {
    logg(`historiken gick inte att läsa: ${err.message}`);
    return;
  }
  for (const e of saknas) {
    if (lage.stoppad) return;
    // En kupong som frysts in nyss är inte publicerad än; den får sin kommentar sedan.
    const c = pub && Array.isArray(pub.coupons) ? pub.coupons.find((x) => x.id === e.id) : null;
    if (!c || !c.n) continue;
    if (TORRT) { logg(`skulle kommentera kupongen ${e.id}`); continue; }
    try {
      const r = await skrivKommentar(c, {});
      if (!r.ok) throw new Error(r.error);
      vantande.kommentarer[e.id] = r.ai;
      lyckat(`kommentar:${e.id}`);
      logg(`kommentar: ${e.id}`);
      spara(`Kommentar till kupongen ${e.id}`);
    } catch (err) {
      hanteraFel(err, `kommentar:${e.id}`, `kommentaren till ${e.id}`);
    }
  }
}

// Utvärderingen efter omgången: en gång, när den har varit klar i tippar-historiken ett par timmar
// (vantaTimmar i config/utvardering.js). Misslyckas den försöks den igen, utan att skriva om de missar som blev klara.
const iRepot = (f) => path.join(ROOT, 'data', f);
// En fil i data/ som den stod i repot vid en viss tid, eller null: det gänget kunde läsa före avspark.
const vidTiden = (() => {
  const last = new Map();
  return (fil, tid) => {
    const kor = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', timeout: 60000, maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
    try {
      const c = kor('rev-list', '-1', `--before=${tid}`, 'HEAD', '--', `data/${fil}`).trim();
      if (!c) return null;
      if (!last.has(`${c}:${fil}`)) last.set(`${c}:${fil}`, JSON.parse(kor('show', `${c}:data/${fil}`)));
      return last.get(`${c}:${fil}`);
    } catch { return null; }
  };
})();
function lasArkivet() {
  const fil = fs.existsSync(FIL.arkiv) ? FIL.arkiv : iRepot('analys-arkiv.jsonl');
  try {
    return fs.readFileSync(fil, 'utf8').split('\n').filter(Boolean).map((r) => JSON.parse(r));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    return [];
  }
}
const lasUtvarderingen = () => (vantande.utvardering && vantande.utvardering.fil) || lasJson(FIL.utvardering, null) || lasJson(iRepot('utvardering.json'), null);
async function utvarderingen() {
  const historik = lasJson(iRepot('tippar-historik.json'), null);
  const nu = lasUtvarderingen();
  const o = attUtvardera(historik, nu, { id: UTVARDERA });
  if (!o) { if (UTVARDERA) logg(`omgången ${UTVARDERA} finns inte eller är inte klar`); return null; }
  const nyckel = `utvardering:${o.id}`;
  if (!UTVARDERA && !far(nyckel)) return null;
  if (TORRT) { logg(`skulle utvärdera ${o.id}`); return null; }
  try {
    const sparat = lasJson(UTV_DELAR, null);
    const delar = sparat && sparat.omgang === o.id ? sparat.delar : {};
    const k = lasJson(iRepot('kupong-historik.json'), null);
    const a = lasJson(iRepot('analyser.json'), null);
    const r = await utvardera(o, {
      historik, kuponger: (k && k.kuponger) || [], analyser: (a && a.analyser) || [], arkiv: lasArkivet(), fil: nu, site, delar,
      sparaDelar: () => skrivJson(UTV_DELAR, { omgang: o.id, delar }), minne: MATCHMINNE, lasFore: vidTiden, logg, medLardomar: !UTAN_LARDOMAR,
    });
    vantande.utvardering = { fil: r.fil, arkiv: r.arkiv };
    lyckat(nyckel);
    logg(`utvärdering: ${o.id}, ${r.post.missar.length} missar${r.saknas.length ? ` (${r.saknas.length} utan text)` : ''}, ${r.fil.lardomar.filter((l) => l.lage !== 'struken').length} lärdomar gäller (${r.meta.anrop} anrop, ${metaText(r.meta)})`);
    if (spara(`Utvärdering av omgången ${o.id}`)) fs.rmSync(UTV_DELAR, { force: true });
    return r;
  } catch (err) {
    hanteraFel(err, nyckel, `utvärderingen av ${o.id}`);
    return null;
  }
}

// hasseNyckel: försöken med Hasses text. borjad: omgången har börjat, så att det han redan
// har sagt står fast. vanta: hans text skrivs sedan, när skrällarna är valda.
async function enAnalys(id, namn, gammal, roster, nyckel = `analys:${id}`, { hasseNyckel, borjad = false, vanta = false } = {}) {
  try {
    const d = await fardata(`match/${id}.json`);
    if (!d) throw new Error('matchen finns inte på sajten');
    // (tecknen på förhand ur lagens matcher, och lärdomarna ur tidigare omgångar, till tipset)
    const tecken = await tecknen(d, { minne: MATCHMINNE }).then(kortTecken).catch((err) => { logg(`tecknen inför ${namn}: ${err.message}`); return null; });
    const r = await skrivAnalys(d, { rost: roster.analys, tecken, lardomar: tillAnalysen((lasUtvarderingen() || {}).lardomar) });
    if (!r.ok) throw new Error(r.error);
    const entry = r.entry;
    logg(`analys: ${entry.match} (${metaText(r.meta)})${r.tipError ? ` – utan tips: ${r.tipError}` : ''}`);
    // Hasses text ur den nya analysen. Blir den inte av sparas analysen ändå, och det han sa
    // senast ligger kvar: han ska ha tippat alla matcher när omgången börjar.
    const gamla = gammal && gammal.hasse;
    const ny = entry.tip && !vanta && !(borjad && gamla) ? await hasseText(id, entry, roster, d, hasseNyckel) : null;
    if (ny || gamla) entry.hasse = ny || gamla;
    vantande.analyser[id] = entry;
    lyckat(nyckel);
    spara(`Analys: ${entry.match}`);
    return entry;
  } catch (err) {
    hanteraFel(err, nyckel, `analysen av ${namn}${gammal ? ' (den gamla ligger kvar)' : ''}`);
    return null;
  }
}

// d: matchens fil på sajten, för oddsen han får (hämtas om den saknas; går den inte att
// hämta skriver han utan oddsen).
async function hasseText(id, entry, roster, d = null, nyckel = `hasse:${id}`) {
  try {
    const match = d || await fardata(`match/${id}.json`).catch(() => null);
    const h = await skrivHasse(id, entry, { persona: roster.hasse, match, skrall: skrallen(id), sagt: ((skrallfil() || {}).skrallar || []).map((s) => s.skal).join('\n') });
    if (!h.ok) throw new Error(h.error);
    lyckat(nyckel);
    logg(`hasse: ${entry.match} (${h.meta.seconds} s)`);
    return h.hasse;
  } catch (err) {
    hanteraFel(err, nyckel, `Hasses text till ${entry.match}`);
    return null;
  }
}

// Hasses skrällar på kupongen, som de står nu, och matchen bland dem (eller null).
const skrallfil = () => vantande.skrallar || lasJson(FIL.skrallar, null);
const skrallen = (id) => ((skrallfil() || {}).skrallar || []).find((s) => s.id === String(id)) || null;

// Kandidaterna till Hasses skrällar: Svenska Spels odds och folket, annars oddsen på sajten.
async function skrallkandidater(round) {
  const spel = round.spel && round.spel.nr ? `?nr=${round.spel.nr}&spel=${encodeURIComponent(round.spel.namn || 'Stryktipset')}` : null;
  const [omgang, filer] = await Promise.all([
    spel ? hamta(`${stryktipsetUrl}${spel}`).then((j) => (j && j.omgang) || null).catch((err) => { logg(`Svenska folket gick inte att läsa: ${err.message}`); return null; }) : null,
    matchfilerna(round),
  ]);
  return kandidater(raderna(round, omgang, filer));
}

// Väljer skrällarna ur kandidaternas analyser. Går det inte sparas de som null när försöken är slut, och
// hans texter skrivs utan skräll. → true när valet är gjort
async function valjSkrallarna(round, kand, per, tid, roster) {
  const nyckel = `skrallar:${round.id}:${tid}`;
  const med = kand.filter((k) => { const a = per.get(k.id); return a && a.tip && a.version === ac.promptVersion; });
  const sagt = laktaren(round, vantande.poddsidor || lasJson(FIL.poddsidor, null));
  let val = null;
  if (far(nyckel)) {
    try {
      const r = await valjSkrallar(med, Object.fromEntries(med.map((k) => [k.id, per.get(k.id)])), { persona: roster.hasse, sagt, seed: round.id });
      if (!r.ok) throw new Error(r.error);
      lyckat(nyckel);
      logg(`skrällar: ${round.id}, ${r.skrallar.map((s) => s.lag).join(', ') || 'inga'} (av ${med.length} kandidater, ${r.meta.seconds} s)`);
      val = r;
    } catch (err) {
      hanteraFel(err, nyckel, `Hasses skrällar för ${round.id}`);
    }
  }
  if (!val && !uttomt(nyckel)) return false;
  vantande.skrallar = skrallfilen(round, tid, med, per, val, sagt);
  return true;
}

// Matchbladen (det som de som följer lagen säger) kommer ofta några timmar efter valet. När poddjobbet är klart skriver
// han om det han säger om sina skrällar, en gång och med samma lag. → true när texterna är nya
async function skrallarnasTexter(round, per, tid, roster) {
  const nu = skrallfil();
  const sagt = laktaren(round, vantande.poddsidor || lasJson(FIL.poddsidor, null));
  if (!nyttStoff(nu, round, sagt) || poddjobbetGar()) return false;
  const nyckel = `skrallord:${round.id}:${tid}`;
  if (!far(nyckel) || nu.skrallar.some((s) => !(per.get(s.id) && per.get(s.id).tip))) return false;
  if (TORRT) { logg(`skulle skriva om skrällarna för ${round.id} ur matchbladen`); return false; }
  try {
    const r = await valjSkrallar(nu.skrallar, Object.fromEntries(nu.skrallar.map((s) => [s.id, per.get(s.id)])), { persona: roster.hasse, sagt, seed: round.id, fasta: true });
    if (!r.ok) throw new Error(r.error);
    lyckat(nyckel);
    logg(`skrällarnas texter: ${round.id}, ur matchbladen (${r.meta.seconds} s)`);
    vantande.skrallar = { ...nu, blad: Object.fromEntries(r.skrallar.filter((s) => sagt[s.id]).map((s) => [s.id, sagt[s.id].skriven])), skrallar: r.skrallar, model: r.model, skriven: new Date().toISOString() };
    return true;
  } catch (err) {
    hanteraFel(err, nyckel, `skrällarnas texter för ${round.id}`);
    return false;
  }
}

async function analyserna(round, roster) {
  const per = new Map(lasAnalyser().analyser.map((a) => [String(a.id), a]));
  for (const [id, a] of Object.entries(vantande.analyser)) per.set(id, a);
  const v = attSkriva(round, per, { now: Date.now(), tider: ac.tider, vantaTimmar: ac.vantaTimmar, version: ac.promptVersion, tvinga: TVINGA });
  const nyckel = (x) => `analys:${x.id}:${v.tid}`;
  // (Hasses försök räknas per tid, som analysernas: tre misslyckade får inte stänga av honom i en vecka)
  const hasseNyckel = (x) => `hasse:${x.id}:${v.tid}`;
  const att = BARA_SKRALLAR ? [] : v.att.filter((x) => far(nyckel(x)));
  // När omgången har börjat står hans tips fast, också för matcher som inte har startat (18:30-matchen).
  const borjad = round.matcher.some((x) => Date.parse(x.avspark) <= Date.now());
  // Skrällarna väljs när kandidaternas analyser är skrivna, och hans texter till de matcherna (och till dem han
  // pekade ut förra gången) väntar på det, så att han aldrig pekar ut en skräll och tippar favoriten.
  let valda = borjad || (!BARA_SKRALLAR && skrallarKlara(skrallfil(), round, per, v.tid));
  const skrivna = new Set();
  const provade = new Set();
  // Analyser som fick sin text men inte Hasses, eller där han har pekat ut en skräll sedan dess. (En analys som
  // ska skrivas om väntar på det.)
  const utanHasse = (vantar = new Set()) => v.kvar.filter((x) => {
    const id = String(x.id);
    const a = per.get(id);
    return a && a.version === ac.promptVersion && a.tip && !vantar.has(id) && (BARA_SKRALLAR || !v.att.includes(x) || skrivna.has(id) || uttomt(nyckel(x))) && !(borjad && a.hasse) && !hasseKlar(a.hasse, a, skrallen(id)) && far(hasseNyckel(x));
  });
  const texterna = async (lista) => {
    for (const x of lista) {
      if (lage.stoppad) return;
      const id = String(x.id);
      const t = await hasseText(id, per.get(id), roster, null, hasseNyckel(x));
      if (t) {
        per.get(id).hasse = t;
        vantande.hasse[id] = t;
      }
    }
  };
  // (hans texter till de matcherna följer med, och allt sparas tillsammans)
  if (valda && !borjad && !BARA_SKRALLAR && await skrallarnasTexter(round, per, v.tid, roster)) {
    const nya = new Set(vantande.skrallar.skrallar.map((s) => s.id));
    await texterna(utanHasse().filter((x) => nya.has(String(x.id))));
    spara(`Hasses skrällar ur matchbladen: ${vantande.skrallar.skrallar.map((s) => s.lag).join(', ')}`);
    if (lage.stoppad) return;
  }
  const hasse = valda ? utanHasse() : [];
  const nasta = v.nasta ? new Date(v.nasta).toISOString() : 'okänt';
  if (!att.length && !hasse.length && valda) {
    logg(`kontroll: ${round.id}, ${v.klara.length} av ${v.kvar.length} analyser aktuella, nästa tid ${nasta}`);
    return;
  }
  logg(`kontroll: ${round.id}, ${att.length} analyser och ${hasse.length} Hasse-texter att skriva, ${v.klara.length} av ${v.kvar.length} aktuella${valda ? '' : ', skrällarna ska väljas'}`);
  if (TORRT) {
    for (const x of att) logg(`skulle skriva analysen av ${x.match}`);
    return;
  }
  const analysen = async (x, vanta) => {
    const id = String(x.id);
    const a = await enAnalys(id, x.match, per.get(id), roster, nyckel(x), { hasseNyckel: hasseNyckel(x), borjad, vanta });
    provade.add(id);
    if (a) { per.set(id, a); skrivna.add(id); }
  };
  // Kandidaterna först. Skrällarna och texterna till dem sparas tillsammans.
  let vantar = new Set();
  if (!valda) {
    const kand = await skrallkandidater(round);
    const nu = skrallfil();
    vantar = new Set([...kand, ...((nu && nu.omgang === round.id && nu.skrallar) || [])].map((k) => k.id));
    for (const x of att.filter((y) => vantar.has(String(y.id)))) {
      if (lage.stoppad) return;
      await analysen(x, true);
    }
    if (lage.stoppad) return;
    // En kandidat vars analys misslyckades får sina försök först.
    const saknas = v.att.some((x) => kand.some((k) => k.id === String(x.id)) && forsok.poster[nyckel(x)] && !uttomt(nyckel(x)));
    valda = (BARA_SKRALLAR || !saknas) && await valjSkrallarna(round, kand, per, v.tid, roster);
    if (lage.stoppad && !valda) return;
    if (valda) {
      await texterna(utanHasse().filter((x) => vantar.has(String(x.id))));
      spara(`Hasses skrällar: ${(vantande.skrallar.skrallar || []).map((s) => s.lag).join(', ') || 'inga'}`);
      vantar = new Set();
    }
    if (BARA_SKRALLAR) return;
  }
  for (const x of att.filter((y) => !provade.has(String(y.id)))) {
    if (lage.stoppad) return;
    await analysen(x, false);
  }
  for (const x of utanHasse(vantar)) {
    if (lage.stoppad) return;
    await texterna([x]);
    if (vantande.hasse[String(x.id)]) spara(`Hasse Backe: ${x.match}`);
  }
}

// ---------- start ----------

async function main() {
  // Ska inte kunna debiteras som API: finns en sådan variabel körs ingenting.
  const fel = betalvagar();
  if (fel.length) {
    logg(`STOPP: ${fel.join(', ')} är satt. Då skulle Claude Code kunna debiteras som API i stället för att gå via abonnemanget. Ta bort variabeln.`);
    process.exit(1);
  }
  if (!tagLas()) {
    logg('en körning pågår redan');
    return;
  }
  if (PUBLICERA && !TORRT && !fs.existsSync(MARKOR)) {
    logg(`STOPP: ${ROOT} är inte analysernas klon. Kör scripts/analyser/installera.sh.`);
    process.exit(1);
  }
  if (forsok.pausTill && Date.now() < Date.parse(forsok.pausTill) && !EN_MATCH) {
    logg(`abonnemangets gräns: väntar till ${forsok.pausTill}`);
    return;
  }
  forsok.pausTill = null;
  rensaForsok();

  // Det som inte hann publiceras förra gången.
  if (finnsVantande() && !TORRT) {
    logg('sparar det som väntar sedan förra körningen');
    spara('Analyser: det som väntade');
  } else if (PUBLICERA && !TORRT) {
    try {
      tillMain();
    } catch (err) {
      logg(`git: ${String(err.stderr || err.message).trim().slice(0, 300)}`);
      return;
    }
  }
  // Loggarna till MacBooken, krypterade (src/analyser/loggar.mjs): högst var 30:e minut och bara när något är nytt.
  if (PUBLICERA && !TORRT && !UT) {
    const r = skickaLoggarna({ root: ROOT, tillstand: TILLSTAND, loggmapp: path.dirname(LOGG) });
    if (r && !r.startsWith('loggarna skickade')) logg(r);
  }

  const roster = {
    analys: fs.readFileSync(path.join(ROOT, ac.rost.fil), 'utf8'),
    hasse: fs.readFileSync(path.join(ROOT, 'prompts', 'hasse-backe.md'), 'utf8'),
  };
  let round = null;
  if (!EN_MATCH) {
    try {
      const j = await hamta(`${samtalUrl}?t=${Date.now()}`);
      round = j && j.ok && j.samtal && Array.isArray(j.samtal.matcher) && j.samtal.matcher.length ? j.samtal : null;
    } catch (err) {
      logg(`omgången gick inte att läsa: ${err.message}`);
      return;
    }
    if (round) omgangenIFilen(round);
  }

  // Bara bilderna till tidningen som finns: utan Claude, så inloggningen behövs inte.
  if (BARA_BILDER) {
    const t = vantande.tidning || lasJson(FIL.tidning, null);
    if (!round || !t || t.omgang !== round.id) { logg('ingen tidning för omgången, så inga bilder'); return; }
    await tidningensBilder(t, await matchfilerna(round));
    vantande.tidning = t;
    spara(`Tidningen inför omgången ${round.id}: veckans bilder`);
    for (const n of t.notiser) console.log(`${n.nr}. ${(n.lag || []).map((x, i) => `${x}: ${n.bilder && n.bilder[i] ? `${n.bilder[i].fil} (${n.bilder[i].foto || n.bilder[i].kalla})` : '–'}`).join(', ')}`);
    return;
  }

  // Inloggningen först: den kostar inget, och utan den blir det inga texter.
  const inne = await inloggning().catch((err) => err);
  const inloggad = inne && inne.loggedIn && inne.apiProvider === 'firstParty' && !/api.?key|console/i.test(String(inne.authMethod));
  if (!TORRT && !inloggad) {
    logg(`STOPP: Claude Code är inte inloggat med abonnemanget (${inne instanceof Error ? inne.message : `${inne.authMethod || 'okänt'}`}). Kör: claude auth login --claudeai`);
    process.exit(1);
  }

  if (EN_MATCH) {
    const d = await fardata(`match/${EN_MATCH}.json`);
    if (!d) throw new Error(`Matchen ${EN_MATCH} finns inte på sajten.`);
    const entry = await enAnalys(EN_MATCH, `${d.match.home} – ${d.match.away}`, null, roster);
    if (lage.stoppad || !entry) process.exit(1);
    console.log(`\n${entry.text}\n`);
    for (const s of entry.sources) console.log(`[${s.n}] ${s.source}: ${s.title}\n    ${s.url}`);
    if (entry.hasse) console.log(`\n--- Hasse Backe (${(entry.hasse.tecken || entry.tip.signs).map((i) => '1X2'[i]).join('')}, ${entry.hasse.resultat || '–'}; kollegan ${entry.tip.signs.map((i) => '1X2'[i]).join('')})\n${entry.hasse.stycken.join('\n\n')}`);
    return;
  }

  if (BARA_SKRALLAR) {
    if (!round) { logg('ingen omgång just nu, så inga skrällar'); return; }
    await analyserna(round, roster);
    if (lage.stoppad) process.exit(1);
    const f = lasJson(FIL.skrallar, null);
    if (f && f.omgang === round.id) for (const [i, k] of (f.skrallar || []).entries()) console.log(`\n${i + 1}. ${k.lag} mot ${k.mot} (${k.odds})\n${k.skal}`);
    return;
  }

  if (UTVARDERA) {
    const r = await utvarderingen();
    if (lage.stoppad || !r) process.exit(1);
    console.log(`\n${r.post.rubrik || ''}\n${r.post.slutsats || '(ingen slutsats)'}${r.post.traffar.map((t) => `\n+ ${t.nr}: ${t.text}`).join('')}`);
    for (const m of r.post.missar) console.log(`\n${m.nr}. ${m.match} ${m.resultat} (${m.gang || '–'}; analysen ${m.analys || '–'}) ${m.dom}\n${m.rubrik}\n${m.forklaring}\n${m.tecken.map((t) => `→ ${t.slag}: ${t.text}`).join('\n')}\n+ ${m.emot}${m.kallor.map((x) => `\n   [${x.n}] ${x.source}: ${x.url}`).join('')}`);
    for (const l of r.fil.lardomar) console.log(`\n${l.id} (${l.lage}) ${l.mening || ''}\n   ${l.nar} ${l.da}\n   ${l.prov.map((p) => `${p.match} ${p.tecken} ${p.chans} % ${p.ratt ? 'rätt' : 'fel'}`).join('; ')}`);
    return;
  }

  if (BARA_TIDNING) {
    if (!round) { logg('ingen omgång just nu, så ingen tidning'); return; }
    await tidningen(round);
    if (lage.stoppad) process.exit(1);
    const t = vantande.tidning || lasJson(FIL.tidning, null);
    if (t && t.omgang === round.id) for (const n of t.notiser) console.log(`\n${n.nr}. ${n.rubrik}\n${n.text}${n.kallor.length ? `\n   (${n.kallor.map((k) => k.source).join(', ')})` : ''}`);
    return;
  }

  if (BARA_SISTA) {
    if (!round) { logg('ingen omgång just nu, så ingen sista sida'); return; }
    poddsidorna(round);
    await sistaSidan(round);
    if (lage.stoppad) process.exit(1);
    const s = vantande.sista || lasJson(FIL.sista, null);
    if (s && s.omgang === round.id) {
      console.log(`\n${s.kronika.av}: ${s.kronika.rubrik}${s.kronika.vinkel ? ` (${s.kronika.vinkel})` : ''}\n\n${s.kronika.stycken.join('\n\n')}`);
      for (const n of s.sidan) console.log(`\n${n.lag}: ${n.text}\n   (${n.kalla.source}: ${n.kalla.url})`);
      console.log(`\n${s.kaseri.av}, ${s.kaseri.om} (${s.kaseri.form || 'utan form'}): ${s.kaseri.rubrik}\n\n${s.kaseri.stycken.join('\n\n')}`);
    }
    return;
  }

  if (BARA_LOPSEDEL) {
    if (!round) { logg('ingen omgång just nu, så ingen löpsedel'); return; }
    poddsidorna(round);
    await lopsedeln(round);
    if (lage.stoppad) process.exit(1);
    const s = vantande.lopsedel || lasJson(FIL.lopsedel, null);
    if (s && s.omgang === round.id) {
      const rb = s.rubrik;
      console.log(`\n${rb.kick}\n${rb.rad.map(([t, st]) => (st ? `*${t}*` : t)).join('\n')}\n${rb.under}\n+ ${rb.plus}`);
    }
    return;
  }

  if (BARA_FAMILJ) {
    if (!round) { logg('ingen omgång just nu, så ingen familjesida'); return; }
    poddsidorna(round);
    await familjesidan(round);
    if (lage.stoppad) process.exit(1);
    const s = vantande.familj || lasJson(FIL.familj, null);
    if (s && s.omgang === round.id) {
      console.log(`\n${s.rubrik}`);
      for (const n of s.notiser) console.log(`\n[${n.slag}] ${n.namn} (${n.lag}) ${n.text}`);
    }
    return;
  }

  if (round) {
    poddjobbet(round);
    sidojobbet(round);
    poddsidorna(round);
    await namnet(round);
    if (!lage.stoppad) await analyserna(round, roster);
    if (!lage.stoppad) await tidningen(round);
    if (!lage.stoppad) await sistaSidan(round);
    if (!lage.stoppad) await lopsedeln(round);
    if (!lage.stoppad) await familjesidan(round);
  } else {
    logg('kontroll: ingen omgång just nu');
  }
  if (!lage.stoppad) await kommentarerna();
  if (!lage.stoppad) await utvarderingen();
}

main().catch((err) => {
  logg(`FEL: ${(err && err.stack) || err}`);
  process.exit(1);
});
