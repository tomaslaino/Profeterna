// Testversion på datorn: repots public/ som det står, resten läses från matchfixarna.se.
// Klockan i sidan står på lördag före spelstopp, tipsen är dagens riktiga (samtal.json), och allt som
// sparas eller delas stannar här: sparandet svarar bara ok, gängets kupong i realtid går genom en
// stubbe i samma server (andra ur worker/kupongen.mjs). Lyssnar bara på den här datorn.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const PUB = fs.realpathSync(path.join(REPO, 'public'));
const PROV = process.env.PROV || '/private/tmp/claude-503/s/150307328613/scratchpad/prov';
const CACHE = path.join(PROV, 'cache');
const NU = process.env.NU || new Date().toISOString();
fs.mkdirSync(CACHE, { recursive: true });
const { andra } = await import(path.join(REPO, 'worker/kupongen.mjs'));
const TYP = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };

// Först i sidan: klockan flyttas, och inget anrop når de riktiga tjänsterna eller liveresultaten.
const FORST = `<script>(() => {
  const RD = Date; const d = RD.parse(${JSON.stringify(NU)}) - RD.now(); const nu = () => RD.now() + d;
  function D2(...a) { if (!new.target) return new RD(nu()).toString(); return Reflect.construct(RD, a.length ? a : [nu()], new.target); }
  D2.prototype = RD.prototype; Object.setPrototypeOf(D2, RD); D2.now = nu;
  window.Date = D2;
  const STOPP = /(^|\\.)(workers\\.dev|espn\\.com|svenskaspel\\.se)$/;
  const stoppad = (u) => { try { return STOPP.test(new URL(String(u).replace(/^ws/, 'http'), location.href).hostname); } catch { return false; } };
  const f0 = window.fetch;
  window.fetch = function (inp, init) { const u = typeof inp === 'string' ? inp : (inp && inp.url) || String(inp); return stoppad(u) ? Promise.reject(new TypeError('Failed to fetch')) : f0.call(this, inp, init); };
  window.WebSocket = new Proxy(window.WebSocket, { construct(t, a) { if (stoppad(a[0])) throw new DOMException('stoppad', 'SecurityError'); return new t(...a); } });
  if (navigator.sendBeacon) { const b0 = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = (u, x) => (stoppad(u) ? false : b0(u, x)); }
  const o0 = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u, ...r) { return o0.call(this, m, stoppad(u) ? '/__stoppad' : u, ...r); };
})();</script>`;

// Tillbaka till lördagen: det som har hänt efter klockan i sidan (NU) tas bort ur sajtens data – resultaten i
// matcherna och omgången i tipparhistoriken –, så att kupongen går att fylla i fast omgången är spelad.
const NU_MS = Date.parse(NU);
function tillbaka(p, buf) {
  const j = JSON.parse(buf.toString('utf8'));
  if (p === '/data/matches.json') {
    for (const m of j.matches || []) {
      if (!(Date.parse(m.kickoff) > NU_MS)) continue;
      Object.assign(m, { status: 'STATUS_SCHEDULED', completed: false, score: null, score90: null, shootout: null });
      delete m.v; delete m.y;
    }
  } else if (Array.isArray(j.rounds)) j.rounds = j.rounds.filter((r) => !(Date.parse(r.from) > NU_MS));
  return Buffer.from(JSON.stringify(j));
}

async function fjarr(sokv) {
  const f = path.join(CACHE, encodeURIComponent(sokv));
  if (fs.existsSync(f)) return fs.readFileSync(f);
  const r = await fetch('https://matchfixarna.se' + sokv);
  if (!r.ok) return null;
  const b = Buffer.from(await r.arrayBuffer());
  fs.writeFileSync(f, b);
  return b;
}

