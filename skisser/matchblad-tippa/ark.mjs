// node ark.mjs: ett ark per förslag (dator två flikar + telefon) ur bilderna i $PROV
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const PROV = process.env.PROV || '/private/tmp/claude-503/s/150307328613/scratchpad/prov';
const NAMN = { 0: 'Som nu', A: 'A · Rutorna under flikarna', B: 'B · Talongen längst ner', C: 'C · Lagen är rutorna' };
const F2 = process.argv[3] || 'elvor';
for (const v of process.argv[2] || '0ABC') {
  const b = (n) => `<div class="${n.slice(0, 3)}"><img src="file://${PROV}/${n}.png"></div>`;
  const h = `<!doctype html><meta charset=utf8><style>body{margin:0;background:#1c1815;color:#f1e8d5;font:700 30px/1 Georgia,serif;width:1840px}h1{margin:0;padding:24px 0 20px 28px;font-size:32px}.r{display:flex;gap:20px;padding:0 28px 28px}.k{display:grid;gap:20px}.dat{width:1000px;height:724px;overflow:hidden;position:relative}.dat img{position:absolute;width:1466px;left:-233px;top:-66px}.tel{width:764px;height:1468px;overflow:hidden}.tel img{width:764px;margin-top:-62px}</style><h1>${NAMN[v]}</h1><div class=r><div class=k>${b(`dat-${v}-lagen`)}${b(`dat-${v}-${F2}`)}</div>${b(`tel-${v}-lagen`)}</div>`;
  fs.writeFileSync(`${PROV}/ark-${v}.html`, h);
  execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${PROV}/chrome-ark-${v}`, '--window-size=1840,1566', `--screenshot=${PROV}/ark-${v}.png`, `file://${PROV}/ark-${v}.html`], { stdio: 'ignore', timeout: 30000 });
}
