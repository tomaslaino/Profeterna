// Fotograferar gymmets lokaler i den riktiga sajten: node foto.mjs [lokaler] [dator|tel|bada|bred] [sekund|liv]
//   node foto.mjs abcdefghi bada 16   → ut/a-dator.png, ut/a-tel.png …
// En webbläsare, två flikar i taget. Worktreens public/ som den står, resten hämtas från matchfixarna.se (cache/), och
// skulden svarar servern här på själv: ingenting sparas hos den riktiga tjänsten.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
const [vilka = 'abcdefghi', vy = 'bada', sek = '16'] = process.argv.slice(2);
const HERE = import.meta.dirname; const PUB = path.resolve(process.env.PUB || path.join(HERE, '../../public')); const UT = path.join(HERE, 'ut'); const CACHE = path.join(HERE, 'cache');
for (const d of [UT, CACHE]) fs.mkdirSync(d, { recursive: true });
const TYP = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer(async (q, s) => {
  try {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html';
    const h = { 'Cache-Control': 'no-store', 'Content-Type': TYP[path.extname(p)] || 'application/octet-stream' };
    if (p === '/sw.js') { s.writeHead(404); return s.end(); }
    if (p === '/skuld') { s.writeHead(200, { 'Content-Type': 'application/json' }); return s.end('{"omg":{}}'); }
    const lok = path.join(PUB, p); let b;
    if (lok.startsWith(PUB) && fs.existsSync(lok) && fs.statSync(lok).isFile()) b = fs.readFileSync(lok);
    else { const f = path.join(CACHE, encodeURIComponent(p)); if (!fs.existsSync(f)) { const r = await fetch(`https://matchfixarna.se${p}`); if (!r.ok) { s.writeHead(404); return s.end(); } fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); } b = fs.readFileSync(f); }
    s.writeHead(200, h); s.end(b);
  } catch (e) { s.writeHead(500); s.end(String(e)); }
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const bas = `http://localhost:${srv.address().port}/`;
const prof = fs.mkdtempSync(path.join(HERE, 'prof-'));
const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--use-angle=metal', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const sov = (ms) => new Promise((r) => setTimeout(r, ms));
let kod = 0;
const slut = () => { try { c.kill(); } catch { /* redan stängd */ } srv.close(); setTimeout(() => { fs.rmSync(prof, { recursive: true, force: true }); process.exit(kod); }, 500); };
const PF = path.join(prof, 'DevToolsActivePort'); for (let i = 0; i < 100 && !fs.existsSync(PF); i++) await sov(100);
const port = fs.readFileSync(PF, 'utf8').split('\n')[0];
async function flik() {
  // (eget fönster: en flik i bakgrunden ritar inget)
  const w0 = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl); await new Promise((r) => { w0.onopen = r; });
  const id = await new Promise((ok) => { w0.onmessage = (e) => ok(JSON.parse(e.data).result.targetId); w0.send(JSON.stringify({ id: 1, method: 'Target.createTarget', params: { url: 'about:blank', newWindow: true } })); }); w0.close();
  const t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.id === id);
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  const F = { namn: '', fel: [] }; let n = 0; const v = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { v.get(m.id)?.(m); v.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') F.fel.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 500)); else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) { const s = m.params.args.map((a) => String(a.value ?? a.description ?? '')).join(' '); if (/Gymmet|rum-gym|THREE|shader/i.test(s)) F.fel.push(s.slice(0, 600)); } };
  F.s = (method, params = {}) => new Promise((ok) => { const id = ++n; v.set(id, ok); ws.send(JSON.stringify({ id, method, params })); });
  await F.s('Runtime.enable'); await F.s('Page.enable');
  return F;
}
const jobb = [...vilka].flatMap((l) => (vy === 'bada' ? ['dator', 'tel'] : [vy]).map((d) => [l, d]));
async function arbeta() {
  const F = await flik();
  for (let j = jobb.shift(); j; j = jobb.shift()) {
    const [l, d] = j; const t0 = Date.now(); F.fel.length = 0;
    const [w, h, dpr] = d === 'dator' ? [1440, 740, 1] : d === 'bred' ? [1500, 722, 1] : [412, 860, 1.5];
    await F.s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: d === 'tel' });
    await F.s('Page.navigate', { url: `${bas}?rum-gym&rum-gym-prov&rum-gym-lokal=${l}${sek === 'liv' ? '' : `&rum-t=${sek}`}&rum-gym-skuld=${encodeURIComponent(`${bas}skuld`)}` });
    let klar = false; for (let i = 0; i < 80 && !klar && !F.fel.length; i++) { await sov(150); klar = (await F.s('Runtime.evaluate', { expression: sek === 'liv' ? 'Boolean(window.__gym && __gym.t > 13)' : 'Boolean(document.body && document.body.dataset.gymKlar)', returnByValue: true })).result?.result?.value; }
    await sov(600); // (mörkret i porten tonar bort på 0,4 s)
    const i = await F.s('Runtime.evaluate', { expression: 'window.__gym ? JSON.stringify(__gym.r.info.render) : ""', returnByValue: true });
    if (process.env.JS) { const q = await F.s('Runtime.evaluate', { expression: process.env.JS, returnByValue: true, awaitPromise: true }); console.log(l, d, q.result?.result?.value ?? JSON.stringify(q.result?.exceptionDetails?.exception?.description)); }
    const b = await F.s('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(UT, `${process.env.FORE || ''}${l}-${d}.png`), Buffer.from(b.result.data, 'base64'));
    if (!klar) kod = 1;
    console.log(l, d, klar ? 'ok' : 'INTE KLAR', `${((Date.now() - t0) / 1000).toFixed(1)} s`, i.result?.result?.value || '', ...F.fel);
  }
}
setTimeout(() => { console.error('tidsgräns'); kod = 1; slut(); }, 60000);
await Promise.all([arbeta(), arbeta()]);
slut();
