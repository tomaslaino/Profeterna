// node foto.mjs <url> <ut.png> [w h dpr] [vänta-uttryck]
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import net from 'node:net'; import path from 'node:path';
const [url, ut, w = 1440, h = 760, dpr = 1.5, vanta = 'window.__klar'] = process.argv.slice(2);
const port = await new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const prof = fs.mkdtempSync(path.join(import.meta.dirname, 'prof-'));
const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--use-angle=metal', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sov = (ms) => new Promise((r) => setTimeout(r, ms));
const slut = (k) => { try { c.kill(); } catch {} setTimeout(() => { fs.rmSync(prof, { recursive: true, force: true }); process.exit(k); }, 400); };
setTimeout(() => { console.error('tidsgräns'); slut(1); }, 55000);
let flik; for (let i = 0; i < 60 && !flik; i++) { try { flik = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === 'page' && x.url === 'about:blank'); } catch {} await sov(200); }
const ws = new WebSocket(flik.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let n = 0; let fel = false; const v = new Map(); ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { v.get(m.id)?.(m); v.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') { fel = true; console.error('FEL', m.params.exceptionDetails.exception?.description?.slice(0, 700) || m.params.exceptionDetails.text); } else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'log'].includes(m.params.type)) console.error(m.params.type, ...m.params.args.map((a) => String(a.value ?? a.description ?? '').slice(0, 500))); };
const s = (method, params = {}) => new Promise((ok) => { const id = ++n; v.set(id, ok); ws.send(JSON.stringify({ id, method, params })); });
await s('Runtime.enable'); await s('Page.enable');
await s('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: +dpr, mobile: +w < 700 });
await s('Page.navigate', { url });
for (let i = 0; i < 225 && !fel; i++) { await sov(200); const r = await s('Runtime.evaluate', { expression: `Boolean(${vanta})`, returnByValue: true }); if (r.result?.result?.value) break; }
const extra = process.env.JS; if (extra) { const r = await s('Runtime.evaluate', { expression: extra, awaitPromise: true, returnByValue: true }); if (r.result?.result?.value !== undefined) console.log(JSON.stringify(r.result.result.value)); }
await sov(+(process.env.VILA || 300));
const b = await s('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(ut, Buffer.from(b.result.data, 'base64')); console.log('ok', ut); slut(0);
