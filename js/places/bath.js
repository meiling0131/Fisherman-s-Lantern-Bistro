// 西岸的温泉馆，头一批来的这一份：地图上摆什么、几点开、存档。
// 池子里的事晚到（盖起来才用得上）：水、药、蛋、价钱见 places/bathwater.js，客人和汤倌见 bathguest.js，半夜的小家伙、自己泡见 bathnight.js。没下到以前池子空着，见 idle。
// state.bath = { name 门头上写什么, day 哪天开的张, fame 收过几朵热气花, guests 来过几位, three 三朵都开了的几位, eggs 捞过几个溏心蛋, met: { po 温婆婆哪天头一回来 },
//   seen: { 夜里的小家伙: 头一回是哪天 }, left 谁留了东西在池边, quiet 开了门却没动静的夜有几个了, crew: { 帮手 id: 哪天夜里来泡过 }, dip 老板娘哪天泡透了, slip 往日的条子 }
// state.daily.bath = { got: [下午, 夜里] 两场各一张条子 { n 来了几位, ok 舒坦的几位, coins, best 花最多的那位几朵, say 他是谁、说的哪句 }, warm 昨晚泡透了 }
// 池子里的水、走在路上的客人都是运行时的，不进存档。
(function (G) {
  'use strict';

  const B = (G.Bath = { tubs: [], guests: [], sel: 0 });
  B.YARD = { x: 1, y: 9, w: 6, h: 8 };
  B.HOURS = [[14, 17], [22, 24]];                // 下午一场、夜里一场
  B.LONG = 6; B.SLIPS = 8;                       // 自己起名字，最多几个字；往日的条子留几张
  B.MORE = 2;                                    // 泡透了又早睡的，第二天多管几个钟头

  // 几级起有、占哪几格、坐哪儿（格，带小数）、从哪一格下水、汤倌站在哪一格照看（不写就是下水的最后一格；大池南边让竹篱挡着，站到西边去）
  const POOLS = (B.POOLS = [
    { id: 'spring', name: '头泉', lv: 1, x: 1, y: 14, w: 2, h: 2, seats: [[1.55, 14.85], [2.5, 15.1]], edge: [[3, 14], [3, 15]] },
    { id: 'fence', name: '竹篱池', lv: 2, x: 5, y: 14, w: 2, h: 2, seats: [[5.52, 15.1], [6.45, 14.85]], edge: [[4, 14], [4, 15]] },
    { id: 'herb', name: '药汤', lv: 3, x: 1, y: 11, w: 2, h: 2, seats: [[1.55, 12.1], [2.5, 12.35]], edge: [[3, 11], [3, 12]] },
    { id: 'big', name: '大池', lv: 4, x: 4, y: 10, w: 3, h: 3, seats: [[4.6, 12.2], [5.55, 11.7], [6.4, 12.3]], edge: [[4, 13], [5, 13], [6, 13]], post: [3, 11] },
  ]);

  // ---------- 几级、几点 ----------

  B.level = (s) => s.buildings.bath || 0;
  B.pools = (s) => POOLS.filter((p) => p.lv <= B.level(s));
  /** 现在是哪一场：0 下午，1 夜里，-1 没开。 */
  B.session = (s) => (B.level(s) && s.bath.day && !G.Tale.night ? B.HOURS.findIndex(([from, to]) => s.clock >= from && s.clock < to) : -1);
  /** 外地客人冲它来：给小馆的客流加几成，见 shop/flavor.js 的 F.crowd。 */
  B.draw = (s) => 0.01 * B.level(s);
  /** 今天两场一共进了多少账。 */
  B.today = (s) => s.daily.bath.got.reduce((n, q) => n + q.coins, 0);
  /** 今晚她泡透了没有。泡透了的，睡得晚也算睡足；早睡、泡汤两样都占，多管两个钟头。 */
  B.soaked = (s) => s.bath.dip === s.day;
  // 晚到的几份是一份到了才下一份：先到的用着后到的，也得先垫一个空的（后一行：bathguest.js 要用、bathnight.js 才写的）
  const idle = () => {};
  Object.assign(B, { init: idle, fill: idle, update: idle, morning: idle, settle: idle, mind: idle, coming: () => -1, slow: () => 1, fresh: () => 1 });
  Object.assign(B, { join: idle, wake: idle, nightly: idle, bed: idle, dipping: () => false, way: idle });

  // ---------- 摆在地上的东西，见 base/map.js ----------

  const ROCKS = [[5, 10], [4, 12], [6, 12]];      // 大池还没挖的时候，那儿是几块冒气的石头
  /** add(东西, 挡不挡人)、block(一块地)、light(格 x, 格 y, 半径, 高低, 只照亮不染暖色)。 */
  B.lay = (s, add, block, light) => {
    const lv = B.level(s), going = !!G.Building.site(s, 'bath');
    if (!lv && !going) {                                             // 故事讲到了，桥头立一块牌子
      if (s.side.seen.spring3 && G.Building.known(s, 'bath')) add({ kind: 'post', act: 'build', id: 'bath', level: 0, x: 5, y: 17, tall: 14, stands: [{ x: 4, y: 17 }, { x: 5, y: 18 }] });
      return;
    }
    const put = (part, o, solid) => add(Object.assign({ kind: 'bath', part, level: lv }, o), solid);
    put('gate', { act: 'build', id: 'bath', x: 3, y: 16, w: 3, h: 1, tall: 20, building: going, stands: [{ x: 4, y: 17 }, { x: 4, y: 15 }] }, false);
    for (const x of [3, 5]) block({ x, y: 16, w: 1, h: 1 });
    B.pools(s).forEach((p, i) => { put('pool', { act: 'bath', id: i, x: p.x, y: p.y, w: p.w, h: p.h, stands: p.edge.map(([x, y]) => ({ x, y })) }); light(p.x + (p.w - 1) / 2, p.y + p.h / 2 - 0.5, 22 + p.w * 7, 0, true); });
    if (lv >= 2) { for (const [x, w] of [[1, 2], [6, 1]]) put('fence', { x, y: 16, w, h: 1 }); light(3, 16, 40, -14); light(5, 16, 40, -14); }
    if (lv >= 3) { put('hut', { x: 1, y: 9, w: 2, h: 1 }); light(2, 10, 34, -6); } else put('rock', { x: 1, y: 10, w: 1, h: 1, id: 3 });
    if (lv >= 4) { put('house', { x: 4, y: 9, w: 3, h: 1 }); for (const x of [4, 6]) light(x, 9, 44, -6); } else ROCKS.forEach(([x, y], id) => put('rock', { x, y, id }));
    put('tree', { x: 3, y: 9 });                                      // 排在屋子后头：树冠搭在两边的屋檐上
    if (going) put('scaffold', SITE[lv + 1], false);
  };
  // 正在盖的那一样，架子搭在哪儿
  const SITE = [null, { x: 1, y: 14, w: 2, h: 2 }, { x: 5, y: 14, w: 2, h: 2 }, { x: 1, y: 11, w: 2, h: 2 }, { x: 4, y: 10, w: 3, h: 3 }, { x: 4, y: 9, w: 3, h: 1 }];
  B.SITE = SITE;

  // ---------- 起名字、存档 ----------

  /** 把自己写的名字收拾干净：去掉空白和尖括号，最多六个字。 */
  B.tidy = (text) => [...String(text == null ? '' : text).replace(/[\s\u0000-\u001f\u200b-\u200f\u2028-\u202f\u2060\ufeff<>&"'`\\]/g, '')].slice(0, B.LONG).join('');
  const num = (v) => (typeof v === 'number' && isFinite(v) && v > 0 ? Math.floor(v) : 0);
  /** 读档：写坏的改回来，没有的补上。 */
  B.clean = (s) => {
    const b = s.bath, d = s.daily.bath, only = (o, ok) => { const out = {}; for (const k of Object.keys(o || {})) if (ok(k) && num(o[k])) out[k] = num(o[k]); return out; };
    b.name = typeof b.name === 'string' ? B.tidy(b.name) : '';
    for (const k of ['day', 'fame', 'guests', 'three', 'eggs', 'quiet', 'dip']) b[k] = num(b[k]);
    b.met = only(b.met, () => true);
    b.crew = only(b.crew, (id) => s.residents.some((r) => String(r.id) === id));
    b.seen = only(b.seen, () => true);
    if (typeof b.left !== 'string') b.left = '';
    b.slip = b.slip.filter((q) => q && num(q.n)).slice(0, B.SLIPS);
    d.got = [0, 1].map((k) => { const q = d.got[k] && typeof d.got[k] === 'object' ? d.got[k] : {}; return Object.assign({ n: num(q.n), ok: num(q.ok), coins: num(q.coins), best: num(q.best), say: Array.isArray(q.say) ? q.say : null }, q.shut ? { shut: 1 } : {}); });
    d.warm = num(d.warm);
  };
})(globalThis.G = globalThis.G || {});
