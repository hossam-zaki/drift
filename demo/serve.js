// Shows Drift in a browser on this computer only: demo page at /, the real app at /tv/.
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.woff2': 'font/woff2'};
http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]);
  const f = p === '/' ? path.join(__dirname, 'index.html') : p === '/tv/spotify-login.js' ? path.join(__dirname, 'spotify-login.js') : p.startsWith('/tv/') ? path.join(APP, p.slice(4)) : '';
  if (!f || (!f.startsWith(APP + path.sep) && !f.startsWith(__dirname + path.sep)) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); r.end(); return; }
  const size = fs.statSync(f).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
  const h = {'Content-Type': TYPES[path.extname(f)] || 'text/plain', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store'};
  let a = 0, b = size - 1;
  if (m) { a = +m[1]; if (m[2]) b = Math.min(b, +m[2]); if (a > b) { r.writeHead(416, {'Content-Range': 'bytes */' + size}); r.end(); return; } h['Content-Range'] = `bytes ${a}-${b}/${size}`; }
  h['Content-Length'] = b - a + 1;
  r.writeHead(m ? 206 : 200, h);
  fs.createReadStream(f, {start: a, end: b}).on('error', () => r.destroy()).pipe(r);
}).listen(8765, '127.0.0.1');