const srv = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    let p = decodeURIComponent(u.pathname);
    const vard = req.headers.host || `localhost:${srv.address().port}`;
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Cache-Control': 'no-store' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
    if (p === '/api/stryktipset') {
      const f = path.join(CACHE, 'st-' + encodeURIComponent(u.search || '-'));
      if (!fs.existsSync(f)) { const r = await fetch('https://profeterna-kupong.fritid-moln.workers.dev/stryktipset' + (u.search || '')); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); }
      res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
      res.end(fs.readFileSync(f));
      return;
    }
    if (p === '/api/samtal' || p === '/__spara') {
      req.resume();
      res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
      res.end(p === '/__spara' ? '{"ok":true}' : fs.readFileSync(path.join(PROV, 'samtal.json'), 'utf8'));
      return;
    }
    if (p === '/sw.js' || p === '/__stoppad') { res.writeHead(404, cors); res.end(); return; }
    if (p === '/') p = '/index.html';
    let buf = null;
    const lokal = path.join(PUB, p);
    if (lokal.startsWith(PUB) && fs.existsSync(lokal) && fs.statSync(lokal).isFile()) buf = fs.readFileSync(lokal);
    else buf = await fjarr(p);
    if (!buf) { res.writeHead(404, cors); res.end('saknas'); return; }
    if (p === '/data/matches.json' || p === '/data/tippare.json') buf = tillbaka(p, buf);
    if (p === '/data/kuponger.json') {
      const j = JSON.parse(buf.toString('utf8'));
      j.save = `http://${vard}/__spara`;
      j.samtal.endpoint = `http://${vard}/api/samtal`;
      j.samtal.rummet = `ws://${vard}/rum`;
      buf = Buffer.from(JSON.stringify(j));
    }
    if (p === '/index.html') {
      buf = Buffer.from(buf.toString('utf8').replace('<head>', '<head>\n  ' + FORST).replace(/<title>[^<]*<\/title>/, '<title>Testversion · Matchfixarna</title>'));
    }
    res.writeHead(200, { ...cors, 'Content-Type': TYP[path.extname(p)] || 'application/octet-stream' });
    res.end(buf);
  } catch (e) {
    res.writeHead(500); res.end(String(e));
  }
});

// Gängets kupong i realtid, bara mellan fönster på den här datorn (/kupong; /rum och /bild finns inte här).
const lagen = new Map();
const alla = new Set();
const ram = (text) => {
  const b = Buffer.from(text);
  const h = b.length < 126 ? Buffer.from([0x81, b.length]) : b.length < 65536 ? Buffer.from([0x81, 126, b.length >> 8, b.length & 255]) : (() => { const x = Buffer.alloc(10); x[0] = 0x81; x[1] = 127; x.writeBigUInt64BE(BigInt(b.length), 2); return x; })();
  return Buffer.concat([h, b]);
};
srv.on('upgrade', (req, sock) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname !== '/kupong') { sock.destroy(); return; }
  const acc = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acc}\r\n\r\n`);
  const k = { sock, id: u.searchParams.get('id'), vem: u.searchParams.get('vem') };
  alla.add(k);
  sock.write(ram(JSON.stringify({ lage: lagen.get(k.id) || null })));
  let buf = Buffer.alloc(0);
  sock.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return;
      const op = buf[0] & 15;
      let len = buf[1] & 127; let o = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); o = 4; } else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); o = 10; }
      if (buf.length < o + 4 + len) return;
      const mask = buf.subarray(o, o + 4);
      const data = Buffer.from(buf.subarray(o + 4, o + 4 + len));
      for (let i = 0; i < data.length; i++) data[i] ^= mask[i % 4];
      buf = buf.subarray(o + 4 + len);
      if (op === 8) { sock.end(); return; }
      if (op !== 1) continue;
      const msg = data.toString('utf8');
      if (msg === 'ping') { sock.write(ram('pong')); continue; }
      let j; try { j = JSON.parse(msg); } catch { continue; }
      const old = lagen.get(k.id);
      const lage = { ...andra(old, j, k.vem), id: k.id, v: ((old && old.v) || 0) + 1, av: k.vem || null, t: Date.now() };
      lagen.set(k.id, lage);
      for (const w of alla) if (w.id === k.id) { try { w.sock.write(ram(JSON.stringify(w === k && Number.isInteger(j.n) ? { lage, kvitto: j.n } : { lage }))); } catch {} }
    }
  });
  const bort = () => alla.delete(k);
  sock.on('close', bort); sock.on('error', bort);
});
process.on('uncaughtException', (e) => { try { fs.appendFileSync(path.join(PROV, 'test.log'), `${new Date().toISOString()} ${e && e.stack}\n`); } catch {} });
srv.listen(Number(process.env.PORT) || 0, '127.0.0.1', () => {
  fs.writeFileSync(path.join(PROV, 'testport'), String(srv.address().port));
  console.log('port', srv.address().port);
});
