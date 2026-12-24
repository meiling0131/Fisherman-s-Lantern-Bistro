// 下地的客人长什么样、说什么；给他们留着的那几格插着红纸条；横幅、大按钮、提示。开了局才下载，没到的时候人是看不见的，钱照给。
// 规则在 village/farmpick.js。
(function (G) {
  'use strict';

  const K = G.Pickers, F = G.Farm, R = G.Render, U = G.UI, Px = G.Px, TILE = G.TILE, on = G.Town.hear, play = (name, k) => G.Audio.play(name, k);
  const CAST = G.DayLore.CAST, dressed = (skin, hair, style, shirtColor, pantsColor, more) => Object.assign({ skin, hair, style, shirtColor, pantsColor }, more);

  // hi 刚来, take 摘下来一格（一拨换一句）, bye 给了钱, chat 点他一下。odd 头一格先认错一回；eat 头一格当场吃了
  const WHO = {
    dama: {
      name: '马大婶', look: dressed(1, 0, 'bun', '#8a6aa8', '#5a4478', { apron: true, apronColor: '#f0e2c0' }),
      hi: '我就看看，不买。', take: ['这根弯的，算便宜点？', '自己摘的，还收钱？……给给给。'], bye: '下回我带个大篮子来。', chat: '我先看看那边的。那边的大。',
    },
    pang: { name: '胖小子', small: true, look: dressed(1, 1, 'short', '#e2683a', '#4a5a7a'), hi: '我能摘几个？', eat: '我没吃。', take: ['这个大！', '这个更大！'], bye: '我还能再摘一个吗？就一个。', chat: '嗝。' },
    scholar: {
      name: '宋秀才', look: dressed(0, 0, 'short', '#dfe6ea', '#9fb0bc', { cut: 'robe', hat: 'scholar', hatColor: '#3a4a5a' }),
      hi: '采菊东篱下。……菊呢？', odd: ['此乃韭。', '……此乃草。'], take: ['书上说，拔出来有「啵」的一声。真有。', '纸上得来终觉浅。手上全是泥。'], bye: '回去写它一篇。字数按萝卜算。', chat: '莫催。字和菜，都急不得。',
    },
    granny: { name: '白奶奶', look: dressed(1, 4, 'bun', '#7a8a6a', '#4f5a48', { cut: 'dress' }), hi: '我看着他们摘。', take: ['腰往下，手别急。', '它肯出来，就是熟了。'], bye: '下回我不来了。……你哪天有空？', chat: '我不摘。我就爱看地。' },
    squire: {
      name: '钱员外', look: dressed(1, 0, 'short', '#b8902c', '#7a5a2a', { cut: 'robe', hat: 'cap', hatColor: '#5a2a2a', beard: true }),
      hi: '这一垄，包起来。', odd: ['这葱怎么没味？', '……哦，是草。'], take: ['我亲手摘的。记上。', '原来它不是长在盘子里的。'], bye: '账房，给钱。', chat: '鞋上全是泥。……挺舒坦。',
    },
    clerk: { name: '账房', look: dressed(0, 0, 'short', '#5a6a7a', '#3a4454', { cut: 'robe', hat: 'cap', hatColor: '#2a3444' }), hi: '老爷慢点，那是田埂。', take: ['一根，两根……别跟我说话。', '三根。记上了。'], bye: '共计……算了，凑个整。', chat: '数到哪了……从头来。' },
    bride: { name: '新娘子', look: dressed(0, 1, 'long', '#d8483a', '#8a2a2a', { cut: 'dress' }), hi: '比谁摘得多？', take: ['这个归我。', '我赢了。'], bye: '他输了，他付钱。', chat: '别告诉他我摘了几个。' },
    groom: { name: '新郎官', look: dressed(1, 1, 'short', '#c8503a', '#3a4a6a'), hi: '我让着她。', take: ['我拔的那个最直。', '……我是让着她。'], bye: '钱包在她那儿。', chat: '她摘了几个？……没事，随便问问。' },
    doubao: { name: CAST.doubao.name, small: true, look: CAST.doubao.look, hi: '我来帮忙看着！', eat: '鸟吃的。', take: ['这个我认得！', '这个……也认得。'], bye: '给你！这块石头最好看。', chat: '我没偷吃。你看我的嘴。……别看了。' },
  };
  K.WHO = WHO;                                // 菜王赛那天来看热闹的也是这几位
  // 摘不下来的三种：在底下长着的、高的、矮的。[他喊的, 大按钮上的, 帮成了喊的]
  const LOW = ['radish', 'carrot', 'potato', 'taro', 'sweetpotato', 'garlic', 'ginger', 'peanut'], HIGH = ['corn', 'cane', 'tomato', 'pea', 'cuke', 'bean', 'chili', 'eggplant'];
  const HARD = { low: ['拔不动！它在底下拽着我！', '客人拔不动 · 去帮一把', '出来了！——哎哟。'], high: ['够不着！就差这么一截！', '客人够不着 · 去帮一把', '够着了！——哎哟。'], squat: ['蹲久了，腿麻了。谁拉我一把？', '客人腿麻了 · 去扶一把', '起来了！——哎哟。'] };
  const hard = (id) => HARD[LOW.includes(id) ? 'low' : HIGH.includes(id) ? 'high' : 'squat'];
  const SELF = '……自己出来的。真的。';

  // ---------- 说话：排着队，到点了从他头顶冒出来 ----------
  let words = [], told = true;                 // { at 几时说, who, text }；今天留了菜这件事跟她说过没有
  const later = (who, text, wait) => words.push({ at: R.time + (wait || 0), who, text });
  const find = (who) => K.list.find((g) => g.who === who);
  /** 从头顶冒出来；头上正顶着气泡，就再高一截。 */
  const float = (g, text) => R.float(g.a.x, g.a.y - (WHO[g.who].small ? 28 : 33) - (g.st === 'stuck' ? 25 : 0), text, { color: '#fff3d6', dur: 1.8 });
  function speak() {
    const due = words.filter((w) => w.at <= R.time);
    words = words.filter((w) => w.at > R.time);
    for (const w of due) { const g = find(w.who); if (g) float(g, w.text); }
  }

  // ---------- 画 ----------
  const art = Px.memo();
  /** 插在边上的一根竹签，挑着张红纸条，f 是风吹得一翘一翘。 */
  const slip = (f) => art('slip' + f, () => Px.out(Px.brush(8, 14).r(1, 0, 1, 14, '#c89a4a').r(2, 1, 5, 6, '#e2483a').r(2, 1, 5, 1, '#ff8a6a').r(3, 3, 3, 1, '#ffe27a').r(3, 5, 2, 1, '#ffe27a').r(f ? 4 : 2, 7, 2, 1, '#e2483a')));
  const look = (who) => G.DaysArt.look({ name: WHO[who].name, look: WHO[who].look, small: WHO[who].small });
  const WALK = [1, 0, 2, 0], TUG = 0.45;
  /** 正使着劲的，一下一下往前探。 */
  const tugging = (g) => (g.st === 'pick' || g.st === 'stuck' || g.st === 'heave' ? { type: 'grab', t: g.t % TUG, dur: TUG } : null);
  R.actors.push((queue) => {
    if (!G.Town.at) for (const g of K.list) if (!WHO[g.who].small && g.age > 0) queue(Object.assign({}, g.a, { act: tugging(g) }), WHO[g.who].look, { alpha: g.fade, sit: g.st === 'flop', carry: g.got });
  });
  R.things.push((add, env) => {
    if (G.Town.at) return;
    speak();
    const s = env.state;
    if (!told && G.FarmUI.here()) { told = true; U.toast('下午有人来自己摘菜。插红纸条的几格，给他们留着'); }
    for (const i of s.daily.farm.hold) if (F.stage(s, i) === 4) { const c = F.at(i); add((c.y + 1) * TILE - 0.5, slip(Math.floor(env.time * 1.6 + i * 0.37) & 1), c.x * TILE + 8, c.y * TILE); }
    for (const g of K.list) {
      if (!WHO[g.who].small || !(g.age > 0)) continue;
      const a = g.a, t = tugging(g), k = t ? Math.round(Math.sin((t.t / TUG) * Math.PI) * 2) * (a.dir === 'left' ? -1 : a.dir === 'right' ? 1 : 0) : 0, step = a.moving ? WALK[Math.floor(a.anim * 8) % 4] : 0;
      const c = look(g.who).sprite[a.dir][step], y = Math.round(a.y) - 22 + (g.st === 'flop' ? 3 : 0) - (step ? 1 : 0);
      add(a.y, c, Math.round(a.x) - 8 + k, y, g.fade);
      if (g.got) add(a.y + 0.1, G.Icons.get(g.got), Math.round(a.x) - 8, y - 9, g.fade);
    }
  });
  R.overlays.push(() => { if (!G.Town.at) for (const g of K.stuck()) R.remind(g.a.x, g.a.y - (WHO[g.who].small ? 46 : 50), 'hand', true); });

  // ---------- 出了什么事 ----------
  const DIRT = ['#dcc79f', '#a4855f', '#7a4f38', '#8fd46a'], n = () => G.state.farm.visits;
  on('pick:hold', () => { told = false; });
  on('pick:come', (e) => { play('hello'); U.toast(`来了 ${e.n} 位摘菜的客人，插红纸条的归他们`, 'good'); e.who.forEach((who, j) => later(who, WHO[who].hi, 0.8 + j * 1.5)); });
  on('pick:stuck', (e) => { play('strain', 0.6); later(e.who, hard(e.id)[0]); });
  on('pick:help', (e) => { play('strain'); R.float(G.player.x, G.player.y - 34, '一、二——', { color: '#fff3d6', dur: 0.8 }); R.burst(e.x, e.y, 6, DIRT, 30, 120, 0.4); });
  on('pick:take', (e) => {
    const g = find(e.who), w = WHO[e.who];
    if (!g) return;                            // 她不在家的时候一起算的
    g.got = e.item;
    if (e.how) {
      play(e.how === 'help' ? 'big' : 'pop');
      R.burst(e.x, e.y, 18, DIRT, 60, 130, 0.8);
      return later(e.who, e.how === 'help' ? hard(e.id)[2] : SELF);
    }
    play('pluck', 0.5);
    if (e.k === 1 && w.eat) { g.got = ''; R.burst(e.x, e.y - 14, 8, ['#e2483a', '#ffb0a0', '#fff6c8'], 26, 120, 0.5); later(e.who, w.eat, 0.5); }
    else if (e.k === 1 && w.odd) { later(e.who, w.odd[0]); later(e.who, w.odd[1], 1.7); }
    else if (e.k > 1) later(e.who, w.take[(n() + e.k) % w.take.length]);
  });
  on('pick:pay', (e) => {
    const g = find(e.who);
    if (!g) return;
    g.got = '';
    later(e.who, WHO[e.who].bye, 0.5);
    if (!e.coins && !e.stone) return;
    play('coin');
    R.float(e.x, e.y - 44, '+' + (e.coins || e.stone), { icon: e.coins ? 'coin' : 'stone', big: true, color: G.PAL.gold, dur: 1.8 });
  });
  on('pick:chat', (e) => { const g = find(e.who); if (g) { G.Actor.face(g.a, G.player.x, G.player.y); float(g, WHO[e.who].chat); play('say', 0.6); } });
  on('pick:done', (e) => { if (e.coins) U.toast(`摘菜的客人走了，一共留下 ${e.coins} 金币`, 'good'); });

  // ---------- 横幅、大按钮 ----------
  const spot = () => { const g = K.list.find((q) => q.st !== 'bye'); return g && { x: g.a.x, y: g.a.y + 14 }; };
  U.strips.farm = {
    data() {
      const n = K.list.filter((g) => g.st !== 'bye').length;
      return n ? { icon: 'basket', text: `${n} 位客人在地里摘菜`, n: `${K.done}/${K.all}`, frac: K.done / K.all } : null;
    },
    tap() { const at = spot(); if (at) G.Sim.walk(at.x, at.y, null, 12, true); },
  };
  U.asks.here.unshift(() => {
    const g = K.stuck()[0], b = g && G.state.farm.bed[g.cells[g.k]];
    return g ? { act: 'pick', label: hard(b && b.id)[1], go: () => K.go(G.state, g) } : null;
  });
})(globalThis.G = globalThis.G || {});
