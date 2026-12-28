import fs from 'node:fs';
import { esc, SLAG, DOM, lag, kvallen, vagen, skotten } from './delar.mjs';
const W = '/Users/tomaslaino/Kod/Profeterna/.claude/worktrees/utvardering-djup'; const S = '/private/tmp/claude-503/s/547617227228/scratchpad';
const fil = JSON.parse(fs.readFileSync(process.argv[2] || `${W}/data/utvardering.json`, 'utf8')); const o = fil.omgangar.at(-1);
const hist = JSON.parse(fs.readFileSync(`${W}/data/tippar-historik.json`, 'utf8')).omgangar.find((x) => x.id === o.id);
const tal = (x) => x.toFixed(1).replace('.', ',');
const band = (h = 'Utvärdering') => `<span class="rb-band"><small>Matchfixarna · Kupong 5</small><b>${h}</b></span>`;
const ratt = `<span class="ub-r"><span class="ub-e">Rätt</span><b>${o.tecken.ok} av ${o.tecken.n}</b><span class="ub-e">Väntat</span><b>${tal(o.tecken.vantat)}</b></span>`;
const hel = (m) => `<span class="ub-h"><u>${m.nr}</u><span>${esc(lag(m).join(' – '))}</span><em>${esc(m.resultat)}</em></span>`;
const pennan = (m) => (m.tecken.length ? m.tecken.map((t) => `<span class="ub-p"><b>${esc(SLAG[t.slag])}</b> ${esc(t.text)}</span>`).join('') : `<span class="ub-p"><b>${DOM[m.dom]}</b></span>`);
const traff = (t) => { const r = hist.matcher.find((x) => x.id === t.id); return `<span class="ut-t"><span class="ub-h"><u>${t.nr}</u><span>${esc(lag(r).join(' – '))}</span><em>${esc(r.resultat)}</em></span><span class="ub-t">${esc(t.text)}</span></span>`; };
const traffar = `<span class="ub-r"><span class="ub-e">Det som satt</span></span><span class="ut-g">${o.traffar.map(traff).join('')}</span>`;
const lardFil = JSON.parse(fs.readFileSync(`${W}/data/utvardering.json`, 'utf8')).lardomar.filter((l) => !l.struken);
const lard = `<span class="ub-r"><span class="ub-e">Lärdomar</span></span><span class="ub-g">${lardFil.map((l) => { const n = l.prov.length; const r = l.prov.filter((p) => p.ratt).length; const v = Math.round(l.prov.reduce((a, p) => a + p.chans / 100, 0)); return `<span class="ub-l"><span class="ub-p"><b>${esc(SLAG[l.slag])}</b> ${esc(l.mening)}</span><span class="ub-t">${esc(l.facit.replace('{N}', `${r} av ${n}`))} <span>Normalt är ${v} av ${n}.</span></span></span>`; }).join('')}</span>`;
const topp = `<span class="ut-rub">${esc(o.rubrik)}</span><span class="ub-p ub-s">${esc(o.slutsats)}</span>`;
const blad = (inne, extra = '') => `<span class="rum-block ub ${extra}">${inne}</span>`;
// A: vågen
const A = blad(band() + `<span class="ub-in">${ratt}${topp}` + o.missar.map((m) => `<span class="ut-m">${hel(m)}<span class="ut-mr">${esc(m.rubrik)}</span><span class="ut-tva"><span><span class="ub-t">${esc(m.forklaring)}</span>${pennan(m)}</span><span>${vagen(m)}</span></span></span>`).join('') + traffar + lard + '</span>');
// B: en match i taget: översikten och bladet för en match
const B1 = blad(band() + `<span class="ub-in">${ratt}${topp}<span class="ub-r"><span class="ub-e">Missarna</span></span>` + o.missar.map((m) => `<span class="ut-rad">${hel(m)}<span class="ut-mr">${esc(m.rubrik)}</span><span class="ut-ord">${m.tecken.map((t) => `<b>${esc(SLAG[t.slag])}</b>`).join('') || `<b>${DOM[m.dom]}</b>`}</span></span>`).join('') + traffar + lard + '</span>');
const en = (m, sm = false) => blad(band(esc(m.resultat)) + `<span class="ub-in"><span class="ub-r"><span class="ub-e">Match ${m.nr}</span><b>${esc(lag(m).join(' – '))}</b><span class="ub-e">Vi tippade</span><b>${m.gang}</b></span><span class="ut-rub">${esc(m.rubrik)}</span><span class="ub-t stor">${esc(m.forklaring)}</span>${skotten(m, sm ? { b: 334, h: 66 } : {})}${vagen(m, { rader: sm ? 7 : 9 })}<span class="ut-pg">${pennan(m)}</span><span class="ub-t emot">${esc(m.emot)}</span></span>`);
// C: kvällen, med missarna under i två spalter
const C = blad(band() + `<span class="ub-in">${ratt}${topp}<span class="ub-g">` + o.missar.map((m) => `<span class="ub-m">${hel(m)}<span class="ut-mr">${esc(m.rubrik)}</span>${skotten(m, { b: 300, h: 60 })}<span class="ub-t">${esc(m.forklaring)}</span>${pennan(m)}</span>`).join('') + `</span>${traffar}${lard}</span>`);
const css = `
html{background:#0e0a06}body{margin:0;padding:26px 0;display:grid;justify-content:center}
.rum-block{position:relative}
.ut-rub{display:block;margin:15px 0 3px;font:800 30px/1.08 var(--tryck);letter-spacing:-.012em;white-space:normal;color:var(--pp-ink)}
.ub-s{border-bottom:0!important}
.ut-m{display:block;padding:16px 0 18px;border-top:1.5px solid var(--pp-rule)}
.ut-mr{display:block;margin:5px 0 0;font:700 19px/1.15 var(--tryck);letter-spacing:-.005em}
.ut-tva{display:grid;grid-template-columns:minmax(0,1fr) 278px;gap:26px;align-items:start}
.ut-g{display:grid;grid-template-columns:repeat(${Math.max(2, o.traffar.length)},1fr);gap:0 22px}.ut-t{display:block;padding:11px 0 4px}.ut-t:only-child{grid-column:1/-1}.ut-t .ub-h{font-size:12.5px;gap:5px}
.ut-rad{display:grid;grid-template-columns:1fr auto;padding:10px 0 11px;border-bottom:1px solid var(--pp-line);align-items:end;column-gap:16px}.ut-rad .ub-h{grid-column:1/-1}
.ut-ord b{margin-left:12px;font:700 18px/1 Caveat,cursive;color:#c8281e;text-decoration:underline;text-decoration-thickness:1.5px;text-underline-offset:3px}
.ub-t.stor{font-size:13px;margin:8px 0 4px}.ut-pg{display:grid;grid-template-columns:1fr 1fr;gap:4px 26px;margin-top:8px}.ut-pg .ub-p:first-child:nth-last-child(3){grid-column:1/-1}.emot{padding-top:12px;margin-top:12px;border-top:1px solid var(--pp-line)}
.uk{display:block;margin:8px 0 6px;overflow:visible}.uk text{font:400 11px/1 var(--skriv);fill:var(--pp-ink);text-anchor:middle}.uk-l path{stroke:var(--pp-rule);stroke-width:1.2;fill:none}.uk .uk-t{fill:var(--pp-ink-soft);font-size:10.5px}
.uk-p{fill:none;stroke:var(--pp-ink);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.uk-r{fill:#efe4cb;stroke:#c8281e;stroke-width:1.6}.uk .uk-n{fill:#c8281e;font:700 11.5px/1 var(--tryck)}.uk .uk-m{font-size:13px;text-anchor:start}.uk .uk-s{font:700 27px/1 Caveat,cursive;fill:#c8281e;text-anchor:start}
.uv{display:block;margin-top:8px}.uv-h{display:flex;justify-content:space-between;font:400 12px/1 var(--skriv)}.uv-h em{font-style:normal}.uv-b{display:block;position:relative;height:30px;margin:0 0 5px}.uv-b i{position:absolute;left:0;right:0;top:15px;height:2px;background:var(--pp-ink)}.uv-b i::before,.uv-b i::after{content:"";position:absolute;top:-5px;width:2px;height:12px;background:var(--pp-ink)}.uv-b i::before{left:0}.uv-b i::after{right:0}.uv-b svg{position:absolute;left:50%;top:17px;margin-left:-8px;fill:var(--pp-ink)}
.uv-g{display:grid;grid-template-columns:1fr 1fr;column-gap:0}.uv-c{display:block;height:27px;position:relative}.uv-c i{display:inline-block;font:400 11.2px/1.25 var(--skriv);font-style:normal;padding:2px 0}.uv-c b{display:block;height:4px;background:var(--pp-ink);opacity:.8}
.uv-c.h{text-align:right;border-right:1px solid var(--pp-rule);padding-right:9px}.uv-c.h b{margin-left:auto;margin-right:-9px}.uv-c.b{padding-left:9px}.uv-c.b b{margin-left:-9px}.uv-x{display:block;text-align:center;padding:3px 0}.uv-x i{font:400 11.2px/1.25 var(--skriv);display:inline-block}
.uv i.v{position:relative;color:#c8281e;font-weight:400}.uv i.v::after{content:"";position:absolute;inset:-1px -7px -2px;border:1.6px solid #c8281e;border-radius:50%/60%;transform:rotate(-2deg)}
.us{display:block;margin:10px 0 2px;overflow:visible}.us path{stroke:var(--pp-ink);stroke-width:1.5;stroke-linecap:round}.us .us-l{stroke:var(--pp-rule);stroke-width:1.2}.us .us-g{stroke-width:2}.us circle{fill:var(--pp-ink)}.us text{font:400 11px/1 var(--skriv);fill:var(--pp-ink)}
`;
const sida = (inne) => `<!doctype html><html lang="sv"><head><meta charset="utf-8"><base href="/">${['typsnitt.css', 'theme.css', 'papper.css', 'rum.css', 'rum-block.css', 'rum-utvardering.css'].map((f) => `<link rel="stylesheet" href="${f}">`).join('')}<style>${css}</style></head><body>${inne}</body></html>`;
// telefonen: samma två blad i en spalt
const smal = (h) => h.replaceAll('class="rum-block ub ', 'class="rum-block ub tat ');
const tcss = `body{padding:14px 0}.tat.ub{width:366px}.tat .ut-rub{font-size:24px}.tat .ut-mr{font-size:17px}.tat .ut-rad{grid-template-columns:1fr}.tat .ut-ord b{margin:0 12px 0 0}.tat .ut-ord{margin-top:5px}.tat .ut-g,.tat .ut-pg{grid-template-columns:minmax(0,1fr)}.tat .us{height:auto}`;
fs.writeFileSync(`${S}/ut-T.html`, sida(`<div style="display:flex;gap:26px;align-items:flex-start">${smal(B1)}${smal(en(o.missar.find((m) => m.nr === 11) || o.missar[0], true))}</div>`).replace('</style>', tcss + '</style>'));
fs.writeFileSync(`${S}/ut-B.html`, sida(`<div style="display:flex;gap:34px;align-items:flex-start">${B1}${en(o.missar.find((m) => m.nr === 11) || o.missar[0])}</div>`));
for (const [n, h] of Object.entries({ A, B1, B2: en(o.missar.find((m) => m.nr === 11) || o.missar[0]), C })) fs.writeFileSync(`${S}/ut-${n}.html`, sida(h));
console.log('klar');
