'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} 不接近 ${b}`);

/** 故事从第 1 天开始，今天是第 n 天。 */
function on(n, clock) {
  const s = fresh();
  s.tale.from = 1;
  s.day = n; s.daily = G.newDaily(n);
  G.Year.clear(s);
  s.clock = clock == null ? 12 : clock;
  return s;
}
/** 第 a 到 b 天，每天的由头。 */
function days(a, b) {
  const s = on(1), out = [];
  for (let n = a; n <= b; n++) out.push(Object.assign({ n }, G.Crowd.of(s, n)));
  return out;
}
const special = (n) => { const s = on(n); return !!G.Year.fest(s) || G.Feast.nextDay(n) === n || !!G.CROWD_FIX[n]; };
/** 平常日子：不过节、不办鱼宴、没有写死的。 */
const free = (a, b) => days(a, b).filter((q) => !special(q.n));

// ---------- 由头 ----------

test('头两天、故事还没开始的时候，都是寻常日子', () => {
  assert.deepEqual(days(1, 2).map((q) => q.id), ['plain', 'plain']);
  const s = fresh();
  for (const day of [1, 4, 20]) assert.equal(G.Crowd.of(s, day).id, 'plain');
});

test('由头按日子定好：问几遍都一样，不写哪天就是今天，也不动随机数', () => {
  const s = on(12);
  G.setSeed(99);
  const next = G.random();
  G.setSeed(99);
  const a = G.Crowd.of(s), b = G.Crowd.of(s, 12);
  for (let n = 1; n < 60; n++) G.Crowd.of(s, n);
  assert.equal(G.random(), next, '没用掉随机数');
  assert.deepEqual(a, b);
  assert.deepEqual(G.Crowd.of(on(12)), a, '换一局也一样');
});

test('每个由头都写全了：名字、一句话、两市各几倍', () => {
  const ids = Object.keys(G.CROWDS);
  assert.ok(ids.length >= 16, `有 ${ids.length} 种`);
  for (const id of ids) {
    const q = G.CROWDS[id];
    assert.ok(q.name && q.line, id);
    assert.ok(q.line.length <= 34, `${id} 的话太长：${q.line.length}`);
    assert.equal(q.k.length, 2, id);
    assert.ok(q.like === '' || q.like === 'cheap' || G.Orders.HINTS[q.like], `${id} 爱点 ${q.like}`);
  }
});

test('三天里不重样，头三十天一个都不重样', () => {
  const list = days(1, 24 * 20);
  for (let i = 2; i < list.length; i++) {
    if (list[i].n <= 2) continue;
    assert.ok(![list[i - 1].id, list[i - 2].id].includes(list[i].id), `第 ${list[i].n} 天又是「${list[i].name}」`);
  }
  const month = days(3, 30).filter((q) => G.CROWDS[q.id]).map((q) => q.id);
  assert.equal(new Set(month).size, month.length, '头三十天的由头没有重样的：' + month.join(' '));
  const all = new Set(free(1, 24 * 6).map((q) => q.id));
  assert.deepEqual(Object.keys(G.CROWDS).filter((id) => !all.has(id)), [], '几年下来每种都轮得到');
});

test('跟着天气和季节来：下雨才有躲雨的，下雪才封路；踏青在春天，伏天在夏天，农忙不在冬天', () => {
  const seen = {};
  for (const q of free(1, 24 * 10)) {
    const s = on(q.n), sky = G.Year.sky(s), season = G.Year.season(s);
    (seen[q.id] = seen[q.id] || []).push(q.n);
    if (q.id === 'rain') assert.equal(sky, '小雨', `第 ${q.n} 天`);
    if (q.id === 'snow') assert.equal(sky, '飘雪', `第 ${q.n} 天`);
    if (q.id === 'outing') assert.equal(season, 'spring');
    if (q.id === 'heat') assert.equal(season, 'summer');
    if (q.id === 'harvest') assert.equal(season, 'autumn');
    if (q.id === 'farm') assert.notEqual(season, 'winter');
  }
  for (const id of ['rain', 'snow', 'outing', 'heat', 'harvest', 'farm']) assert.ok(seen[id], id + ' 来过');
});

test('平常日子两市的倍数平均在 1.05 上下，午旺、晚旺、都淡的都有', () => {
  const list = free(3, 24 * 20), avg = (i) => list.reduce((a, q) => a + q.k[i], 0) / list.length;
  near((3 * avg(0) + 5 * avg(1)) / 8, 1.05, 0.05);
  assert.ok(list.some((q) => q.k[0] > 1.3 && q.k[1] <= 1.1), '午旺');
  assert.ok(list.some((q) => q.k[1] > 1.3 && q.k[0] <= 1.1), '晚旺');
  assert.ok(list.some((q) => q.k[0] < 0.8 && q.k[1] < 0.8), '都淡');
});

