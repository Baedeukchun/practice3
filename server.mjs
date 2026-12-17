import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
export function createAppServer() {
  return createServer(async (req, res) => {
    try {
      let pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const allowed = ['/index.html', '/albums/index.html', '/album/index.html', '/config.js'];
      if (!allowed.includes(pathname) && !/^\/(assets|js)\/[a-zA-Z0-9_-]+\.(svg|css|js)$/.test(pathname)) {
        res.writeHead(404); res.end('Not found'); return;
      }
      const data = await readFile(path.join(root, pathname));
      res.writeHead(200, { 'Content-Type': mime[path.extname(pathname)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(data);
    } catch { res.writeHead(404); res.end('Not found'); }
  });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  createAppServer().listen(port, '127.0.0.1', () => console.log(`Shared-Album: http://localhost:${port}`));
}
