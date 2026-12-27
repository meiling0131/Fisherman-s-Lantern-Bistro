// 自家摊位名气五级往上的画面和话：摊边的迎客松、夜里的灯；大主顾站在摊前、小厮跑来传话、面板顶上那张单子、横幅、大按钮。
// 规则在 places/patron.js 和 places/bazaar.js，画在 art/oldstall.js。晚到的：没下到以前人照来、钱照付，只是看不见。
(function (G) {
  'use strict';

  const V = (G.StallUI = {}), B = G.Patron, Z = G.Bazaar, A = G.StallArt, S = G.Sprites, U = G.UI, P = G.Panels, R = G.Render, TILE = G.TILE, { esc, phrases: words } = U;
  const MINE = G.Map.MARTS.mine, X = (MINE.x + MINE.w / 2) * TILE, FOOT = (MINE.y + MINE.h) * TILE;
  const dish = (o) => G.RECIPES[o.item].name, name = (o) => B.who(o).name, look = (o) => A.WHO[o.who % A.WHO.length];
  const have = (s) => Math.min(B.left(s), Z.stock(s, s.bazaar.big.item));
  const home = () => !G.Town.at && !G.Home.inside;
  let last = null;                               // 刚走的那位要的单子：人还没走远，说话、长相照它

  // ---------- 面板顶上那张单子 ----------

  const faces = {};
  const face = (o) => faces[o.who % A.WHO.length] || (faces[o.who % A.WHO.length] = S.char(look(o)).down[0].toDataURL());
  /** 明天来、今天等着的那位要什么；d 是正谈着的买主，谈着的时候先不交货。 */
  V.card = (s, d) => {
    const o = s.bazaar.big;
    if (!o) return '';
    const here = B.here(s), left = B.left(s), n = have(s), lack = left - n, busy = d && d.state === 'talk';
    const btn = here && n ? `<button class="act${lack ? ' alt' : ' go'}" data-a="big" data-k="give" ${busy ? 'disabled' : ''}>${lack ? `先给 ${n} 份` : '交货'}<small>${busy ? '先谈完这位' : `+${n * o.price + (lack ? 0 : B.extra(o))}`}</small></button>`
      : lack ? '<button class="act alt" data-a="big" data-k="cook">去做<small>灶台</small></button>' : '';
    return `<div class="hg-big"><img src="${face(o)}" alt="" draggable="false"><div><b>${esc(name(o))}</b><span>${words(`${here ? '' : o.day > s.day ? '明天' : '九点'}来取${o.got ? '剩下的' : ''} ${left} 份${dish(o)}`)}</span>
      <small>${words(`一份 ${o.price}，${lack ? `手上 ${n} 份，备得齐多给一成` : '齐了，多给一成'}`)}</small></div>${btn}</div>`;
  };
  /** 按下去：交货，返回小窗里那一场；去做菜的，关了面板往灶台走。 */
  V.hand = (s, k) => {
    if (k === 'cook') { P.close(); V.cook(s); return null; }
    const r = B.hand(s);
    if (!r) return null;
    const o = r.order, w = B.who(o);
    return { type: 'big', look: look(o), item: o.item, n: r.n, offer: r.coins, worth: r.n * o.price, raises: 0, limit: 1, face: 0, state: 'sold', line: r.full ? w.yes : w.some, tip: r.full ? `${o.n} 份都齐了，多给了 ${r.extra}` : `还差 ${B.left(s)} 份，天黑前都在摊边等` };
  };
  /** 去做他要的：料够就去灶台，缺哪样先去找哪样。 */
  V.cook = (s) => {
    const id = s.bazaar.big.item, needs = G.RECIPES[id].needs, lack = Object.keys(needs).find((it) => (s.inv[it] || 0) < needs[it]);
    if (lack) P.seek(lack); else G.Sim.cook(id);
  };

  // ---------- 画 ----------

  const stall = () => G.map.objects.find((o) => o.act === 'bazaar' && o.id === 'mine');
  const go = () => { const o = stall(); if (o) G.Sim.visit(o); };
  const PINE = [55.05, 31.95];                   // 松树根在哪一格：摊子右边，长臂伸到栈道上头
  const pineAt = () => [Math.round(PINE[0] * TILE) - A.ROOT, Math.round(PINE[1] * TILE) - A.pine().height + 1];
  let veil = 1;                                  // 她从松枝底下走过，松树淡一淡，别把人挡住

  R.things.push((add, env) => {
    if (!home()) return;
    const s = env.state, dark = G.Light.dark(s.clock), lv = Z.level(s) ? Z.fame(s) : 0;
    if (lv > 7) {
      let c = A.pine();
      if (env.look === 'snow') c = c.snow || (c.snow = G.Objects.kit.snowed(c, 2));
      const [x, y] = pineAt(), p = G.player;
      veil = G.clamp(veil + (p.x > x - 6 && p.x < x + 68 && p.y > y + 8 && p.y < y + 72 ? -0.08 : 0.08), 0.45, 1);
      add(PINE[1] * TILE - 1, c, x, y, veil);
      if (dark) R.lit.push({ x: x + 28, y: y + 26, r: 44 });
    }
    if (lv > 5 && dark) R.lit.push({ x: X, y: FOOT - 34, r: 40 }, { x: X, y: FOOT - 70, r: 30 });      // 一盏照柜台，一盏照招牌
    const m = B.men[1];
    if (m) add(m.a.y - 0.1, A.pole(m.full, Math.floor(env.time * 2.4) % 2), Math.round(m.a.x) - 19, Math.round(m.a.y) - 20 - (m.a.moving ? 1 + Math.floor(env.time * 8) % 2 : 0));
  });
  R.actors.push((queue) => {
    if (!home()) return;
    const o = G.state.bazaar.big || last;
    for (const m of B.men) queue(m.a, m.i ? A.PORTER : o ? look(o) : A.WHO[0]);
    if (B.boy) queue(B.boy.a, A.BOY);
  });
  /** 天黑以后：金字招牌两头的大灯笼、松树上的小灯笼，一亮一亮。 */
  R.signs.push((g, cam) => {
    const s = G.state, k = s.clock < 6.5 ? 1 : G.clamp((s.clock - 17.6) / 0.8, 0, 1), lv = Z.fame(s);
    if (!home() || !Z.level(s)) return;
    if (k > 0 && lv > 5) {
      const bulb = (x, y, col, big, n) => {
        if (!R.onScreen(x - 14, y - 14, 28, 28)) return;
        const r = big ? 13 : 8, on = Math.sin(R.time * 2 + n * 1.7) * 0.08;
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = k * (0.62 + on);
        g.drawImage(G.BazaarArt.halo(col), R.sx(x) - r, R.sy(y) - r, r * 2, r * 2);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      };
      A.LAMPS.forEach(([x, y, col], n) => bulb(X + x, FOOT + y, col, true, n));
      if (lv > 7) { const [x0, y0] = pineAt(); A.PINE.forEach(([x, y], n) => bulb(x0 + x + 1, y0 + y + 7, '#ffb04a', false, n)); }
    }
    const o = s.bazaar.big, m = B.men[0];
    if (o && m && !m.a.moving && B.here(s) && !G.Talk.on()) R.remind(m.a.x, m.a.y - 48, o.item, have(s) >= B.left(s));
  });

  // ---------- 出了什么事 ----------

  const say = (a, text, more) => R.float(a.x, Math.max(a.y - 34, 0), text, Object.assign({ color: '#fff3d6', dur: 2.6 }, more));
  G.bus.on('patron:word', (e) => {
    const o = e.order, w = B.who(o), day = o.day === G.state.day ? '今天' : '明天';
    if (!e.late) { say({ x: e.x, y: e.y }, `${w.why}，${day}劳烦您啦！`, { color: '#ffe27a', dur: 2.8 }); G.Audio.play('hello'); }
    U.toast(e.late ? `${w.name}在摊前等着：要 ${o.n} 份${dish(o)}` : `${w.name}差人来说：${day}要 ${o.n} 份${dish(o)}`, 'good');
  });
  G.bus.on('patron:done', (e) => { last = e.order; if (home() && B.men[0]) say(B.men[0].a, B.who(e.order).yes); });
  G.bus.on('patron:gone', (e) => {
    const o = e.order, w = B.who(o);
    last = o;
    if (home() && B.men[0]) say(B.men[0].a, w.no);
    U.toast(o.got ? `${w.name}拿着 ${o.got} 份先回去了，剩下的不急` : `${w.name}先回去了，不打紧，过几天还有人来`);
  });

  // 点他：说一句，她往摊子走，把货交给他；点脚夫、小厮也有话
  G.Sim.extras.unshift({
    pick(x, y) {
      if (!home()) return false;
      if (B.boy && G.Actor.hit(B.boy.a, x, y)) { say(B.boy.a, B.boy.st === 'back' ? '话带到了，我回啦！' : '有话，有话！'); return true; }
      const m = B.men.filter((q) => G.Actor.hit(q.a, x, y)).sort((p, q) => q.a.y - p.a.y)[0], o = G.state.bazaar.big;
      if (!m) return false;
      if (!o) { say(m.a, m.i ? '让一让，热乎着呢。' : B.who(last || { who: 0 }).yes); return true; }
      say(m.a, m.i ? '空着来的，可不想空着回去。' : B.who(o).ask);
      G.Audio.play('say', 0.6);
      go();
      return true;
    },
  });
  /** 菜齐了，摊子跟前那颗键写「交货」。 */
  const handy = Z.handy;
  Z.handy = (o) => { const s = G.state; return o.id === 'mine' && B.here(s) && have(s) >= B.left(s) ? { label: '交货' } : handy(o); };

  // ---------- 横幅、大按钮、日程 ----------

  U.strips.patron = {
    data() {
      const s = G.state, o = s.bazaar.big;
      if (!o || !B.here(s) || G.Town.at) return null;
      const n = o.got + have(s);
      return { icon: o.item, text: n < o.n ? `${name(o)}等着${dish(o)}` : `菜齐了，给${name(o)}送去`, n: `${n}/${o.n}`, frac: n / o.n };
    },
    tap() { const s = G.state; if (!s.bazaar.big) return; if (have(s) >= B.left(s)) go(); else V.cook(s); },
  };
  const spare = (s) => (!s.open && !G.Hours.due(s)) || G.Sim.staffed(s);      // 店里离得开人
  U.asks.soon.push((s) => (B.here(s) && have(s) >= B.left(s) && spare(s) ? { act: 'patron', label: `菜齐了 · 给${name(s.bazaar.big)}送去`, go } : null));
  U.asks.later.push((s) => (B.here(s) && have(s) < B.left(s) && !s.open && !G.Hours.due(s) ? { act: 'patron-cook', label: `还差 ${B.left(s) - have(s)} 份${dish(s.bazaar.big)} · 去做`, go: () => V.cook(G.state) } : null));
  /** 日程里的一行：[几点起, 图标, 话, 样子]；今天没这位是 null。 */
  V.row = (s) => { const o = s.bazaar.big; return o && o.day === s.day ? [B.FROM, B.TO, o.item, `${name(o)}来摊上取 ${o.n} 份${dish(o)}${o.got ? `，给了 ${o.got} 份` : ''}`] : null; };
})(globalThis.G = globalThis.G || {});