test('过节、办鱼宴的日子有自己的由头，不另加倍数', () => {
  const eve = G.Crowd.of(on(8));
  assert.equal(eve.name, '除夕');
  assert.deepEqual(eve.k, [1, 1]);
  const feast = G.Crowd.of(on(25));
  assert.equal(feast.id, 'feast');
  assert.deepEqual(feast.k, [1, 1]);
  const both = G.Crowd.of(on(9));
  assert.equal(both.name, '新年', '两样赶在一天，说节日');
  assert.deepEqual(both.k, [1, 1]);
});

test('写死的由头排在最前头，前后两天都让开它', () => {
  assert.equal(G.Crowd.of(on(5)).id, 'snow', '第 5 天大雪封路');
  for (const n of [3, 4, 7]) assert.notEqual(G.Crowd.of(on(n)).id, 'snow', `第 ${n} 天`);
  const s = on(1), was = G.CROWD_FIX[16];
  try {
    for (const id of ['caravan', 'wedding', 'fair']) {
      G.CROWD_FIX[16] = id;
      assert.equal(G.Crowd.of(s, 16).id, id);
      for (const n of [14, 15, 18]) if (!G.Year.fest(on(n))) assert.notEqual(G.Crowd.of(s, n).id, id, `第 ${n} 天`);
    }
  } finally { if (was) G.CROWD_FIX[16] = was; else delete G.CROWD_FIX[16]; }
});

test('怎么说：旺淡、爱点什么、小费、等得住，一样一句', () => {
  const how = (id, more) => G.Crowd.how(Object.assign({ id }, G.CROWDS[id], more));
  assert.deepEqual(how('plain'), ['客人照常']);
  assert.deepEqual(how('caravan'), ['午市很旺', '爱点辣的']);
  assert.deepEqual(how('opera'), ['午市淡', '晚市很旺']);
  assert.deepEqual(how('fair'), ['午市晚市都淡']);
  assert.deepEqual(how('snow'), ['午市晚市都很淡', '小费多一半']);
  assert.ok(how('rain').includes('坐得住，不催菜'));
  assert.ok(how('scholar').includes('爱点实惠的'));
});

test('报由头：名字加一句话；寻常日子、过节、鱼宴各有各的说法，这儿不重复', () => {
  const s = on(1);
  assert.equal(G.Crowd.say(s, 1), '');
  assert.equal(G.Crowd.say(s, 5), `${G.CROWDS.snow.name}：${G.CROWDS.snow.line}`);
  for (let n = 1; n <= 30; n++) {
    const q = G.Crowd.of(s, n);
    assert.equal(!!G.Crowd.say(s, n), !!G.CROWDS[q.id] && q.id !== 'plain', `第 ${n} 天 ${q.id}`);
  }
});

test('一市一句：人多人少、爱点什么；照常的那一市不说', () => {
  const meal = (id, key, more) => G.Crowd.meal(Object.assign({ id }, G.CROWDS[id], more), key);
  assert.equal(meal('plain', 'lunch'), '');
  assert.equal(meal('caravan', 'lunch'), '人很多，爱点辣的');
  assert.equal(meal('caravan', 'dinner'), '爱点辣的');
  assert.equal(meal('opera', 'lunch'), '人少');
  assert.equal(meal('snow', 'dinner'), '人很少');
  assert.equal(meal('plain', 'dinner', { more: 1.25 }), '人多', '鱼宴、过节多出来的也算');
});

// ---------- 四季的底子 ----------

const SEASONS = { autumn: 1, winter: 3, spring: 12, summer: 15 };      // 每季拿一天
const RATE = { autumn: [8.2, 8.2], winter: [8, 8.4], spring: [9, 7.6], summer: [6.4, 9.6] };
/** 这一市平均每个钟头来几位（只算四季的底子）。 */
function mean(season, i) {
  const [from, to] = G.CUSTOMER.meals[i], n = 500;
  let sum = 0;
  for (let k = 0; k < n; k++) sum += G.Crowd.base(season, from + ((k + 0.5) / n) * (to - from));
  return sum / n;
}
/** 几点最旺。 */
function peak(season, i) {
  const [from, to] = G.CUSTOMER.meals[i];
  let best = from;
  for (let t = from; t < to; t += 0.05) if (G.Crowd.base(season, t) > G.Crowd.base(season, best)) best = t;
  return best;
}

test('四季底子不同：两市每个钟头平均来几位照表来', () => {
  for (const q of Object.keys(RATE)) for (const i of [0, 1]) near(mean(q, i), RATE[q][i], 0.05);
});

