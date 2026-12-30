'use strict';
// 网页怎么把脚本一个个叫起来：名单齐不齐，断了一个能不能拦住后面的。
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync, readdirSync } = require('node:fs');
const { resolve } = require('node:path');

const root = resolve(__dirname, '..'), read = (f) => readFileSync(resolve(root, f), 'utf8');
const page = read('index.html'), listed = [...page.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
const late = [...page.matchAll(/<script type="late" src="([^"]+)"/g)].map((m) => m[1]);      // 开了局才下载的
const files = readdirSync(resolve(root, 'js'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`);

test('每个脚本都叫到了，只叫一回，开局的 main.js 在头一批的最后', () => {
  const all = listed.concat(late);
  assert.deepEqual(all.slice().sort(), files.sort());
  assert.equal(new Set(all).size, all.length);
  assert.equal(listed.at(-1), 'js/main.js');
});

test('外镇的画、自家村里盖起来才用得上的晚到：地方多了，头一回打开也不变慢；料和菜的图标、外镇的规则和话跟着头一批', () => {
  const { G, LATER } = require('./helpers'), towns = new RegExp(`^js/(art|ui)/(${G.Town.IDS.join('|')})(?!icons\\.)\\w*\\.js$`), far = late.filter((f) => towns.test(f));
  assert.deepEqual(late.slice().sort(), files.filter((f) => [towns, ...LATER].some((re) => re.test(f))).sort());
  assert.ok(late.length && page.indexOf('<script type="late"') > page.indexOf('src="js/main.js"'), '写在 main.js 后头');
  assert.deepEqual(late.slice(late.length - far.length), far, '自家晚到的写在外镇前头');
});

test('规则归规则，画面归画面：base、shop、village、places、story 里的不碰浏览器，也不找画面和界面那边的模块', () => {
  const made = (dirs) => new Set(files.filter((f) => dirs.test(f)).flatMap((f) => [...read(f).matchAll(/\bG\.([A-Z]\w+) = /g)].map((m) => m[1])));
  const seen = made(/^js\/(art|view|ui)\//);
  for (const f of files.filter((q) => /^js\/(core\.js|base|shop|village|places|story)/.test(q))) {
    const code = read(f).replace(/\/\*[\s\S]*?\*\/|(^|[^:'"])\/\/.*$/gm, '$1'), bad = code.match(/\b(document|window|navigator|localStorage|requestAnimationFrame|getContext)\b(?!['":])/g) || [];
    assert.deepEqual([...new Set(bad.concat([...code.matchAll(/\bG\.(\w+)/g)].map((m) => m[1]).filter((n) => seen.has(n)).map((n) => 'G.' + n)))], [], f);
  }
});

test('每个脚本头一件事就是读 globalThis.G：前面断了一个，后面的才拦得住', () => {
  for (const f of files) {
    const code = read(f).split('\n').filter((l) => l.trim() && !/^\s*(\/\/|\/?\*)/.test(l));
    assert.equal(code[0], '(function (G) {', f);
    assert.equal(code.at(-1), '})(globalThis.G = globalThis.G || {});', f);
  }
});

test('补文件的那段写在网页里，赶在头一个自己的文件前面', () => {
  const guard = page.indexOf("addEventListener('error'");
  assert.ok(guard > 0, '没有补文件的那段');
  assert.ok(guard < page.indexOf('href="css/ui.css"') && guard < page.indexOf('<script src='));
});

test('登录用的那份不拦着开局：慢了、没有这一份，照样开得了门', () => {
  const others = [...page.matchAll(/<script\b[^>]*\bsrc="(?!js\/)[^"]*"[^>]*>/g)].map((m) => m[0]);
  assert.deepEqual(others, ['<script type="module" async src="dist/firebase-bridge.js">']);
});

/** 这一版的版次。网页和头一个脚本上各写一个，浏览器拿它认出「网页是新的，程序还是存着的旧的」。 */
const build = (html) => (html.match(/var BUILD = '([^']+)'/) || [])[1];
test('网页和头一个脚本写着同一个版次，以版本号开头', () => {
  const { G } = require('./helpers');
  assert.equal(listed[0], 'js/core.js');
  assert.ok(build(page), '网页上没写版次');
  assert.equal(G.BUILD, build(page));
  assert.ok(build(page) === G.VERSION || build(page).startsWith(G.VERSION + '.'), `版次 ${build(page)} 对不上版本 ${G.VERSION}`);
});

test('程序改过，版次就得换：不换的话，刚来过的人刷新以后新旧混着跑', (t) => {
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 });
  let live;
  try { live = git('show', 'origin/main:index.html'); } catch (e) { return t.skip('不知道线上是哪一版'); }
  if (!git('diff', '--name-only', 'origin/main', '--', 'index.html', 'css', 'js').trim()) return;
  assert.notEqual(build(page), build(live), '比线上多了改动，把 index.html 的 BUILD 和 js/core.js 的 G.BUILD 一起换一个');
});

test('图标一个名字只画一次：重名的，后头那个会把前头的盖掉', () => {
  const names = [...read('js/art/icons.js').matchAll(/^  defs\.(\w+) = /gm)].map((m) => m[1]);
  assert.ok(names.length > 60);
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});
test('音效也是一个名字只有一声：重名的，后头那个会把前头的盖掉', () => {
  const code = read('js/ui/audio.js'), from = code.indexOf('const SFX = {'), table = code.slice(from, code.indexOf('\n  };', from));
  const names = [...table.matchAll(/^    (\w+): \(/gm)].map((m) => m[1]);
  assert.ok(names.length > 40);
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});
