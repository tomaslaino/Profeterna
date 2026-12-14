// Tjänsten profeterna-kupong – Cloudflare Worker som sparar gängets kupong
// direkt från sidan (worker/kupong.mjs). Egen tjänst, skild från proxyn för
// matchanalysen: GitHub-nyckeln finns bara här, och tjänsten gör inget annat
// än att committa en kontrollerad kupongfil i data/kuponger/ – och hålla
// gängets egna tips inför uppgörelsen (worker/samtal.mjs, i KV, inte på GitHub).
//
//   POST /kupong {"kupong", "andra", "bas", "ändå"}   (se worker/kupong.mjs)
//   POST /kupong {"bort", "bas"}                       ta bort en kupong
//   GET  /samtal · POST /samtal {"gor", …}             (se worker/samtal.mjs; GET startar
//                                                      veckans Stryktips som omgång)
//   GET  /stryktipset[?nr=…][&spel=europatipset]       veckans Stryktips, Svenska folket,
//                                                      oddsen och favoritskapet (se
//                                                      worker/stryktipset.mjs)
//
// Schemat i worker/kupong.toml sparar oddsen för den öppna omgången, eftersom
// Svenska Spel tar bort dem efter spelstoppet (sparaSista), och beställer
// sajtens bygge var 30:e minut (bestallBygge).
//
// Driftsätts för hand med worker/kupong.toml; hemligheten GITHUB_TOKEN läggs
// in med "wrangler secret put" (README, avsnittet Kupongen).
//
// Avsparkstiderna (en match är låst efterAvspark minuter efter avsparken,
// config/kupong.js) läses ur den publicerade
// sajten, <site>/data/matches.json (config/kupong.js, eller SITE).

import kupongCfg from '../config/kupong.js';
import { saveCoupon, githubWriter, REPO } from './kupong.mjs';
import { getRound, postRound, kvStore } from './samtal.mjs';
import { getStryktipset, sparaSista, oppnaOmgangar } from './stryktipset.mjs';

// Frågeparametern går förbi CDN-cachen, så att det senaste bygget läses.
async function siteMatches(site) {
  const res = await fetch(`${site}/data/matches.json?t=${Date.now()}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const d = await res.json();
  return Array.isArray(d.matches) ? d.matches : [];
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } });
}

// Bygget av sajten (.github/workflows/publicera.yml) ska gå var 30:e minut, men
// GitHub kör det schemalagda bara 1–7 gånger per dygn (räknat oktober–december
// 2026), så att oddsen, resultaten och prognoserna kunde vara tio timmar gamla.
// Schemat här går på minuten: vid hel och halv timme ber tjänsten GitHub om ett
// bygge (repository_dispatch "bygg"). Det kräver samma nyckel som kupongen
// (Contents: Read and write). GitHubs eget schema står kvar som reserv.
async function bestallBygge(token, when) {
  if (!token || new Date(when).getUTCMinutes() % 30 >= 10) return;
  const res = await fetch(`https://api.github.com/repos/${REPO}/dispatches`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'profeterna-kupong',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ event_type: 'bygg' }),
  });
  if (!res.ok) throw new Error(`GitHub svarade ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

export default {
  async scheduled(event, env, ctx) {
    if (env.KUPONG) ctx.waitUntil(sparaSista(kvStore(env.KUPONG)).catch((err) => console.error('[stryktipset]', err)));
    ctx.waitUntil(bestallBygge(env.GITHUB_TOKEN, event.scheduledTime).catch((err) => console.error('[bygget]', err)));
  },
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(request.url);
    if (url.pathname === '/stryktipset' && request.method === 'GET') {
      const r = await getStryktipset(url.searchParams.get('nr'), { spel: url.searchParams.get('spel'), store: env.KUPONG ? kvStore(env.KUPONG) : null });
      return json(r.status, r.body);
    }
    const samtal = url.pathname === '/samtal';
    const store = env.KUPONG ? kvStore(env.KUPONG) : null;
    const site = String(env.SITE || kupongCfg.site).replace(/\/+$/, '');
    if (samtal && request.method === 'GET') {
      try {
        // Pågår ingen omgång startar veckans Stryktips (eller Europatipset) av sig själv.
        const auto = { draws: () => oppnaOmgangar(), loadMatches: () => siteMatches(site) };
        const r = await getRound({ store, gang: kupongCfg.gang, auto });
        return json(r.status, r.body);
      } catch (err) {
        console.error('[samtal]', err);
        return json(500, { ok: false, error: 'Internt fel i tjänsten.' });
      }
    }
    if ((url.pathname !== '/kupong' && !samtal) || request.method !== 'POST') return json(404, { ok: false, error: 'Finns inte.' });
    if (Number(request.headers.get('Content-Length') || 0) > 20000) return json(413, { ok: false, error: 'För stor förfrågan.' });
    let body;
    try {
      body = await request.json();
    } catch {
      return json(400, { ok: false, error: 'Ogiltig förfrågan.' });
    }
    try {
      const ctx = { loadMatches: () => siteMatches(site) };
      const r = samtal
        ? await postRound(body, { ...ctx, store, gang: kupongCfg.gang })
        : await saveCoupon(body, { ...ctx, writer: env.GITHUB_TOKEN ? githubWriter(env.GITHUB_TOKEN) : null, efterAvspark: kupongCfg.efterAvspark });
      return json(r.status, r.body);
    } catch (err) {
      console.error('[kupong]', err);
      return json(err.status || 500, { ok: false, error: err.status ? err.message : 'Internt fel i tjänsten.' });
    }
  },
};
