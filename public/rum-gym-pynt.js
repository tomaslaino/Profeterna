// Högtidspyntet i gymmet AK Tretton: samma högtider och dagar som i affären (pyntet i rum-pynt.js).
//
// Pyntet är bakat i bilden av rummet, som allt annat som står still. Sakerna byggs i scripts/rum/gym-pynt.js, och
// node scripts/rum/gym-pynt.mjs räknar fram de bitar av bilderna som ändras: en lapp med bitarna per högtid och vy
// (public/rum/gym-pynt-<högtid>-<vy>.webp), och var de sitter (rum-gym-pynt-rutor.js). Här läggs de på rummets bild
// när den hämtas, så att bara högtidens egna bitar laddas ner, och inget ritas extra medan man är där.
//
//   hogtiden() → namnet, eller null när det inte är högtid eller när gymmet inte har något pynt för den
//   lappar(högtid, bild, hamta) → löfte om [{ x, y, bild }]: bitarna till bilden (gym-dator, gym-dator-ljus …)
//   lappfil(högtid, bild) → filen de ligger i, för att hämta den i förväg
//   framfor(högtid, MATT) → [{ p: hörnen, x, y, z }]: det som hänger framför fönstret, där de som går förbi ritas ovanpå bilden
//   DROPPEN: var droppen från röret landar, i cm, när något står i hinken (och då kräks ingen i den: rum-gym-slut-mer.js)

import { pyntet } from './rum-pynt.js';
import { RUTOR } from './rum-gym-pynt-rutor.js';

export const DROPPEN = { jul: 172, nyar: 172, hjartan: 126, pask: 118, valborg: 134, midsommar: 160, brons: 76, kraftor: 66, tips: 110, halloween: 98 };

export function hogtiden() {
  try { const n = pyntet(typeof window !== 'undefined' && window.Vader ? window.Vader.nu() : null); return n && RUTOR[n] ? n : null; } catch { return null; }
}

const VAL = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
const vyn = (bild) => bild.slice(4).replace(/-ljus$/, '');
// filen med bitarna till en bild, eller null
export const lappfil = (n, bild) => (n && RUTOR[n][vyn(bild)] ? `gym-pynt-${n}-${bild.slice(4)}` : null);
export async function lappar(n, bild, hamta) {
  const fil = lappfil(n, bild); if (!fil) return [];
  try {
    const d = bild.endsWith('-ljus') ? 3 : 1; const ark = await createImageBitmap(await hamta(fil), VAL);
    const ut = await Promise.all(RUTOR[n][vyn(bild)].map(async ([x, y, w, h, ax, ay]) => ({ x: x / d, y: y / d, bild: await createImageBitmap(ark, ax / d, ay / d, w / d, h / d, VAL) })));
    ark.close(); return ut;
  } catch { return []; } // (utan pyntet: rummet som vanligt)
}

// Stjärnan och ljusstaken i gallerfönstret till jul. Från fönstrets mitt, i cm.
export const STJARNA = { x: -48, y: -1, z: 30, R: 26, r: 11.4 };
export const STAKE = { x: 42, y: -46.6, z: 17, k: 1.8 };
export function framfor(namn, MATT) {
  if (namn !== 'jul' && namn !== 'nyar') return [];
  const fo = MATT.fonster; const S = STJARNA; const T = STAKE; const st = []; const lj = [];
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? S.r : S.R; if (i) st.push([Math.cos(a) * r, Math.sin(a) * r]); else st.push([0.4, r - 1], [0.4, r + 14], [-0.4, r + 14], [-0.4, r - 1]); } // (uddarna, och snöret upp till karmen)
  // (trappan och ljusen: samma mått som ljusstake i rum-pynt.js)
  const u = 4.8; const x0 = -3.5 * u; lj.push([x0 - 0.8, 0]);
  for (let i = 0; i < 7; i++) { const m = x0 + (i + 0.5) * u; const t = 3.6 + (3 - Math.abs(i - 3)) * 3.3; lj.push([x0 + i * u, t], [m - 0.8, t], [m - 0.8, t + 8], [m + 0.8, t + 8], [m + 0.8, t], [x0 + (i + 1) * u, t]); }
  lj.push([-x0 + 0.8, 0]);
  return [{ p: st, x: fo.x + S.x, y: fo.y + S.y, z: MATT.BAK + S.z }, { p: lj.map(([a, b]) => [a * T.k, b * T.k]), x: fo.x + T.x, y: fo.y + T.y, z: MATT.BAK + T.z }];
}