test('中间高、两头低；秋天 18:50、冬天 18:10、夏天 20:10 最旺', () => {
  for (const q of Object.keys(RATE)) {
    for (const i of [0, 1]) {
      const [from, to] = G.CUSTOMER.meals[i], top = G.Crowd.base(q, peak(q, i));
      assert.ok(G.Crowd.base(q, from) < 0.6 * top, `${q} 刚开门`);
      assert.ok(G.Crowd.base(q, to - 0.01) < 0.6 * top, `${q} 快收摊`);
    }
  }
  near(peak('autumn', 1), 18.83, 0.1);
  near(peak('winter', 1), 18.17, 0.1);
  near(peak('summer', 1), 20.17, 0.1);
  assert.ok(G.Crowd.base('winter', 20.6) < 0.35 * 8.4, '冬天 20:30 以后没什么人');
  assert.deepEqual(['', undefined].map((q) => G.Crowd.base(q, 18)), [G.Crowd.base('autumn', 18), G.Crowd.base('autumn', 18)], '故事没开始用秋天的');
});

test('早开、晚收的钟点里也有人来，不多', () => {
  const s = on(1);
  s.daily.early = 1; s.daily.late = 1;
  for (const t of [10.5, 22.5]) {
    const n = G.Crowd.rate(s, t);
    assert.ok(n > 2 && n < 6, `${t} 点每个钟头 ${n} 位`);
  }
});

test('来客的快慢：四季的底子乘上今天的由头，别的加成照旧', () => {
  const s = on(1, 12);
  s.inv = { crucian: 9 };
  G.Sim.init(s);
  const plain = G.Restaurant.arrivalRate(s, 12);
  const was = G.CROWD_FIX[1];
  try {
    G.CROWD_FIX[1] = 'caravan';
    near(G.Restaurant.arrivalRate(s, 12) / plain, G.CROWDS.caravan.k[0], 1e-9);
    near(G.Restaurant.arrivalRate(s, 18) / G.Crowd.base('autumn', 18) / (plain / G.Crowd.base('autumn', 12)), G.CROWDS.caravan.k[1], 1e-9);
  } finally { if (was) G.CROWD_FIX[1] = was; else delete G.CROWD_FIX[1]; }
});

// ---------- 爱点什么 ----------

/** 把今天的由头换成 id，做完换回来。 */
function as(s, id, fn) {
  const n = G.Year.nth(s), was = G.CROWD_FIX[n];
  G.CROWD_FIX[n] = id;
  try { return fn(); } finally { if (was) G.CROWD_FIX[n] = was; else delete G.CROWD_FIX[n]; }
}

test('爱点的菜卖贵一成，别的不变', () => {
  const s = on(1);
  const hot = G.RECIPE_ORDER.find((id) => G.RECIPES[id].needs.spice), mild = 'grilled_fish';
  const a = [G.menuPrice(s, hot), G.menuPrice(s, mild)];
  as(s, 'caravan', () => {
    assert.ok(G.Crowd.likes(s, hot));
    assert.equal(G.menuPrice(s, hot), Math.round(G.basePrice(s, hot) * 1.1));
    assert.equal(G.menuPrice(s, mild), a[1]);
    assert.equal(G.menuPrice(s, hot, true), a[0], '别处的客人、明天的鱼宴，不跟着今天贵');
  });
  assert.equal(G.menuPrice(s, hot), a[0]);
});

/** 满级的小馆：十桌，口碑满，灯塔也有了；菜都现成，人站在店里。 */
function famous(clock) {
  const s = on(1, clock);
  Object.assign(s.buildings, { restaurant: 6, pier: 3, stove: 5 });
  s.rep = 100; s.stats.served = 100; s.flags.wished = true;
  for (const id of G.RECIPE_ORDER) s.dishes[id] = 40;
  G.Sim.init(s);
  G.Actor.place(G.player, 23, 14);
  return s;
}

test('小馆再有名，今天的由头照样看得出来：长年的加成越涨越慢，今天的事多几成就是几成', () => {
  const { pull } = G.Crowd;
  assert.deepEqual([pull(0.8), pull(1.4)], [0.8, 1.4], '头几天照实算');
  assert.ok(pull(3) > pull(2) && pull(2) > pull(1.5), '涨还是涨');
  assert.ok(pull(14) < 2.5, `满级的小馆，招客 14 倍，真正多来 ${pull(14).toFixed(2)} 倍`);
  const s = famous(12), rate = (id, t) => as(s, id, () => G.Restaurant.arrivalRate(s, t));
  near(rate('caravan', 12) / rate('plain', 12), 1.5, 1e-9);
  near(rate('mend', 18) / rate('plain', 18), 0.75, 1e-9);
  assert.ok(rate('plain', 18) < 35, `十桌的店，寻常日子一个钟头 ${rate('plain', 18).toFixed(1)} 位，别挤到没边`);
});

