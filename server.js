'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8080;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt']);
const MIN_COMPRESS_BYTES = 256;
const MAX_CACHE_FILE_BYTES = 2 * 1024 * 1024;
const MAX_CACHE_ENTRIES = 512;

const STATIC_DIRS = {
  css: path.resolve(ROOT, 'css'),
  js: path.resolve(ROOT, 'js'),
  dist: path.resolve(ROOT, 'dist'),
};

const ROOT_FILES = {
  '/': path.resolve(ROOT, 'index.html'),
  '/index.html': path.resolve(ROOT, 'index.html'),
  '/cover.html': path.resolve(ROOT, 'cover.html'),
  '/gallery.html': path.resolve(ROOT, 'gallery.html'),
  '/thumb.png': path.resolve(ROOT, 'thumb.png'),
};

/** Parse Accept-Encoding header and pick best supported encoding ('br' | 'gzip' | null). */
function pickEncoding(header) {
  if (!header || typeof header !== 'string') return null;
  const q = {};
  for (const part of header.split(',')) {
    const [rawName, ...params] = part.trim().toLowerCase().split(';');
    if (!rawName) continue;
    let weight = 1;
    for (const p of params) {
      const m = p.trim().match(/^q=(\d+(?:\.\d+)?)$/);
      if (m) weight = Number(m[1]);
    }
    q[rawName] = Number.isFinite(weight) ? weight : 0;
  }
  const br = q.br !== undefined ? q.br : (q['*'] || 0);
  const gz = q.gzip !== undefined ? q.gzip : (q['*'] || 0);
  if (br > 0 && br >= gz) return 'br';
  if (gz > 0) return 'gzip';
  return null;
}

/** Determine Cache-Control header based on file type and version query parameters. */
function cacheControlFor(ext, query) {
  if (ext === '.html') return 'no-cache';
  const hasVersion = Boolean(query && (typeof query.v === 'string' && query.v.length > 0 || typeof query.r === 'string' && query.r.length > 0));
  if (hasVersion) return 'public, max-age=31536000, immutable';
  if (ext === '.js' || ext === '.mjs' || ext === '.css') return 'no-cache';      // 没带版本的，每回问一声有没有变，不然换了版还拿着旧的
  return 'public, max-age=86400, stale-while-revalidate=604800';
}

const tagOf = (data) => crypto.createHash('sha1').update(data).digest('hex').slice(0, 12);

/**
 * 网页里自己的每个文件，网址都盖上内容的记号，浏览器就能一直存着：内容没变，网址不变，不用重下；变了，网址就是新的，不会新旧混着跑。
 * tag(文件) 给出记号，没有这个文件就给空的，原样留着。
 */
function stamp(html, tag) {
  return html.replace(/(\s(?:src|href)=")((?:js|css|dist)\/[^"?]+)(?:\?[^"]*)?(?=")/g, (all, head, file) => {
    const t = tag(file);
    return t ? `${head}${file}?v=${t}` : all;
  });
}

