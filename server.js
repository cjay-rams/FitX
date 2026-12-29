import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import health from './api/health.js';
import auth from './api/auth.js';

// The local server exposes only known public files and the health endpoint.
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/main.js', ['main.js', 'application/javascript; charset=utf-8']],
  ['/fitx.svg', ['fitx.svg', 'image/svg+xml']],
  ['/login.html', ['login.html', 'text/html; charset=utf-8']],
  ['/register.html', ['register.html', 'text/html; charset=utf-8']],
  ['/dashboard.html', ['dashboard.html', 'text/html; charset=utf-8']],
  ['/auth.css', ['auth.css', 'text/css; charset=utf-8']],
  ['/auth.js', ['auth.js', 'application/javascript; charset=utf-8']]
]);
const port = Number(process.env.PORT || 3000);
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/api/health') return health(req, res);
  if (pathname === '/api/auth') return auth(req, res);
  const file = files.get(pathname);
  if (!file || !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not found');
  }
  try {
    const content = await readFile(new URL('./public/' + file[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': file[1], 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Unable to open page');
  }
});
server.listen(port, '127.0.0.1', () => console.log('FitX is running at http://localhost:' + server.address().port));
