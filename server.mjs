/**
 * Tiny zero-dependency static server for previewing 松间星愿 NOËL.
 * Usage: node server.mjs   (or: npm start)
 * Optional: PORT=8080 HOST=0.0.0.0 node server.mjs
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));
const PORT = Number(process.env.PORT) || 4173;
const HOST = process.env.HOST || '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    ...headers,
  });
  res.end(body);
}

const server = createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      send(response, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
      return;
    }

    const requestUrl = new URL(request.url || '/', 'http://localhost');
    let pathname;
    try {
      pathname = decodeURIComponent(requestUrl.pathname);
    } catch (error) {
      send(response, 400, 'Bad Request');
      return;
    }

    if (pathname.includes('\0')) {
      send(response, 400, 'Bad Request');
      return;
    }
    if (pathname.endsWith('/')) pathname += 'index.html';

    const filePath = resolve(ROOT, `.${pathname}`);
    const relativePath = relative(ROOT, filePath);
    const hiddenSegment = relativePath.split(sep).some((segment) => segment.startsWith('.'));
    const allowedExtension = Object.hasOwn(MIME_TYPES, extname(filePath).toLowerCase());

    if (
      filePath !== ROOT &&
      (relativePath.startsWith('..') || hiddenSegment || !allowedExtension)
    ) {
      send(response, 404, 'Not Found');
      return;
    }

    let info;
    try {
      info = await stat(filePath);
    } catch (error) {
      info = null;
    }

    if (!info || !info.isFile()) {
      const notFound = [
        '<!doctype html><html lang="zh-CN"><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width,initial-scale=1">',
        '<title>404 · 松间星愿 NOËL</title>',
        '<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#061a15;color:#f7e4ba;font:16px/1.8 Georgia,serif;text-align:center">',
        '<div><p style="font-size:48px;margin:0">✦</p><p>这一页藏进雪里了。</p>',
        '<p><a href="/" style="color:#e8bd79">回到圣诞树下</a></p></div></body></html>',
      ].join('');
      send(response, 404, notFound, { 'Content-Type': 'text/html; charset=utf-8' });
      return;
    }

    const data = await readFile(filePath);
    const extension = extname(filePath).toLowerCase();
    const cacheControl = extension === '.woff' || extension === '.woff2'
      ? 'public, max-age=604800'
      : 'no-cache';

    response.writeHead(200, {
      'Content-Type': MIME_TYPES[extension],
      'Content-Length': data.length,
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
    response.end(request.method === 'HEAD' ? undefined : data);
  } catch (error) {
    console.error('[server] Unexpected error:', error);
    if (!response.headersSent) send(response, 500, 'Internal Server Error');
    else response.end();
  }
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `Port ${PORT} is already in use. Try: PORT=4174 npm start  (PowerShell: $env:PORT=4174; npm start)`
    );
  } else {
    console.error(error);
  }
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  const shownHost = HOST === '127.0.0.1' || HOST === 'localhost' ? 'localhost' : HOST;
  console.log(`松间星愿 NOËL ✦ http://${shownHost}:${PORT}/`);
  console.log('Press Ctrl+C to stop the preview server.');
});
