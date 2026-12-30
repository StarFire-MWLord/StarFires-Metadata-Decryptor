const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PASSWORD = process.env.ACCESS_PASSWORD || '1218';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.json': 'application/json; charset=utf-8',
};

const SITE = path.join(__dirname, 'site');

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/auth') {
    let body = '';
    req.on('data', c => { if (body.length < 1024) body += c; });
    req.on('end', () => {
      try {
        const { password } = JSON.parse(body);
        const ok = password === PASSWORD;
        res.writeHead(ok ? 200 : 401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok }));
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false }));
      }
    });
    return;
  }

  if (req.method !== 'GET') { res.writeHead(405); res.end(); return; }

  let url = req.url.split('?')[0];
  if (url === '/') url = '/index.html';
  const file = path.join(SITE, url);
  if (!path.resolve(file).startsWith(path.resolve(SITE))) { res.writeHead(403); res.end(); return; }

  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    const ext = path.extname(file);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, () => console.log(`StarFires on port ${PORT}`));