test('渔火招来的人也照今天的由头：路上人少，涌进来的就少', () => {
  const come = (id) => {
    const s = famous(12);
    return as(s, id, () => {
      let n = 0;
      G.bus.on('customer:arrive', () => n++);
      s.glow = 100;
      G.Glow.light(s);
      G.Restaurant.setOpen(s, true);
      for (let t = 0; t < 8; t += 0.05) G.Restaurant.update(0.05, G.Sim.ctx);
      return n;
    });
  };
  const few = come('snow'), many = come('caravan');
  assert.ok(few >= 2 && many >= few * 1.6, `大雪 ${few} 位，商队 ${many} 位`);
});

test('书生爱点便宜的：一档的菜算便宜', () => {
  const s = on(1);
  as(s, 'scholar', () => {
    for (const id of G.RECIPE_ORDER) assert.equal(G.Crowd.likes(s, id), G.RECIPES[id].tier === 1 && G.serves(id) === 1, id);
  });
});

test('爱点的菜更常被点', () => {
  const s = on(1);
  s.stats.served = 5;
  G.Sim.init(s);
  s.dishes = { grilled_fish: 9, crucian_soup: 9, salt_shrimp: 9 };
  const share = () => {
    let n = 0;
    for (let i = 0; i < 600; i++) if (G.Orders.choose(s, {}).want === 'crucian_soup') n++;
    return n / 600;
  };
  const plain = share(), fond = as(s, 'ferry', share);
  assert.ok(fond > 1.5 * plain, `${plain} → ${fond}`);
});

test('大雪封路小费多一半，收成好多三成；躲雨的更坐得住', () => {
  const s = on(1);
  assert.equal(G.Crowd.tip(s), 1);
  assert.equal(G.Crowd.patience(s), 1);
  as(s, 'snow', () => assert.equal(G.Crowd.tip(s), 1.5));
  as(s, 'harvest', () => assert.equal(G.Crowd.tip(s), 1.3));
  as(s, 'rain', () => assert.ok(G.Crowd.patience(s) >= 1.3));
});

test('小费、耐心真算进账里', () => {
  const run = (id) => {
    const s = on(1, 12);
    s.stats.served = 100; s.flags.wished = true;
    s.dishes = { grilled_fish: 1 };
    G.Sim.init(s);
    return as(s, id, () => {
      G.Restaurant.setOpen(s, true);
      const c = G.Restaurant.spawn('traveler', { easy: true });
      for (let t = 0; t < 30 && !c.order; t += 0.05) G.Restaurant.update(0.05, G.Sim.ctx);
      const max = c.patienceMax;
      c.patience = c.patienceMax;
      G.Restaurant.deliver(G.player, c);
      return { max, tip: c.paid.tip };
    });
  };
  const plain = run('plain');
  assert.equal(run('snow').tip, Math.round(plain.tip * 1.5));
  assert.ok(run('rain').max >= 1.3 * plain.max);
});

// ---------- 给界面看的 ----------

test('一天的客流：两市每半个钟头一根，越旺越高；过节、鱼宴多出来的人也算进去', () => {
  const s = on(3), bars = G.Crowd.flow(s, 3);
  assert.deepEqual(bars.map((b) => b.t), [11, 11.5, 12, 12.5, 13, 13.5, 17, 17.5, 18, 18.5, 19, 19.5, 20, 20.5, 21, 21.5]);
  assert.ok(bars.every((b) => b.n > 0 && (b.key === 'lunch' || b.key === 'dinner')));
  const sum = (list) => list.reduce((a, b) => a + b.n, 0);
  assert.ok(sum(G.Crowd.flow(s, 25)) > 1.2 * sum(G.Crowd.flow(s, 1)), '鱼宴那天人多');
});

test('一整天是寻常秋日的几倍：人少的日子不到 1，过节、鱼宴、早开的多一些', () => {
  const s = on(1), size = (id) => as(s, id, () => G.Crowd.size(s));
  near(G.Crowd.size(s), 1, 0.001);
  assert.ok(size('snow') > 0.55 && size('snow') < 0.7, `大雪 ${size('snow')}`);
  assert.ok(size('dock') > 1.1);
  assert.ok(G.Crowd.size(s, 25) > 1.2, '第 25 天有鱼宴');
  s.daily.early = 1;
  assert.ok(G.Crowd.size(s) > 1.02);
});

test('今天早开、晚收的，客流图也跟着长；别的日子不变', () => {
  const s = on(3), ends = (day) => { const b = G.Crowd.flow(s, day); return [b[0].t, b[b.length - 1].t]; };
  s.daily.early = 1; s.daily.late = 1;
  assert.deepEqual(ends(3), [10, 22.5]);
  assert.deepEqual(ends(), [10, 22.5], '不写哪天就是今天');
  assert.deepEqual(ends(4), [11, 21.5]);
});
