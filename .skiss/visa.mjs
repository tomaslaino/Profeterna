import fs from 'node:fs';
import { tecknen } from '/Users/tomaslaino/Kod/Profeterna/.claude/worktrees/utvardering-djup/src/analyser/tecken.mjs';
const minne = '/private/tmp/claude-503/s/547617227228/scratchpad/matcher';
const h = JSON.parse(fs.readFileSync('/Users/tomaslaino/Kod/Profeterna/.claude/worktrees/utvardering-djup/data/tippar-historik.json', 'utf8'));
const o = h.omgangar.find((x) => x.id === process.argv[2]);
const ids = process.argv.slice(3);
await Promise.all(o.matcher.filter((m) => !ids.length || ids.includes(m.id)).map(async (m) => {
  const d = await (await fetch(`https://matchfixarna.se/data/match/${m.id}.json`)).json();
  const t = await tecknen(d, { minne, medElvan: true, folk: m.folket });
  console.log(`\n=== ${m.match} ${m.resultat} (${m.modell})\n` + t.vag.map((x) => `${x.z.toFixed(1)} ${x.till.padEnd(4)} ${x.id.padEnd(12)} ${x.text}`).join('\n'));
}));
