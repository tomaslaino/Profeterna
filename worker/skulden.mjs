// Skulden i gymmet AK Tretton (public/rum-gym.js): vad var och en i gänget har gjort, i tiotal armhävningar per omgång.
// Hur många fel som ska betalas räknar sajten själv ur resultaten (skulden i rum-gym.js); här ligger bara det gjorda.
// En del av tjänsten rummet (worker/rummet.mjs), i ett eget Durable Object.
//
//   GET  /skuld                                    → { omg: { "2026-12-26-st4985": { "DT": 2 } } }
//   POST /skuld  { id, vem, steg: 1 | -1, n }      → samma, efter ändringen (n: ett eget märke, så att samma
//                                                    ändring som skickas två gånger bara räknas en)
import { giltigOmgang } from './kupongen.mjs';

const GANG = new Set(['DL', 'DT', 'DJ']);
const MEST = 40;
const SEDDA = 60;

// Det gjorda efter en ändring: aldrig under noll eller över MEST. null: ändringen går inte att läsa.
export function lagg(omg, d) {
  if (!d || typeof d !== 'object' || !giltigOmgang(d.id) || !GANG.has(d.vem) || (d.steg !== 1 && d.steg !== -1)) return null;
  const g = omg[d.id] || {};
  return { ...omg, [d.id]: { ...g, [d.vem]: Math.min(MEST, Math.max(0, (g[d.vem] || 0) + d.steg)) } };
}

export class Skulden {
  constructor(state) {
    this.state = state;
  }

  async fetch(req) {
    let l = (await this.state.storage.get('skuld')) || { omg: {}, sedda: [] };
    if (req.method === 'POST') {
      const text = await req.text();
      let d = null;
      try { d = text.length < 300 ? JSON.parse(text) : null; } catch { /* går inte att läsa */ }
      const omg = lagg(l.omg, d);
      if (!omg) return Response.json({ fel: 'Går inte att läsa' }, { status: 400 });
      const n = typeof d.n === 'string' && d.n.length <= 40 ? d.n : null;
      if (!n || !l.sedda.includes(n)) {
        l = { omg, sedda: n ? [...l.sedda, n].slice(-SEDDA) : l.sedda };
        await this.state.storage.put('skuld', l);
      }
    }
    return Response.json({ omg: l.omg });
  }
}
