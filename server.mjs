import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, 'dist', 'table-tennis-frontend');
const indexFile = path.join(distDir, 'index.html');
const port = Number(process.env.PORT || 4200);
const host = '0.0.0.0';
const backendBaseUrl = (
  process.env.BACKEND_URL || 'https://table-tennis-backend-production.up.railway.app'
).replace(/\/+$/, '');

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sendFile(res, filePath, isIndex = false) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = mimeTypes[ext] || 'application/octet-stream';
  const cacheControl = isIndex
    ? 'no-cache, no-store, must-revalidate'
    : 'public, max-age=31536000, immutable';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
    });
    res.end(content);
  });
}

async function sendShareableIndex(req, res, targetType, slug) {
  let html;
  try {
    html = fs.readFileSync(indexFile, 'utf8');
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const apiPath = targetType === 'blade' ? 'blade' : 'rubber';
    const apiRes = await fetch(
      `${backendBaseUrl}/api/equipment/${apiPath}/${encodeURIComponent(slug)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (apiRes.ok) {
      const data = await apiRes.json();
      const title = `${data.name} — PingMatch`;
      const parts = [];
      parts.push(targetType === 'blade' ? 'Bois' : 'Revêtement');
      if (data.playStyleCategory) {
        parts.push(String(data.playStyleCategory).replace('_MINUS', '-').replace('_PLUS', '+'));
      }
      if (data.weightGrams) parts.push(`${data.weightGrams}g`);
      if (data.hardness) parts.push(`Dureté ${data.hardness}`);
      const plies =
        data.composition?.plies?.length > 0
          ? data.composition.plies
          : data.composition?.detectedPlies || [];
      if (plies.length > 0) parts.push(`Plis : ${plies.join(', ')}`);
      const reviewCount = Array.isArray(data.reviews) ? data.reviews.length : 0;
      if (reviewCount > 0) parts.push(`${reviewCount} avis`);

      const description = `${parts.join(' · ')} — Fiche complète sur PingMatch`;
      const imageUrl = data.imagePath
        ? data.imagePath.startsWith('http')
          ? data.imagePath
          : `${backendBaseUrl}${data.imagePath.startsWith('/') ? '' : '/'}${data.imagePath}`
        : '';
      const proto = req.headers['x-forwarded-proto'] || 'https';
      const reqHost = req.headers['x-forwarded-host'] || req.headers.host || '';
      const canonicalUrl = reqHost ? `${proto}://${reqHost}/${targetType}/${encodeURIComponent(slug)}` : '';

      const ogTags = [
        `<meta property="og:type" content="website">`,
        `<meta property="og:site_name" content="PingMatch">`,
        `<meta property="og:title" content="${escapeHtmlAttr(title)}">`,
        `<meta property="og:description" content="${escapeHtmlAttr(description)}">`,
        imageUrl ? `<meta property="og:image" content="${escapeHtmlAttr(imageUrl)}">` : '',
        canonicalUrl ? `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}">` : '',
        `<meta name="twitter:card" content="summary_large_image">`,
      ]
        .filter(Boolean)
        .join('\n  ');

      html = html
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(title)}</title>`)
        .replace('</head>', `  ${ogTags}\n</head>`);
    }
  } catch {
    // Graceful fallback to plain SPA index.html if backend is slow or unreachable
  }

  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
  });
  res.end(html);
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let safePath;
  try {
    safePath = decodeURIComponent(urlPath);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const relativePath = safePath.replace(/^\/+/, '');
  const candidate = path.resolve(distDir, relativePath || 'index.html');

  if (candidate.startsWith(distDir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    sendFile(res, candidate, candidate === indexFile);
    return;
  }

  // Enrich OpenGraph meta tags for direct shared links (/blade/:slug, /rubber/:slug)
  const shareMatch = safePath.match(/^\/(blade|rubber)\/([^/]+)\/?$/);
  if (shareMatch) {
    sendShareableIndex(req, res, shareMatch[1], shareMatch[2]);
    return;
  }

  // SPA fallback to index.html for Angular routes
  sendFile(res, indexFile, true);
});

server.listen(port, host, () => {
  console.log(`PingMatch frontend serving ${distDir} on http://${host}:${port}`);
});
