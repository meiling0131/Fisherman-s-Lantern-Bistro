'use strict';
// 网页怎么把脚本一个个叫起来：名单齐不齐，断了一个能不能拦住后面的。
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { resolve } = require('node:path');

const root = resolve(__dirname, '..'), read = (f) => readFileSync(resolve(root, f), 'utf8');
const page = read('index.html'), listed = [...page.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
const files = ['js', 'js/art'].flatMap((d) => readdirSync(resolve(root, d)).filter((f) => f.endsWith('.js')).map((f) => `${d}/${f}`));

test('每个脚本都叫到了，只叫一回，开局的 main.js 在最后', () => {
  assert.deepEqual(listed.slice().sort(), files.sort());
  assert.equal(new Set(listed).size, listed.length);
  assert.equal(listed.at(-1), 'js/main.js');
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

test('图标一个名字只画一次：重名的，后头那个会把前头的盖掉', () => {
  const names = [...read('js/art/icons.js').matchAll(/^  defs\.(\w+) = /gm)].map((m) => m[1]);
  assert.ok(names.length > 60);
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});
test('音效也是一个名字只有一声：重名的，后头那个会把前头的盖掉', () => {
  const code = read('js/audio.js'), from = code.indexOf('const SFX = {'), table = code.slice(from, code.indexOf('\n  };', from));
  const names = [...table.matchAll(/^    (\w+): \(/gm)].map((m) => m[1]);
  assert.ok(names.length > 40);
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});
