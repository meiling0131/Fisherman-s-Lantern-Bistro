'use strict';
// 给外镇拍照：画好了要真的看一眼。运行前在仓库根目录 npm install --no-save playwright-core
//   node tests/look.cjs sand 图.png                     整张镇子拼成一张（人和字都在里头）
//   node tests/look.cjs sand 图.png at=30,12            游戏里的样子，她站在第 30 列、第 12 行
//   node tests/look.cjs sand 图.png show=station        驿站里那张卡；ride、back 是路上那几秒，book 是游记，cards 是一张张明信片，gallery 是登记在图鉴里的每一张
// 后面还能写：size=1180x710（iPad，手机是 390x844、844x390） day=19 clock=10（夜里写 20.5，中秋写 day=24） open=all（没开的写 open=，只开几片写 open=dune,grape）
//   mate=1 阿舟跟着去  crop=x,y,w,h 只要这一块（像素）  zoom=2 放大  js=… 拍以前在页面里跑一段，s 是存档
// demo 是 tests/sample 那处样子。页面里报的错会打印出来，没有才算过。
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { readFileSync, writeFileSync } = require('node:fs');
const { chromium } = require('playwright-core');

const [, , id, out, ...rest] = process.argv, o = Object.assign({ size: '1180x710', day: 19, clock: 10, open: 'all', zoom: 1 }, Object.fromEntries(rest.map((q) => [q.slice(0, q.indexOf('=')), q.slice(q.indexOf('=') + 1)])));
const [width, height] = o.size.split('x').map(Number), root = resolve(__dirname, '..');

