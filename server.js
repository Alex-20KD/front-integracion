import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');

function loadDotEnv() {
  const envPath = path.join(__dirname, '.env');
  const result = {};
  if (!fs.existsSync(envPath)) return result;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    result[key] = val;
  }
  return result;
}

const dotEnv = loadDotEnv();
const PORT = Number(process.env.PORT || dotEnv.VITE_PORT || 8080);
const DEFAULT_PROXY_TARGET = (
  process.env.VITE_PROXY_TARGET ||
  dotEnv.VITE_PROXY_TARGET ||
  'http://127.0.0.1:8088'
).replace(/\/+$/, '');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

async function forwardToUpstream(req, res, targetBase, targetPath) {
  let upstreamUrl;
  try {
    upstreamUrl = new URL(targetBase.replace(/\/+$/, '') + targetPath);
  } catch {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: false, message: 'URL destino inválida', data: null }));
    return;
  }

  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const rawBody = chunks.length > 0 ? Buffer.concat(chunks) : undefined;

    const forwardHeaders = {};
    for (const key of ['authorization', 'accept', 'content-type', 'x-requested-with', 'x-request-id', 'cookie']) {
      if (req.headers[key]) forwardHeaders[key] = req.headers[key];
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    const upstreamRes = await fetch(upstreamUrl.toString(), {
      method: req.method || 'GET',
      headers: forwardHeaders,
      body: ['GET', 'HEAD'].includes((req.method || 'GET').toUpperCase()) ? undefined : rawBody,
      signal: controller.signal,
      redirect: 'manual',
    });
    clearTimeout(timeout);

    const outHeaders = {};
    for (const h of [
      'content-type',
      'content-disposition',
      'x-request-id',
      'x-upstream-addr',
      'x-upstream-status',
      'cache-control',
      'set-cookie',
    ]) {
      const v = upstreamRes.headers.get(h);
      if (v) outHeaders[h] = v;
    }

    res.writeHead(upstreamRes.status, outHeaders);
    const buf = Buffer.from(await upstreamRes.arrayBuffer());
    res.end(buf);
  } catch (err) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        status: false,
        message: `Frontend (:8080) no pudo alcanzar ${upstreamUrl.origin}: ${err?.message || 'Error de red'}`,
        data: null,
      })
    );
  }
}

const server = http.createServer(async (req, res) => {
  const url = req.url || '/';

  if (url.startsWith('/__medtriaje_proxy')) {
    const targetBase = req.headers['x-medtriaje-target'] || DEFAULT_PROXY_TARGET;
    const stripped = url.replace(/^\/__medtriaje_proxy/, '') || '/';
    await forwardToUpstream(req, res, String(targetBase), stripped);
    return;
  }

  if (
    url.startsWith('/api/') ||
    url === '/api' ||
    url.startsWith('/sanctum/') ||
    url === '/health' ||
    url.startsWith('/health?') ||
    url === '/up' ||
    url.startsWith('/up?') ||
    url === '/lb-health' ||
    url.startsWith('/lb-health?') ||
    url.startsWith('/triage/doctor/cie10') ||
    url.startsWith('/triage/doctor/medications')
  ) {
    await forwardToUpstream(req, res, DEFAULT_PROXY_TARGET, url);
    return;
  }

  const cleanPath = url.split('?')[0];
  let filePath = path.join(DIST_DIR, cleanPath === '/' ? 'index.html' : cleanPath);

  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Ejecuta primero "npm run build" dentro de frontend/.');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n=============================================================`);
  console.log(`  NODO FRONTEND MEDTRIAJE (desktop-9bjbvoa · 100.108.93.56)`);
  console.log(`  Servidor Frontend: http://0.0.0.0:${PORT}`);
  console.log(`  Proxy NGINX Unificado: http://100.108.93.56:8088 (fallback http://localhost:8088)`);
  console.log(`=============================================================\n`);
});
