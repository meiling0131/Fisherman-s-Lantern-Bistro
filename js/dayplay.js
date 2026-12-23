// 新鲜事里的七个小游戏：写春联、立蛋、认食评家、称人、打雪仗、酿酒、尝三碗。
// 上半截只管规则，不碰 DOM：g 是玩着的那一局，marks 是每一下成没成（1 | 0），grade 0 没成 | 1 成了 | 2 漂亮。
// 下半截是小窗：画面、手指、键盘。场子一律宽 150、高 104，和别的小窗一样大。
(function (G) {
  'use strict';

  const P = (G.DayPlay = {});
  const W = (P.W = 150), H = (P.H = 104);

  // how 是一句话的玩法；win 是没成、成了、漂亮三句评语
  P.GAMES = {
    couplet: { name: '写春联', how: '看着上联亮起来的字，挑对得上的那张', win: ['红纸用完了，再裁一张', '成了，能贴', '一个字没错，墨还亮着'] },
    egg: { name: '立蛋', how: '往哪边倒，就点哪边托一把，等蛋黄沉到底', win: ['全倒了，豆包说归他', '站住了，别喘气', '三个蛋，排成一排站着'] },
    critic: { name: '认食评家', how: '云姐说的三条，全对得上的只有一位', win: ['客人都让你问毛了', '认出来了，费了点口舌', '一眼就认出来了'] },
    scale: { name: '立夏称人', how: '拖着秤砣找平，平住一会儿就报数', win: ['都说腿麻，散了', '称是称了，走了几位', '一位不落，秤杆没白晃'] },
    snow: { name: '打雪仗', how: '点哪儿扔哪儿。他们会跑，往他们前头扔', win: ['雪都灌进自己脖子里了', '有来有回，谁也没赢', '他们举白旗了，是块手绢'] },
    brew: { name: '酿一坛酒', how: '照着半张方子挑三样料，再看好火', win: ['闻着像醋，再来一坛', '成了，差一口气', '老周蹲在坛子边上，不肯走'] },
    taste: { name: '尝三碗', how: '汤随人，看一眼，尝一口，猜是谁煮的', win: ['舌头也跟着抖了', '猜着了，没猜全', '三碗，一碗没错'] },
  };
  P.IDS = Object.keys(P.GAMES);

  const shuffle = (list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const k = G.randInt(0, i); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const some = (list, n) => shuffle(list).slice(0, n);
  const SET = {}, STEP = {}, PICK = {}, AUTO = {};

  /** 开一局。opts.ease 是连着没成过几回：越没成，下一局越松快（最多三档）。 */
  P.start = (id, opts) => {
    const o = opts || {}, g = { id, opts: o, ease: Math.min(3, o.ease || 0), t: 0, rest: 0, idle: 0, done: false, grade: 0, score: 0, marks: [] };
    SET[id](g);
    return g;
  };
  P.update = (g, dt) => {
    if (g.done) return;
    g.t += dt;
    if (g.rest > 0) { if ((g.rest -= dt) > 0) { if (g.id === 'egg' || g.id === 'scale') STEP[g.id](g, dt); return; } g.rest = 0; g.then(); if (g.done) return; }
    if (STEP[g.id]) STEP[g.id](g, dt);
  };
  /** 歇一会儿（看清楚了）再往下走。 */
  const wait = (g, sec, then) => { g.rest = sec; g.then = then; g.idle = 0; };
  const over = (g, grade) => { g.grade = grade; g.done = true; };
  /** 点一样东西：第几张纸、第几位、第几样料、第几个名字。返回 'ok' | 'no' | 'his' 是豆包写的 | '' 没理会。 */
  P.pick = (g, i) => (g.done || g.rest > 0 || !PICK[g.id] ? '' : PICK[g.id](g, i));
  /** 会玩的人这时候怎么做（示范、测试都用它）。 */
  P.auto = (g, dt) => { if (!g.done && !(g.rest > 0)) { g.idle += dt; AUTO[g.id](g, dt); } };
  /** 玩完了要记下来的：写成的是哪一副，横批是不是豆包写的那张。 */
  P.settle = (s, g) => {
    if (g.id !== 'couplet' || !g.done || !g.grade) return;
    s.days.pick.couplet = g.kind;
    s.days.pick.banner = g.banners[g.banner].his ? 1 : 0;
  };

  // ---------- 写春联 ----------

  const SCRAWL = ['肉', '饿', '饱', '吃饭', '包子', '好香', '开饭', '大馒头', '没吃饱'];      // 豆包写的，混在里头
  const BANNERS = ['四季平安', '万象更新', '五谷丰登', '年年有余', '人寿年丰'], HIS = '吃饱为止';
  const PAPER = 4;                                       // 错几回红纸就用完了
  SET.couplet = (g) => {
    const all = G.DayLore.COUPLETS, kind = G.randInt(0, all.length - 1), { up, down } = all[kind], size = new Set(down.map((t) => t.length));
    Object.assign(g, {
      kind, up, down, i: 0, wrong: 0, stage: 'down', banner: -1,
      cards: shuffle(down.map((text) => ({ text })).concat(some(SCRAWL.filter((t) => size.has(t.length)), 2).map((text) => ({ text, his: true })))),
      banners: shuffle(some(BANNERS, 2).map((text) => ({ text })).concat([{ text: HIS, his: true }])),
    });
  };
  /** 接下来要对的是上联的第几到第几个字。 */
  P.facing = (g) => { const from = g.down.slice(0, g.i).join('').length; return { from, to: from + (g.down[g.i] || '').length }; };
  PICK.couplet = (g, i) => {
    if (g.stage === 'banner') {
      if (!g.banners[i]) return '';
      g.banner = i;
      wait(g, 1.3, () => over(g, g.wrong ? 1 : 2));
      return 'ok';
    }
    const k = g.cards[i];
    if (!k || k.used || g.wrong >= PAPER) return '';
    if (k.his) return 'his';
    if (k.text !== g.down[g.i]) { if (++g.wrong >= PAPER) wait(g, 0.9, () => over(g, 0)); return 'no'; }
    k.used = true;
    g.i++; g.score++; g.marks.push(1);
    wait(g, 0.25 + 0.2 * k.text.length, () => { if (g.i >= g.down.length) g.stage = 'banner'; });
    return 'ok';
  };
  AUTO.couplet = (g) => { if (g.idle > 0.8) P.pick(g, g.stage === 'banner' ? 0 : g.cards.findIndex((k) => !k.used && !k.his && k.text === g.down[g.i])); };

  // ---------- 立蛋 ----------

  // pull 越歪倒得越快，后一个蛋比前一个更爱倒（more）；calm 蛋黄沉到底时稳了多少；tap 托一把推回去多少；sink 稳稳站着多久沉到底；safe 歪过这么多，蛋黄就不沉了
  const EGG = { n: 3, pull: 5.6, calm: 0.72, drag: 1.1, tap: 1.05, cool: 0.13, sink: 5.4, safe: 0.5, more: 0.14, gust: [0.9, 1.7], puff: [0.35, 0.75], lean: 0.14 };
  P.EGG = EGG;
  const freshEgg = (g) => Object.assign(g, { a: EGG.lean * (G.chance(0.5) ? 1 : -1), v: 0, yolk: 0, down: null, up: 0, gust: 1.2, wind: 0, cool: 0 });
  SET.egg = (g) => freshEgg(g);
  const nextEgg = (g) => { if (g.marks.length >= EGG.n) over(g, g.score >= EGG.n ? 2 : g.score ? 1 : 0); else freshEgg(g); };
  /** 托一把：side 1 托右边（往左推），-1 托左边。 */
  P.push = (g, side) => {
    if (g.id !== 'egg' || g.done || g.rest > 0 || g.cool > 0) return false;
    g.v -= side * EGG.tap * (1 - 0.35 * g.yolk);
    g.cool = EGG.cool;
    g.tapped = { side, t: g.t };
    return true;
  };
  STEP.egg = (g, dt) => {
    if (g.down) { g.down.x += (26 + 60 * Math.min(1, g.down.t * 2)) * dt; g.down.a += 9 * dt; g.down.t += dt; return; }      // 骨碌碌往东滚
    if (g.up) { g.a *= Math.max(0, 1 - 8 * dt); return; }
    g.cool -= dt;
    g.wind *= Math.max(0, 1 - 3 * dt);
    if ((g.gust -= dt) <= 0) {
      g.gust = G.randRange(EGG.gust[0], EGG.gust[1]);
      const k = G.randRange(EGG.puff[0], EGG.puff[1]) * (1 - 0.5 * g.yolk) * (1 - 0.18 * g.ease) * (G.chance(0.5) ? 1 : -1);
      g.v += k; g.wind = Math.sign(k);
    }
    g.v += (EGG.pull * (1 + EGG.more * g.marks.length) * (1 - EGG.calm * g.yolk) * (1 - 0.13 * g.ease) * g.a - EGG.drag * g.v) * dt;
    g.a += g.v * dt;
    if (Math.abs(g.a) >= 1) { g.marks.push(0); g.down = { x: 0, a: g.a, t: 0, side: Math.sign(g.a) }; wait(g, 1.25, () => nextEgg(g)); return; }
    const tilt = Math.abs(g.a);
    if (tilt < EGG.safe) g.yolk += (dt / EGG.sink) * (tilt < 0.2 ? 1.3 : 1);
    if (g.yolk >= 1) { g.yolk = 1; g.up = 1; g.score++; g.marks.push(1); wait(g, 0.95, () => nextEgg(g)); }
  };
  AUTO.egg = (g) => { const lean = g.a + 0.45 * g.v; if (Math.abs(lean) > 0.17 && g.cool <= 0) P.push(g, Math.sign(lean)); };

  // ---------- 认食评家 ----------

  // 看得见的五样；说法里 not 是「他不是这样」
  const TELL = {
    hat: { vals: ['none', 'straw', 'cap'], say: [['none', '他从来不戴帽子，嫌压着想法。'], ['straw', '他出门必戴斗笠，大晴天也戴。'], ['cap', '他戴顶布帽，吃出汗了也不摘。'], ['straw', '斗笠他不戴，说挡着看菜。', true]] },
    beard: { vals: [true, false], say: [[true, '他留着胡子，喝汤前先捋一捋。'], [false, '他没有胡子，嫌它跟自己抢汤。']] },
    shirt: { vals: ['blue', 'brown', 'red', 'green'], say: [['blue', '他爱穿蓝的，溅上汤看不出来。'], ['brown', '他穿一身褐的，坐着像只陶罐。'], ['red', '他穿红的，说图个吉利。'], ['green', '他穿绿的，掉进菜里都找不着。'], ['red', '红的他不穿，怕抢了菜的风头。', true]] },
    bowls: { vals: [3, 1], say: [[3, '他坐下来，从不只喝一碗。']] },
    item: { vals: ['book', 'umbrella', 'fan', 'gourd'], say: [['book', '他随身带本书，没人见他翻过。'], ['umbrella', '他带着伞，说下雨不耽误吃饭。'], ['fan', '他带把扇子，专给汤扇凉。'], ['gourd', '他带个葫芦，里头装的是醋。'], ['umbrella', '他不带伞，嫌少一只手端碗。', true]] },
  };
  P.holds = (c, q) => (q[c.key] === c.val) !== !!c.not;
  SET.critic = (g) => {
    const him = { hair: G.pick([0, 1, 2]) };
    for (const k of Object.keys(TELL)) him[k] = k === 'bowls' ? 3 : G.pick(TELL[k].vals);
    g.clues = some(Object.keys(TELL), 3).map((key) => { const [val, text, not] = G.pick(TELL[key].say.filter(([v, , n]) => (him[key] === v) !== !!n)); return { key, val, text, not: !!not }; });
    // 另外三位各有一条对不上，别的都对得上：三条少听一条都认不准
    const others = g.clues.map((off) => {
      const q = { hair: G.pick([0, 1, 2]) };
      for (const k of Object.keys(TELL)) { const c = g.clues.find((x) => x.key === k); q[k] = G.pick(TELL[k].vals.filter((v) => !c || P.holds(c, { [k]: v }) === (c !== off))); }
      return q;
    });
    g.guests = shuffle([him].concat(others));
    g.who = g.guests.indexOf(him);
    g.wrong = 0; g.off = -1; g.last = -1;
  };
  PICK.critic = (g, i) => {
    const q = g.guests[i];
    if (!q || q.out) return '';
    g.last = i;
    if (i === g.who) { g.score = 1; g.marks.push(1); g.off = -1; wait(g, 1.7, () => over(g, g.wrong ? 1 : 2)); return 'ok'; }
    q.out = true;
    g.off = g.clues.findIndex((c) => !P.holds(c, q));
    g.marks.push(0);
    if (++g.wrong >= 2) wait(g, 1.5, () => over(g, 0));
    else wait(g, 0.5, () => {});
    return 'no';
  };
  AUTO.critic = (g) => { if (g.idle > 3) P.pick(g, g.who); };

  // ---------- 立夏称人 ----------

  // x0 到 x1 是秤杆上 0 斤到 max 斤；tol 差几斤算平；hold 平住多久报数；wait 一位肯等多久
  const SCALE = { x0: 56, x1: 140, max: 168, tol: 4, hold: 0.7, wait: 12, n: 5 };
  P.SCALE = SCALE;
  P.markAt = (kg) => SCALE.x0 + (kg / SCALE.max) * (SCALE.x1 - SCALE.x0);
  P.readAt = (x) => ((x - SCALE.x0) / (SCALE.x1 - SCALE.x0)) * SCALE.max;
  // drop 是快称准的时候少掉的；say 是报完数的一句
  const PEOPLE = {
    doubao: { w: 62, drop: { w: 9, say: '哐当，两块石头滚出来了' }, say: '……是它们自己跑进去的。' },
    sanniang: { w: 118, small: true, say: '报数小点声！' },
    qin: { w: 148, drop: { w: 26, say: '咩——羊先跳下去了' }, say: '咩……它嫌我重。' },
    lu: { w: 136, say: '不是我重，是鞋重。' },
    tiedan: { w: 55, sway: 2.2, say: '我憋着气呢……能喘了吗？' },
    erniu: { w: 52, say: '跟我算的一样，不差一两。' },
    ajin: { w: 88, small: true, say: '……比去年重一斤。' },
    laozhou: { w: 127, say: '船吃水几寸，我就几斤。' },
    yunjie: { w: 99, say: '簪子重。去了簪子再称一回？' },
  };
  P.PEOPLE = PEOPLE;
  SET.scale = (g) => {
    const rest = some(Object.keys(PEOPLE).filter((k) => !['doubao', 'sanniang', 'qin'].includes(k)), SCALE.n - 3);
    g.people = ['doubao'].concat(shuffle(['sanniang', 'qin'].concat(rest))).map((id) => Object.assign({ id }, PEOPLE[id], { w: PEOPLE[id].w + G.randInt(-3, 3) }));
    if (g.opts.stone === false) Object.assign(g.people[0], { drop: null, w: g.people[0].w - 9, say: '早知道，馒头也留着了。' });      // 石头早让掏出来了
    Object.assign(g, { x: P.markAt(20), i: 0, tilt: -1, spin: 0, hold: 0, wait: 0, lost: 0, said: null, event: '' });
  };
  /** 筐里现在有多重。 */
  P.weight = (g) => { const q = g.people[g.i]; return q.w - (g.lost ? q.drop.w : 0); };
  P.slide = (g, x) => { if (g.id === 'scale' && !g.done && !(g.rest > 0)) g.x = G.clamp(x, SCALE.x0 - 2, SCALE.x1); };
  const nextOne = (g) => {
    if (++g.i >= g.people.length) { g.i--; over(g, g.score >= SCALE.n ? 2 : g.score >= 3 ? 1 : 0); return; }
    Object.assign(g, { hold: 0, wait: 0, lost: 0, said: null, event: '', tilt: -1, spin: 0 });
  };
  STEP.scale = (g, dt) => {
    const q = g.people[g.i], w = P.weight(g), off = P.readAt(g.x) - w, sway = q.sway && !g.said ? q.sway * Math.sin(g.t * 5) : 0;
    g.spin += ((g.said ? 0 : G.clamp((off + sway) / 28, -1, 1)) - g.tilt) * 95 * dt - 13 * g.spin * dt;
    g.tilt = G.clamp(g.tilt + g.spin * dt, -1.15, 1.15);
    if (g.rest > 0) return;
    g.wait += dt;
    if (Math.abs(off) <= SCALE.tol + g.ease && Math.abs(g.tilt) < 0.17) g.hold += dt; else g.hold = Math.max(0, g.hold - 2 * dt);
    if (q.drop && !g.lost && g.hold > 0.3) { g.lost = 1; g.hold = 0; g.event = q.drop.say; return; }
    if (g.hold >= SCALE.hold) { g.said = { kg: Math.round(w), say: q.say, small: !!q.small, ok: true }; g.score++; g.marks.push(1); wait(g, 1.6, () => nextOne(g)); }
    else if (g.wait > SCALE.wait * (1 + 0.25 * g.ease)) { g.said = { say: '不称了，腿麻了。', ok: false }; g.marks.push(0); wait(g, 1.1, () => nextOne(g)); }
  };
  AUTO.scale = (g, dt) => { const to = P.markAt(P.weight(g)), d = to - g.x; g.x += Math.sign(d) * Math.min(Math.abs(d), 70 * dt); };

  // ---------- 打雪仗 ----------

  // 三条道：y 是脚底；hitX、hitY 落点离身子多近算中；cool 捏一个雪球要多久
  const SNOW = { time: 25, from: { x: 75, y: 100 }, hitX: 7, hitY: 9, cool: 0.4, x0: 14, x1: 136, good: 9, ok: 3 };
  P.SNOW = SNOW;
  const TEAM = [{ id: 'erniu', y: 42, speed: 30 }, { id: 'tiedan', y: 58, speed: 24 }, { id: 'doubao', y: 74, speed: 20 }];
  SET.snow = (g) => {
    g.kids = TEAM.map((k) => ({ id: k.id, y: k.y, x: G.randRange(40, 110), dir: G.chance(0.5) ? 1 : -1, speed: k.speed * G.randRange(0.9, 1.15) * (1 - 0.13 * g.ease), duck: 0, hurt: 0, turn: G.randRange(1, 2.6), hide: G.randRange(2, 5) }));
    Object.assign(g, { balls: [], cool: 0, thrown: 0, hits: [] });
  };
  /** 雪球扔到 (x, y) 要飞多久。 */
  P.flight = (g, x, y) => 0.3 + G.dist(SNOW.from.x, SNOW.from.y, x, y) / 230;
  P.throw = (g, x, y) => {
    if (g.id !== 'snow' || g.done || g.cool > 0) return false;
    g.balls.push({ x0: SNOW.from.x, y0: SNOW.from.y, x1: G.clamp(x, 4, W - 4), y1: G.clamp(y, 30, 90), t: 0, dur: P.flight(g, x, y) });
    g.cool = SNOW.cool; g.thrown++;
    return true;
  };
  STEP.snow = (g, dt) => {
    g.cool -= dt;
    for (const k of g.kids) {
      k.hurt = Math.max(0, k.hurt - dt);
      if (k.duck > 0) { k.duck -= dt; continue; }
      if (k.hurt > 0.7) continue;                       // 刚中了一个，站着抖雪
      k.x += k.dir * k.speed * dt;
      if ((k.x < SNOW.x0 && k.dir < 0) || (k.x > SNOW.x1 && k.dir > 0)) k.dir = -k.dir;
      if ((k.turn -= dt) <= 0) { k.turn = G.randRange(1.1, 3); if (k.x > SNOW.x0 + 18 && k.x < SNOW.x1 - 18) k.dir = -k.dir; }
      if ((k.hide -= dt) <= 0) { k.hide = G.randRange(3, 6); k.duck = G.randRange(0.6, 1); }
    }
    for (const b of g.balls) {
      if ((b.t += dt) < b.dur) continue;
      b.land = true;
      const k = g.kids.filter((q) => !(q.duck > 0) && !(q.hurt > 0) && Math.abs(q.x - b.x1) <= SNOW.hitX && b.y1 <= q.y + 3 && b.y1 >= q.y - 6 - SNOW.hitY).sort((p, q) => Math.abs(p.x - b.x1) - Math.abs(q.x - b.x1))[0];
      g.hits.push({ x: b.x1, y: b.y1, id: k ? k.id : '', t: g.t });
      if (k) { k.hurt = 1.3; g.score++; g.marks.push(1); }
    }
    g.balls = g.balls.filter((b) => !b.land);
    if (g.t >= SNOW.time) over(g, g.score >= SNOW.good ? 2 : g.score >= SNOW.ok ? 1 : 0);
  };
  AUTO.snow = (g) => {
    if (g.cool > 0 || g.idle < 0.5) return;
    const k = g.kids.filter((q) => !(q.duck > 0) && !(q.hurt > 0)).sort((a, b) => a.speed - b.speed)[g.thrown % 2] || g.kids.find((q) => !(q.duck > 0) && !(q.hurt > 0));
    if (!k) return;
    const x = k.x + k.dir * k.speed * P.flight(g, k.x, k.y - 6);
    if (x < SNOW.x0 || x > SNOW.x1) return;             // 快转身了，等一等
    g.idle = 0;
    P.throw(g, x, k.y - 6);
  };

  // ---------- 酿酒 ----------

  // 粮食、果子、花各挑一样；坛底刻的字磨得只剩半句
  P.BREW = {
    sticky: { name: '糯米', kind: 'grain', clue: '白的，蒸熟了粘牙，泡……' },
    sorghum: { name: '高粱', kind: 'grain', clue: '红的，长在地里，比人还……' },
    millet: { name: '黄米', kind: 'grain', clue: '金的，一粒粒，比沙子大不……' },
    persimmon: { name: '柿子', kind: 'fruit', clue: '下过霜才软，软了才……' },
    plum: { name: '青梅', kind: 'fruit', clue: '还没咬，牙先……' },
    jujube: { name: '红枣', kind: 'fruit', clue: '晒得皱皱的，核是尖……' },
    osmanthus: { name: '桂花', kind: 'flower', clue: '中秋前后开，小得像米，香半……' },
    wintersweet: { name: '腊梅', kind: 'flower', clue: '下着雪开，黄的，叶子还没……' },
    mum: { name: '菊花', kind: 'flower', clue: '重阳开的，泡茶也……' },
  };
  // up、drop 添火和压火时一秒走多少；band 绿框半边宽；time 看多久
  const FIRE = { time: 10, up: 0.9, drop: 0.72, band: 0.175, good: 0.7, ok: 0.36 };
  P.FIRE = FIRE;
  SET.brew = (g) => {
    const kinds = ['grain', 'fruit', 'flower'].map((k) => some(Object.keys(P.BREW).filter((id) => P.BREW[id].kind === k), 2));
    g.clues = kinds.map(([id]) => ({ id, text: P.BREW[id].clue }));
    g.baskets = shuffle([].concat(...kinds));
    Object.assign(g, { i: 0, wrong: 0, stage: 'pick', put: [], v: 0.3, go: 0, center: 0.5, fire: 0, good: 0, frac: 0, hold: false, ok: false, shift: G.randRange(0, 6) });
  };
  PICK.brew = (g, k) => {
    const id = g.baskets[k];
    if (g.stage !== 'pick' || !id || g.put.includes(id)) return '';
    if (id !== g.clues[g.i].id) { g.wrong++; return 'no'; }
    g.put.push(id); g.marks.push(1);
    wait(g, 0.6, () => { if (++g.i >= g.clues.length) g.stage = 'fire'; });
    return 'ok';
  };
  P.press = (g) => { if (g.id === 'brew' && !g.done) g.hold = g.stage === 'fire'; };
  P.release = (g) => { if (g.id === 'brew') g.hold = false; };
  STEP.brew = (g, dt) => {
    if (g.stage !== 'fire') return;
    const band = FIRE.band + 0.025 * g.ease;
    g.fire += dt;
    g.go += ((g.hold ? FIRE.up : -FIRE.drop) - g.go) * Math.min(1, 7 * dt);
    g.v = G.clamp(g.v + g.go * dt, 0, 1);
    if (g.v === 0 || g.v === 1) g.go = 0;
    g.center = 0.52 + 0.2 * Math.sin(g.fire * 0.85 + g.shift) + 0.06 * Math.sin(g.fire * 1.9 + g.shift * 2);
    g.ok = Math.abs(g.v - g.center) <= band;
    if (g.fire > 0.8 && g.ok) g.good += dt;             // 头一下还没热起来，不算
    g.frac = g.good / (FIRE.time - 0.8);
    if (g.fire >= FIRE.time) { g.score = Math.round(g.frac * 100); over(g, g.frac >= FIRE.good && !g.wrong ? 2 : g.frac >= FIRE.ok ? 1 : 0); }
  };
  AUTO.brew = (g) => { if (g.stage === 'pick') { if (g.idle > 0.9) P.pick(g, g.baskets.indexOf(g.clues[g.i].id)); } else g.hold = g.v + g.go * 0.12 < g.center; };

  // ---------- 尝三碗 ----------

  // way 是这个人的脾气，look 看见什么，sip 尝着什么：汤随人
  P.COOKS = {
    sanniang: { way: '嘴上不饶人', look: '汤面上厚厚一层胡椒。', sip: '呛得人一激灵，呛完了又想喝。' },
    lu: { way: '盖什么都斜', look: '萝卜切得一头厚，一头薄。', sip: '碗放平了，汤还往一边偏。' },
    ajin: { way: '说话得凑近听', look: '清得能照见人影。', sip: '淡。闭上眼，才尝出一点甜。' },
    doubao: { way: '没有不吃的', look: '只剩半碗，碗沿上一圈嘴印。', sip: '像是好喝的。剩得太少，说不准。' },
    erniu: { way: '什么都要数', look: '丸子排得齐齐的，正好十个。', sip: '每一口都一样咸，像拿秤称过。' },
    qin: { way: '成天跟羊过', look: '漂着一根白毛，卷的。', sip: '一股奶膻味，喝完想叫一声。' },
    laozhou: { way: '一辈子在船上', look: '碗底沉着几粒沙子。', sip: '咸，是海水的那种咸。' },
    laohe: { way: '编了一辈子竹器', look: '碗底下垫着个编的小垫子。', sip: '有股青竹叶的清气。' },
    yunjie: { way: '见了葱就挑', look: '一点绿的也没有，挑得干干净净。', sip: '鲜是鲜，就是少了葱。' },
    xiaoman: { way: '沙漠那头来的', look: '汤里泡着半块干馕。', sip: '一嘴孜然，喝完想牵骆驼。' },
    azhou: { way: '煮汤必糊底', look: '底下黑的，拿葱花盖着。', sip: '糊了。糊里头，有一点甜。' },
  };
  SET.taste = (g) => {
    const all = Object.keys(P.COOKS).filter((id) => id !== 'azhou' || g.opts.home), who = some(all, 3);
    g.bowls = who.map((id) => ({ who: id, options: shuffle([id].concat(some(all.filter((x) => x !== id && !who.includes(x)), 2), some(who.filter((x) => x !== id), 1))) }));
    g.i = 0; g.last = -1;
  };
  PICK.taste = (g, k) => {
    const b = g.bowls[g.i], ok = b.options[k] === b.who;
    if (!b.options[k]) return '';
    g.last = k;
    g.marks.push(ok ? 1 : 0);
    if (ok) g.score++;
    wait(g, ok ? 1 : 1.6, () => { g.last = -1; if (g.i + 1 >= g.bowls.length) over(g, g.score === 3 ? 2 : g.score ? 1 : 0); else g.i++; });
    return ok ? 'ok' : 'no';
  };
  AUTO.taste = (g) => { if (g.idle > 1.2) P.pick(g, g.bowls[g.i].options.indexOf(g.bowls[g.i].who)); };

  /** 开一局小游戏；玩完做 done({ grade 0 没成 | 1 成了 | 2 漂亮, score })。没有界面就当玩好了。 */
  P.open = (game, opts, done) => { if (done) done({ grade: 1, score: 0 }); };
  if (typeof document === 'undefined') return;
})(globalThis.G = globalThis.G || {});
