'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');

const { createApp, createStaticCache, pickEncoding, cacheControlFor, stamp } = require('../server');
/** 没装 express 的地方（没跑过 npm install），要开服务器的那条跳过，别的照样查。 */
const EXPRESS = (() => { try { return !!require.resolve('express'); } catch { return false; } })();

function request(port, reqPath, headers = {}, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: reqPath, method, headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('pickEncoding 正确协商 br / gzip 与 q=0 权重', () => {
  assert.equal(pickEncoding('gzip, deflate, br'), 'br');
  assert.equal(pickEncoding('gzip, deflate'), 'gzip');
  assert.equal(pickEncoding('br;q=0, gzip;q=1'), 'gzip');
  assert.equal(pickEncoding('gzip;q=1, br;q=0.5'), 'gzip');
  assert.equal(pickEncoding('br;q=0, gzip;q=0'), null);
  assert.equal(pickEncoding(''), null);
});

test('cacheControlFor 按文件类型和版本参数返回正确缓存策略', () => {
  assert.equal(cacheControlFor('.html', {}), 'no-cache');
  assert.equal(cacheControlFor('.html', { v: '2.5.1' }), 'no-cache');
  assert.equal(cacheControlFor('.js', { v: '2.5.1' }), 'public, max-age=31536000, immutable');
  assert.equal(cacheControlFor('.css', { r: '12345' }), 'public, max-age=31536000, immutable');
  assert.equal(cacheControlFor('.js', {}), 'no-cache', '没带版本的程序和样式，每回都要问一声，不然换了版还拿着旧的');
  assert.equal(cacheControlFor('.css', {}), 'no-cache');
  assert.equal(cacheControlFor('.png', {}), 'public, max-age=86400, stale-while-revalidate=604800');
});

test('网页里自己的文件，网址都盖上内容的记号；写死的旧版次换掉，别人的、没有的不动', () => {
  const tag = (file) => ({ 'js/a.js': 'aa', 'css/ui.css': 'cc', 'dist/b.js': 'bb' }[file]);
  assert.equal(stamp('<script src="js/a.js"></script><script type="late" src="js/a.js?v=2.5.1"></script><link rel="stylesheet" href="css/ui.css"><script type="module" async src="dist/b.js"></script>', tag),
    '<script src="js/a.js?v=aa"></script><script type="late" src="js/a.js?v=aa"></script><link rel="stylesheet" href="css/ui.css?v=cc"><script type="module" async src="dist/b.js?v=bb"></script>');
  const rest = '<script src="js/none.js"></script><link href="https://fonts.googleapis.com/js/a.js"><link rel="artifact-thumbnail" href="thumb.png">';
  assert.equal(stamp(rest, tag), rest);
});

test('记号照内容算：云上打包会把改动时间抹成一样的，只改了字、大小没变，也得认出来', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bistro-')), file = path.join(dir, 'a.js'), same = new Date(1980, 0, 1);
  const read = (text) => { fs.writeFileSync(file, text); fs.utimesSync(file, same, same); return createStaticCache().getEntry(file).tag; };
  const [one, two, back] = [read("BUILD = '2.5.1'"), read("BUILD = '2.5.2'"), read("BUILD = '2.5.1'")];
  fs.unlinkSync(file);
  fs.rmdirSync(dir);
  assert.notEqual(one, two);
  assert.equal(one, back, '内容一样，记号就一样，不用重下');
});

test('HTTP 静态服务支持 Brotli/Gzip 压缩缓存、ETag 304、长缓存与路径安全', { skip: !EXPRESS && '没装 express' }, async (t) => {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  t.after(() => server.close());
  const { port } = server.address();

  const cssRaw = fs.readFileSync(path.resolve(__dirname, '../css/ui.css'));

  // 1. Brotli 压缩；没带版本参数的，每回问一声
  const brRes = await request(port, '/css/ui.css', { 'Accept-Encoding': 'gzip, deflate, br' });
  assert.equal(brRes.status, 200);
  assert.equal(brRes.headers['content-encoding'], 'br');
  assert.equal(brRes.headers.vary, 'Accept-Encoding');
  assert.equal(brRes.headers['cache-control'], 'no-cache');
  assert.ok(brRes.body.length < cssRaw.length * 0.3, 'CSS Brotli 体积应大幅缩小');
  assert.deepEqual(zlib.brotliDecompressSync(brRes.body), cssRaw);

  // 2. ETag / If-None-Match 304
  const notMod = await request(port, '/css/ui.css', {
    'Accept-Encoding': 'br',
    'If-None-Match': brRes.headers.etag,
  });
  assert.equal(notMod.status, 304);
  assert.equal(notMod.body.length, 0);

  // 3. Gzip 回退 + 版本参数 immutable
  const gzRes = await request(port, '/js/ui/account.js?v=2.5.1', { 'Accept-Encoding': 'gzip' });
  assert.equal(gzRes.status, 200);
  assert.equal(gzRes.headers['content-encoding'], 'gzip');
  assert.equal(gzRes.headers['cache-control'], 'public, max-age=31536000, immutable');
  const acctRaw = fs.readFileSync(path.resolve(__dirname, '../js/ui/account.js'));
  assert.deepEqual(zlib.gunzipSync(gzRes.body), acctRaw);

  // 4. HTML 使用 no-cache 且支持 Brotli
  const htmlRes = await request(port, '/', { 'Accept-Encoding': 'br' });
  assert.equal(htmlRes.status, 200);
  assert.equal(htmlRes.headers['content-encoding'], 'br');
  assert.equal(htmlRes.headers['cache-control'], 'no-cache');
  assert.equal(htmlRes.headers['cross-origin-opener-policy'], 'same-origin-allow-popups');

  // 网页里叫的每个文件都带着记号，照着要得到，而且存一年
  const html = zlib.brotliDecompressSync(htmlRes.body).toString('utf8'), urls = [...html.matchAll(/\s(?:src|href)="((?:js|css)\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(urls.length > 250);
  assert.deepEqual(urls.filter((u) => !/\?v=[0-9a-f]{12}$/.test(u)), []);
  for (const u of [urls[0], urls.at(-1), urls.find((x) => x.startsWith('css/'))]) {
    const r = await request(port, '/' + u);
    assert.equal(r.status, 200);
    assert.equal(r.headers['cache-control'], 'public, max-age=31536000, immutable');
    assert.deepEqual(r.body, fs.readFileSync(path.resolve(__dirname, '..', u.split('?')[0])));
  }
  const again = await request(port, '/index.html', { 'Accept-Encoding': 'br', 'If-None-Match': htmlRes.headers.etag });
  assert.equal(again.status, 304);

  // 5. PNG 二进制不做二次压缩
  const pngRes = await request(port, '/thumb.png', { 'Accept-Encoding': 'br, gzip' });
  assert.equal(pngRes.status, 200);
  assert.equal(pngRes.headers['content-encoding'], undefined);
  assert.equal(pngRes.headers['cache-control'], 'public, max-age=86400, stale-while-revalidate=604800');

  // 6. 敏感文件与目录穿越拦截
  for (const blocked of ['/server.js', '/.firebaserc', '/firebase-applet-config.json', '/js/../server.js', '/js/%2e%2e/server.js']) {
    const r = await request(port, blocked);
    assert.equal(r.status, 404, `${blocked} 应返回 404`);
  }
});