function createStaticCache() {
  const cache = new Map();

  function getEntry(filePath) {
    let stat;
    try {
      stat = fs.statSync(filePath);
    } catch {
      return null;
    }
    if (!stat.isFile()) return null;

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    if (stat.size > MAX_CACHE_FILE_BYTES) {
      const tag = `${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}`;
      return { filePath, ext, contentType, tag, raw: null, mtimeMs: stat.mtimeMs, size: stat.size, uncached: true };
    }

    const existing = cache.get(filePath);
    if (existing && existing.mtimeMs === stat.mtimeMs && existing.size === stat.size) {
      return existing;
    }

    const raw = fs.readFileSync(filePath);
    const compressible = COMPRESSIBLE_EXTS.has(ext) && raw.length >= MIN_COMPRESS_BYTES;
    const entry = {
      filePath,
      ext,
      contentType,
      tag: tagOf(raw),      // 照内容算，不看改动时间：云上打包会把时间都抹成一样的
      raw,
      mtimeMs: stat.mtimeMs,
      size: stat.size,
      compressible,
      br: null,
      gzip: null,
      page: null,
    };

    if (cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }
    cache.set(filePath, entry);
    return entry;
  }

  /** 网页送出去以前先盖记号：里头哪个文件变了，网页也就跟着变。 */
  function getPage(entry) {
    const text = stamp(entry.raw.toString('utf8'), (file) => (getEntry(path.resolve(ROOT, file)) || {}).tag);
    if (!entry.page || entry.page.text !== text) entry.page = { ...entry, text, raw: Buffer.from(text), tag: tagOf(text), br: null, gzip: null, page: null };
    return entry.page;
  }

  function getCompressed(entry, encoding) {
    if (!entry.compressible || !encoding) return null;
    if (encoding === 'br') {
      if (!entry.br) {
        entry.br = zlib.brotliCompressSync(entry.raw, {
          params: {
            [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT,
            [zlib.constants.BROTLI_PARAM_QUALITY]: 6,
            [zlib.constants.BROTLI_PARAM_SIZE_HINT]: entry.raw.length,
          },
        });
      }
      return entry.br;
    }
    if (encoding === 'gzip') {
      if (!entry.gzip) {
        entry.gzip = zlib.gzipSync(entry.raw, { level: 7 });
      }
      return entry.gzip;
    }
    return null;
  }

  return { getEntry, getPage, getCompressed };
}

function createApp() {
  const app = require('express')();
  const staticCache = createStaticCache();

  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/healthz', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ status: 'ok' });
  });

  function serveFile(req, res, filePath) {
    let entry = staticCache.getEntry(filePath);
    if (!entry) {
      res.status(404).type('text/plain').send('Not Found');
      return;
    }
    if (entry.ext === '.html') entry = staticCache.getPage(entry);

    const cacheControl = cacheControlFor(entry.ext, req.query);
    res.setHeader('Cache-Control', cacheControl);
    res.setHeader('Content-Type', entry.contentType);

    if (entry.uncached) {
      res.setHeader('ETag', `W/"${entry.tag}"`);
      if (req.headers['if-none-match'] === `W/"${entry.tag}"`) {
        res.status(304).end();
        return;
      }
      res.sendFile(filePath);
      return;
    }

    let encoding = null;
    let body = entry.raw;
    if (entry.compressible) {
      res.setHeader('Vary', 'Accept-Encoding');
      const preferred = pickEncoding(req.headers['accept-encoding']);
      const compressed = staticCache.getCompressed(entry, preferred);
      if (compressed && compressed.length < entry.raw.length) {
        encoding = preferred;
        body = compressed;
      }
    }

    const etag = `W/"${entry.tag}-${encoding || 'raw'}"`;
    res.setHeader('ETag', etag);
    if (encoding) res.setHeader('Content-Encoding', encoding);

    const inm = req.headers['if-none-match'];
    if (inm && inm.split(',').map((s) => s.trim()).includes(etag)) {
      res.status(304).end();
      return;
    }

    res.setHeader('Content-Length', String(body.length));
    if (req.method === 'HEAD') {
      res.status(200).end();
      return;
    }
    res.status(200).end(body);
  }

  for (const [routePath, filePath] of Object.entries(ROOT_FILES)) {
    app.get(routePath, (req, res) => serveFile(req, res, filePath));
    app.head(routePath, (req, res) => serveFile(req, res, filePath));
  }

  for (const [prefix, baseDir] of Object.entries(STATIC_DIRS)) {
    const handler = (req, res) => {
      let decoded;
      try {
        decoded = decodeURIComponent(req.path);
      } catch {
        res.status(400).type('text/plain').send('Bad Request');
        return;
      }
      const rel = decoded.replace(/^\/+/, '');
      if (!rel || rel.includes('\0')) {
        res.status(404).type('text/plain').send('Not Found');
        return;
      }
      const resolved = path.resolve(baseDir, rel);
      if (!resolved.startsWith(baseDir + path.sep)) {
        res.status(404).type('text/plain').send('Not Found');
        return;
      }
      serveFile(req, res, resolved);
    };
    app.use(`/${prefix}`, (req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      handler(req, res);
    });
  }

  app.use((req, res) => {
    res.status(404).type('text/plain').send('Not Found');
  });

  return app;
}

if (require.main === module) {
  if (!fs.existsSync(path.join(STATIC_DIRS.dist, 'firebase-bridge.js'))) console.warn('没有 dist/firebase-bridge.js，页面上不会有登录：先跑 npm run build');
  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fisherman's Lantern Bistro listening on port ${PORT}`);
  });
}

module.exports = { createApp, createStaticCache, pickEncoding, cacheControlFor, stamp };