/** 样样升满、路都通了的一局，人到了那儿；show 写了的先不去。 */
function begin([id, o]) {
  const s = G.newState(), town = G.TOWNS[id], clock = +o.clock, skip = () => { for (let i = 0; i < 9 && G.Scenes.on(); i++) G.Scenes.skip(); };
  Object.assign(s, { day: +o.day, coins: 9600, draws: 99, news: 99 });
  Object.assign(s.flags, { wished: true, decor: true, hopes: 1, told: s.day }); Object.assign(s.tale, { from: 1, read: 9, home: o.mate ? 9 : 0 }); s.side.free = s.wear.seen = 1; s.zhou.seen = 2;
  for (const k of Object.keys(s.buildings)) s.buildings[k] = G.buildingDef(k).max;
  s.daily = G.newDaily(s.day); Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1 });
  G.Side.due = () => ''; G.Side.visitor = G.Tale.visitor = () => null; G.Tale.due = () => false;      // 支线、他回来的那一晚，都别来打岔
  G.Main.begin(s); if (G.UI.titleShown()) G.UI.enter();
  skip(); if (G.Home.inside) G.Home.leave();
  Object.assign(s.towns[id], { been: 2, seen: o.show === 'book' ? Object.fromEntries(town.out.sights.map((q) => [q.id, s.day])) : {}, open: Object.fromEntries((o.open === 'all' ? Object.keys(town.out.areas) : o.open.split(',').filter(Boolean)).map((a) => [a, s.day])) });
  s.clock = 10;                                          // 晚了就没车了：先到了再拨钟
  if (!o.show) { G.Town.go(id); skip(); }
  s.clock = clock;
  if (o.js) new Function('s', o.js)(s);
  G.Panels.close();
}
/** 一屏一屏地画，拼成一整张。 */
function whole([crop, zoom]) {
  const R = G.Render, p = G.player, W = G.map.w * G.TILE, H = G.map.h * G.TILE, all = G.Px.make(W, H), g = all.getContext('2d'), from = document.getElementById('world'), at = [p.x, p.y];
  const { night } = G.Light;
  G.Sim.paused = true; G.Folk.queue = () => {}; G.Light.night = (dark, lit) => night(dark, lit, false);      // 她跟着镜头跑，每一屏都有一个：拼图里不画她，也不画她提的灯
  for (let i = 0; i < 90; i++) R.draw(0.05);
  for (let y = R.h / 2; y < H + R.h / 2; y += R.h * 0.5) for (let x = R.w / 2; x < W + R.w / 2; x += R.w * 0.6) {
    [p.x, p.y] = [G.clamp(x, 8, W - 8), G.clamp(y, 8, H - 8)];
    for (let i = 0; i < 4; i++) R.draw(0.05);
    g.drawImage(from, 0, 0, from.width, from.height, R.cam.x, R.cam.y, from.width, from.height);
  }
  [p.x, p.y] = at;
  const [cx, cy, w, h] = crop ? crop.split(',').map(Number) : [0, 0, W, H], c = G.Px.make(w * zoom, h * zoom), cg = c.getContext('2d');
  cg.imageSmoothingEnabled = false; cg.drawImage(all, cx, cy, w, h, 0, 0, w * zoom, h * zoom);
  return c.toDataURL();
}
/** 一串 [名字, 画布] 摆成一张。 */
function sheet([id, what, zoom]) {
  const { sights } = G.TOWNS[id].out, shots = what === 'cards' && G.OutingView.shots(id, sights), list = shots ? sights.map((q) => [q.name, shots[q.id], G.OutingView.SHOT.w]) : G.TownArt.of(id).gallery().map(([name, c]) => [name, c.toDataURL(), c.width]), box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:9999;overflow:auto;background:#d8c49a;display:flex;flex-wrap:wrap;gap:12px;align-content:flex-start;align-items:flex-end;padding:12px;font:12px sans-serif';
  box.innerHTML = list.map(([name, src, w]) => `<div><img src="${src}" style="display:block;image-rendering:pixelated;width:${w * zoom}px">${name}</div>`).join('');
  document.body.append(box);
  return list.length;
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' }), p = await browser.newPage({ viewport: { width, height }, hasTouch: true }), errors = new Set();
  p.on('pageerror', (e) => errors.add(String(e.stack).slice(0, 400)));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|firebase-bridge/.test(m.text())) errors.add(m.text().slice(0, 300)); });
  await p.route(/^https:/, (r) => r.abort());
  if (id === 'demo') await p.route('**/index.html', (r) => {
    const tag = (f) => `<script src="tests/sample/js/${f}.js"></script>\n`, after = (html, kind, f) => { const list = [...html.matchAll(kind)], q = list[list.length - 1], i = q.index + q[0].length; return html.slice(0, i) + '\n' + tag(f) + html.slice(i); };
    let html = readFileSync(resolve(root, 'index.html'), 'utf8');
    for (const [kind, f] of [[/<script src="js\/places\/snow\.js"><\/script>/g, 'places/demo'], [/<script src="js\/story\/[^>]+><\/script>/g, 'story/demolore'], [/<script src="js\/art\/\w+icons\.js"><\/script>/g, 'art/demoicons']]) html = after(html, kind, f);
    r.fulfill({ contentType: 'text/html; charset=utf-8', body: html.replace('<script src="js/main.js"></script>', tag('art/demo') + '$&') });
  });
  await p.goto(pathToFileURL(resolve(root, 'index.html')).href);
  await p.waitForFunction(() => window.G && G.LATE && !G.LATE.length);      // 外镇的画晚一步才到
  await p.evaluate(begin, [id, o]);
  if (o.at) {
    await p.evaluate(([x, y]) => G.Actor.place(G.player, x, y), o.at.split(',').map(Number));
    await p.waitForTimeout(2500);
  } else if (o.show === 'cards' || o.show === 'gallery') console.log(`${await p.evaluate(sheet, [id, o.show, +o.zoom])} 张`);
  else if (o.show === 'ride' || o.show === 'back') { await p.evaluate((q) => G.Scenes.play('ride', null, q), { id, back: o.show === 'back', mate: !!o.mate }); await p.waitForTimeout(1200); }
  else if (o.show) { await p.evaluate(([id, what]) => G.Panels.open(what === 'book' ? 'journal' : what, { id }), [id, o.show]); await p.waitForTimeout(600); }
  if (o.at || o.show) await p.screenshot({ path: out });
  else writeFileSync(out, Buffer.from((await p.evaluate(whole, [o.crop, +o.zoom])).split(',')[1], 'base64'));
  console.log(errors.size ? [...errors].join('\n') : '报错 0');
  await browser.close();
  process.exitCode = errors.size ? 1 : 0;
})().catch((e) => { console.log(e.message.slice(0, 900)); process.exit(1); });
