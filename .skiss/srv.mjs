// provserver: skisserna och grenens public/
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const S = '/private/tmp/claude-503/s/547617227228/scratchpad'; const P = '/Users/tomaslaino/Kod/Profeterna/.claude/worktrees/utvardering-djup/public';
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json' };
http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); for (const f of [path.join(S, u), path.join(P, u)]) if (fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(r); } r.writeHead(404); r.end(); }).listen(4997, '127.0.0.1');
