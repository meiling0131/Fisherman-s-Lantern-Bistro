'use strict';
// 版本公告：版本号对得上、从新到旧、每条都有话说。
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { G } = require('./helpers');

const lines = G.VERSIONS.flatMap((v) => v.groups.flatMap(([, list]) => list));

test('最上头那版就是现在这版，往下一版比一版旧，日期跟着往前', () => {
  assert.equal(G.VERSIONS[0].v, G.VERSION);
  const num = (v) => v.split('.').reduce((n, x) => n * 100 + +x, 0);
  for (let i = 1; i < G.VERSIONS.length; i++) {
    assert.ok(num(G.VERSIONS[i].v) < num(G.VERSIONS[i - 1].v), G.VERSIONS[i].v);
    assert.ok(G.VERSIONS[i].date <= G.VERSIONS[i - 1].date, G.VERSIONS[i].v);
  }
  assert.deepEqual(G.VERSIONS.map((v) => v.v), ['2.5', '2.4', '2.3', '2.2', '2.1', '2.0', '1.5', '1.4', '1.3', '1.2', '1.1', '1.0']);
});

test('每一版有名字、有日期、有几类；每条有图标、有名字、有一句话，不重名', () => {
  for (const v of G.VERSIONS) {
    assert.ok(v.name && /^\d{4}-\d\d-\d\d$/.test(v.date) && v.groups.length, v.v);
    const names = v.groups.flatMap(([, list]) => list.map((x) => x[1]));
    assert.equal(new Set(names).size, names.length, v.v + ' 里有重名的');
    for (const [title, list] of v.groups) assert.ok(title && list.length, v.v);
  }
  for (const [icon, name, text] of lines) {
    assert.ok(icon && name && text, name);
    assert.ok(name.length <= 12 && text.length <= 64, `${name}（${text.length} 字）太长`);
  }
});

test('点得开的那几条，指着的面板真有；指着的建筑也真有', () => {
  const ui = resolve(__dirname, '../js/ui'), src = readdirSync(ui).map((f) => readFileSync(join(ui, f), 'utf8')).join('\n');
  for (const [, name, , panel, arg] of lines) {
    if (!panel) continue;
    assert.ok(new RegExp(`P(anels)?\\.define\\('${panel}'`).test(src), `${name} 指着没有的面板 ${panel}`);
    if (arg && panel === 'build') assert.ok(G.buildingDef(arg.id), `${name} 指着没有的建筑 ${arg.id}`);
  }
});

test('老存档要说的是最新这一版：说过的回数和版本一起涨', () => {
  assert.equal(G.NEWS, 9);
  assert.equal(G.VERSIONS.filter((v) => v.news).length, 8, '1.4、1.5、2.0、2.1、2.2、2.3、2.4、2.5 八版会弹公告');
  assert.equal(Math.max(...G.VERSIONS.map((v) => v.news || 0)), G.NEWS);
});
