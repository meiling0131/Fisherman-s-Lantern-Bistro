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
  P.tick = (g, dt) => {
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
  const SNOW = { time: 25, from: { x: 78, y: 88 }, hitX: 7, hitY: 9, cool: 0.4, x0: 14, x1: 136, good: 9, ok: 3 };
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

  // =====================================================================
  // 小窗：intro 看一眼怎么玩 → play 玩 → done 看成绩，能再来，能不玩
  // =====================================================================

  const Px = G.Px, PAL = G.PAL, S = G.Sprites, C = G.Color, TAU = Math.PI * 2;
  const GOLD = '#ffd342', GREEN = '#6fbf55', DARK = '#4a3444';
  let c = null, clock = 0, job = null;                   // job 是正开着的小窗
  const { rect, oval, frame } = G.Arcade.pens(() => c);
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  const sfx = (name, vol, arg) => { if (G.Audio && job && job.phase !== 'intro') G.Audio.play(name, vol, arg); };
  const put = (img, x, y, k) => c.drawImage(img, Math.round(x), Math.round(y), img.width * (k || 1), img.height * (k || 1));
  const out = (b) => Px.outline(b.c, PAL.line);
  const h2 = G.hash2;
  const alpha = (a, fn) => { c.globalAlpha = a; fn(); c.globalAlpha = 1; };
  const cast = (id) => G.DaysArt.look(G.DayLore.CAST[id]);
  const who = (id) => (id === 'ayu' ? cast(id) : memo('who:' + id, () => cast(id)));
  const nameOf = (id) => G.DayLore.CAST[id].name;
  /** 一个人站着，脚底在 (x, y)，放大 k 倍。 */
  const stand = (id, x, y, k, dir, step) => put((id.sprite || who(id).sprite)[dir || 'down'][step || 0], x - 8 * k, y - 22 * k, k);
  const finger = (x, y, on) => { if (on) alpha(0.5, () => oval(x, y, 5, 3, '#ffffff')); put(G.Icons.get('hand'), x - 4, y - 2 + (on ? 0 : -4)); };
  const pixel = { p: (x, y, col) => { rect(x, y, 1, 1, col); return pixel; } };
  /** 描了边的数字。 */
  function number(text, x, y, col) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) G.Room.digits(pixel, text, x + dx, y + dy, PAL.line);
    G.Room.digits(pixel, text, x, y, col);
  }
  const DIG = '零一二三四五六七八九';
  /** 斤两说成汉字：118 → 一百一十八。 */
  const cn = (n) => (n >= 100 ? DIG[Math.floor(n / 100)] + '百' + (n % 100 ? (n % 100 < 10 ? '零' + DIG[n % 10] : (n % 100 < 20 ? '一' : '') + cn(n % 100)) : '') : n >= 10 ? (n >= 20 ? DIG[Math.floor(n / 10)] : '') + '十' + (n % 10 ? DIG[n % 10] : '') : DIG[n]);

  // ---------- 背景 ----------

  const sky = (b, a, z, h) => { for (let y = 0; y < h; y++) b.r(0, y, W, 1, C.mix(a, z, y / h)); return b; };
  const planks = (b, y0, h, a, z, step) => { b.r(0, y0, W, h, a); for (let x = 0; x < W; x += step) b.r(x, y0, 1, h, z); return b; };
  const BACK = {
    /** 除夕的小馆门口：檐上压着雪，门两边贴着红纸。 */
    couplet: () => {
      const b = Px.brush(W, H);
      b.r(0, 0, W, H, '#ecd9b2');
      for (let i = 0; i < 90; i++) b.r(h2(i, 3) * W, 10 + h2(i, 4) * 88, 2, 1, i % 2 ? '#dfc79a' : '#f5e6c6');
      b.r(41, 8, 68, 92, '#5f3226').r(43, 10, 64, 90, '#7d4532').r(46, 26, 58, 74, '#4a2620');
      for (const x of [47, 76]) { b.r(x, 27, 27, 73, '#b23c30').r(x, 27, 27, 1, '#d8604c').r(x, 27, 1, 73, '#cc5442').r(x + 26, 27, 1, 73, '#8a2c26'); for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) b.r(x + 5 + i * 8, 32 + k * 13, 2, 2, '#f0c050'); }
      b.r(0, 0, W, 9, '#5a4038');
      for (let x = 0; x < W; x += 6) b.r(x, 3, 5, 6, '#7d5a4c').r(x, 8, 5, 1, '#4a322c');
      for (let x = 0; x < W + 8; x += 9) b.ell(x, 2.5, 7, 3.2, '#ffffff').ell(x + 3, 4.5, 3, 1.6, '#dfe9f6');
      b.r(0, 97, W, 7, '#e6eef8').r(0, 97, W, 1, '#ffffff');
      for (let i = 0; i < 24; i++) b.p(h2(i, 8) * W, 99 + h2(i, 9) * 5, '#c6d4e6');
      for (const x of [14, 114]) { b.r(x - 1, 12, 24, 84, '#8a2a22').r(x, 13, 22, 82, '#d9422f').r(x + 1, 14, 20, 80, '#e04a34'); for (let i = 0; i < 26; i++) b.p(x + 1 + h2(i, x) * 20, 14 + h2(i, x + 1) * 80, i % 2 ? '#f6b83c' : '#ff8a5a'); }
      b.r(49, 11, 52, 14, '#8a2a22').r(50, 12, 50, 12, '#e04a34');
      for (let i = 0; i < 14; i++) b.p(51 + h2(i, 61) * 48, 13 + h2(i, 62) * 10, i % 2 ? '#f6b83c' : '#ff8a5a');
      return b.c;
    },
    /** 春分的街边：柳条垂下来，桌面擦得干干净净。 */
    egg: () => {
      const b = sky(Px.brush(W, H), '#9fdcf0', '#f2f7dc', 72);
      b.ell(26, 70, 52, 18, '#a8d67c').ell(120, 72, 60, 20, '#94cb6a').r(0, 66, W, 14, '#8bc463');
      for (let i = 0; i < 26; i++) b.p(h2(i, 5) * W, 64 + h2(i, 6) * 12, i % 3 ? '#b8e08a' : '#ffd6e8');
      for (let i = 0; i < 13; i++) { const x = i * 12 + h2(i, 11) * 7, n = 12 + h2(i, 12) * 24; if (x > 52 && x < 96) continue; for (let y = 0; y < n; y++) { b.p(x + Math.sin(y * 0.3 + i) * 1.4, y, '#7fb04a'); if (y % 3 === 0) b.r(x + (y % 2 ? 1 : -2), y, 2, 1, '#a8d65e'); } }
      return b.c;
    },
    eggtable: () => {
      const b = Px.brush(W, 28);
      b.r(0, 0, W, 28, '#c08a52').r(0, 0, W, 2, '#e8bc84').r(0, 14, W, 1, '#7a4c2c').r(0, 15, W, 13, '#a06c3e');
      for (let i = 0; i < 14; i++) b.r(h2(i, 21) * W, 3 + h2(i, 22) * 10, 9 + h2(i, 23) * 14, 1, '#b07c46');
      for (let x = 10; x < W; x += 34) b.r(x, 15, 1, 13, '#8a5a34');
      return b.c;
    },
    /** 收了午市的大堂，外头下着谷雨。 */
    critic: () => {
      const b = planks(Px.brush(W, H), 0, 72, '#94614a', '#7d4f3c', 13);
      for (let x = 1; x < W; x += 13) b.r(x, 0, 1, 72, '#a67358');
      b.r(0, 0, W, 3, '#6a4030');
      b.r(56, 6, 38, 27, '#5a3426').r(58, 8, 34, 23, '#a9c4cc');
      for (let i = 0; i < 30; i++) { const x = 58 + h2(i, 31) * 33, y = 8 + h2(i, 32) * 18; b.r(x, y, 1, 4, '#d8e8ec'); }
      b.r(74, 8, 2, 23, '#5a3426').r(58, 19, 34, 1, '#5a3426');
      ['#f0dca8', '#f6e8c4', '#eed49a', '#f6e8c4', '#f0dca8', '#f4e0b0'].forEach((col, i) => { const x = [8, 21, 34, 101, 114, 127][i]; b.r(x + 4, 3, 1, 5, '#4a3026').r(x, 8, 10, 20, '#5a3426').r(x + 1, 9, 8, 18, col); for (let k = 0; k < 4; k++) b.r(x + 3, 11 + k * 4, 4, 2, '#8a5a44'); });
      return b.c;
    },
    long: () => {
      const b = Px.brush(W, 34);
      b.r(0, 0, W, 34, '#b67c48').r(0, 0, W, 2, '#e2b27a').r(0, 17, W, 2, '#7a4c2c').r(0, 19, W, 15, '#8f5c38');
      for (let i = 0; i < 16; i++) b.r(h2(i, 41) * W, 3 + h2(i, 42) * 13, 8 + h2(i, 43) * 14, 1, '#a66f3e');
      for (let x = 18; x < W; x += 37) b.r(x, 19, 1, 15, '#75482c');
      return b.c;
    },
    /** 立夏的大树底下。 */
    scale: () => {
      const b = sky(Px.brush(W, H), '#8fd4f0', '#e6f6e2', 80);
      b.ell(110, 84, 60, 16, '#a6d67e').ell(20, 86, 48, 16, '#9ad070').r(0, 82, W, 22, '#86c25e').r(0, 95, W, 9, '#d8b888').r(0, 95, W, 1, '#b89466');
      for (let i = 0; i < 60; i++) b.p(h2(i, 51) * W, 84 + h2(i, 52) * 10, i % 3 ? '#9ed572' : '#6fae4c');
      for (let i = 0; i < 26; i++) b.r(h2(i, 53) * W, 97 + h2(i, 54) * 6, 2, 1, '#c4a272');
      b.r(0, 2, W, 7, '#7a5236').r(0, 2, W, 2, '#9a6c48').r(0, 8, W, 1, '#54361f');
      for (let i = 0; i < 34; i++) { const x = h2(i, 55) * W, y = h2(i, 56) * 9 - 2; b.ell(x, y, 7, 4, ['#5f9f45', '#74b452', '#8cc862'][i % 3]); }
      for (let i = 0; i < 40; i++) b.r(h2(i, 57) * W, h2(i, 58) * 9, 2, 1, '#a6da78');
      return b.c;
    },
    /** 大雪后的空地：三条道，远处是矮墙和松树。 */
    snow: () => {
      const b = sky(Px.brush(W, H), '#a9c6e8', '#eef5fc', 30);
      for (let i = 0; i < 9; i++) { const x = 6 + i * 18 + h2(i, 61) * 8, n = 13 + h2(i, 62) * 9; for (let k = 0; k < 3; k++) { const w = 6 - k * 1.4, y = 29 - n * 0.3 * (k + 1); for (let y2 = 0; y2 < n * 0.42; y2++) b.r(x - (w * y2) / (n * 0.42), y + y2 - 3, (2 * w * y2) / (n * 0.42) + 1, 1, y2 < 2 ? '#ffffff' : '#4f7f6a'); } }
      b.r(0, 27, W, 4, '#c9b9a8').r(0, 26, W, 2, '#ffffff').r(0, 31, W, H - 31, '#eaf1fa');
      for (const y of [46, 62, 78]) { b.r(0, y, W, 2, '#dbe6f4'); for (let i = 0; i < 12; i++) b.ell(h2(i, y) * W, y + 1, 9, 1.6, '#f6faff'); }
      for (let i = 0; i < 70; i++) b.p(h2(i, 63) * W, 33 + h2(i, 64) * 70, i % 2 ? '#d3e0f0' : '#ffffff');
      return b.c;
    },
    /** 立冬的后厨：天黑得早，灶边暖。 */
    brew: () => {
      const b = planks(Px.brush(W, H), 0, 80, '#5f4038', '#4e332d', 14);
      for (let x = 1; x < W; x += 14) b.r(x, 0, 1, 80, '#6e4c42');
      b.r(104, 8, 34, 24, '#3a2620').r(106, 10, 30, 20, '#2b3460');
      for (let i = 0; i < 9; i++) b.p(107 + h2(i, 71) * 28, 11 + h2(i, 72) * 12, '#c8d0f0');
      b.r(120, 10, 2, 20, '#3a2620');
      b.r(4, 22, 34, 3, '#a8703f').r(4, 25, 34, 1, '#5a3426');
      [['#8a5a3c', 8], ['#6f8f8a', 18], ['#a8703f', 28]].forEach(([col, x]) => b.ell(x + 3, 17, 4.4, 5, col).r(x, 11, 7, 2, C.dim(col, 0.25)).r(x + 1, 15, 1, 4, C.lit(col, 0.35)));
      b.r(0, 80, W, 24, '#8a6250').r(0, 80, W, 1, '#a87c64');
      for (let y = 84; y < H; y += 7) for (let x = (y % 2) * 9; x < W; x += 18) b.r(x, y, 17, 6, '#7d5646').r(x, y, 17, 1, '#966e5a');
      return b.c;
    },
    /** 小雪天的小馆：长桌一头是考官，一头是徒弟。 */
    taste: () => {
      const b = planks(Px.brush(W, H), 0, 70, '#8f6048', '#7a4e3a', 15);
      for (let x = 1; x < W; x += 15) b.r(x, 0, 1, 70, '#a2715a');
      b.r(0, 0, W, 3, '#6a4030');
      b.r(48, 5, 54, 30, '#5a3426').r(50, 7, 50, 26, '#c3d6ea');
      for (let i = 0; i < 46; i++) b.p(50 + h2(i, 81) * 50, 7 + h2(i, 82) * 26, '#ffffff');
      b.r(74, 7, 2, 26, '#5a3426').r(48, 33, 54, 3, '#f6faff');
      return b.c;
    },
  };
  const back = (k, x, y) => put(memo('back:' + k, BACK[k]), x || 0, y || 0);

  // ---------- 说一句 ----------

  /** 小窗里冒出来的一句话，挂 sec 秒。who 空着是旁白。small 是小声说。 */
  function say(id, text, sec, small) {
    const j = job, box = q('.dp-say');
    j.sayT = sec || 1.6;
    box.className = 'dp-say on' + (small ? ' low' : '') + (id ? '' : ' told');
    box.innerHTML = `${id ? `<b>${G.UI.esc(typeof id === 'string' && G.DayLore.CAST[id] ? nameOf(id) : id)}</b>` : ''}<span>${G.UI.phrases(text)}</span>`;
  }
  const q = (sel) => job.root.querySelector(sel);
  const pips = (g, n) => `<div class="pips">${Array.from({ length: n }, (_, i) => `<i class="${i < g.marks.length ? (g.marks[i] ? 'm2' : 'm0') : ''}">${i < g.marks.length ? (g.marks[i] ? '✓' : '×') : ''}</i>`).join('')}</div>`;

  // ---------- 写春联 ----------

  const brushArt = () => memo('brush', () => { const b = Px.brush(9, 22); b.r(3, 0, 3, 13, '#c89a5a').r(3, 0, 1, 13, '#e6c084').r(3, 12, 3, 2, '#8a5a3c').r(2, 14, 5, 3, '#4a3a3e').r(3, 17, 3, 3, '#2b2026').r(4, 20, 1, 2, '#2b2026'); return out(b); });
  const span = (text, cls) => [...text].map((ch, i) => `<b class="${cls ? cls(i) : ''}">${ch}</b>`).join('');
  const COUPLET = {
    quiet: true,
    draw(j, g) {
      back('couplet');
      const joy = j.phase === 'done' && g.grade ? Math.abs(Math.sin(clock * 7)) * 3 : 0, hop = j.hop > 0 ? Math.sin(Math.PI * (j.hop / 0.3)) * 4 : 0;
      stand('laozhou', 75, 81, 2);
      stand('doubao', 60, 103 - (j.hopper === 'doubao' ? hop : 0) - joy, 2, 'down');
      stand('erniu', 91, 103 - (j.hopper === 'erniu' ? hop : 0), 2, 'down');
      if (j.ink > 0) { j.ink -= 1 / 60; const n = [...g.down.slice(0, g.i).join('')].length, len = (g.down[g.i - 1] || '').length, k = G.clamp((clock - j.inkAt) / (0.2 * len), 0, 1), y = 17 + (n - len + k * len) * pitch(g); put(brushArt(), 24 + Math.sin(clock * 22) * 3, y - 18); }
    },
    over(g) {
      const f = P.facing(g), now = g.stage === 'down' && job.phase === 'play', done = g.down.slice(0, g.i).join(''), last = g.i ? g.down[g.i - 1].length : 0, all = g.down.join('').length;
      return `<div class="dp-strip up n${all}">${span(g.up, (i) => (now && i >= f.from && i < f.to ? 'on' : ''))}</div>
        <div class="dp-strip down n${all}">${span(done, (i) => (i >= done.length - last ? 'new' : ''))}${now ? span('　'.repeat(all - done.length), (i) => (i < f.to - f.from ? 'slot on' : 'slot')) : ''}</div>
        <div class="dp-plaque">${g.banner >= 0 ? span(g.banners[g.banner].text, () => 'new') : ''}</div>`;
    },
    tip(g) {
      if (g.stage === 'banner') return '<b>挑一张横批</b><span>哪张都行，都是正经写的……吧</span>';
      const f = P.facing(g);
      return `<b>对「${g.up.slice(f.from, f.to)}」的，是哪张？</b><span>${g.wrong ? `错了 ${g.wrong} 回，红纸还够错 ${PAPER - 1 - g.wrong} 回` : '有两张是豆包写的，他非要混在里头'}</span>`;
    },
    foot(g) {
      if (g.stage === 'banner') return `<div class="dp-cards wide">${g.banners.map((b, i) => `<button class="dp-card" data-a="pick" data-i="${i}">${b.text}</button>`).join('')}</div>`;
      return `<div class="dp-cards">${g.cards.map((k, i) => `<button class="dp-card" data-a="pick" data-i="${i}" ${k.used ? 'disabled' : ''}>${k.text}</button>`).join('')}</div>`;
    },
    sig: (g) => [g.i, g.stage, g.wrong, g.banner].join(),
    picked(j, g, r, i) {
      j.hop = 0.3;
      if (g.stage === 'banner') { sfx('paper'); const b = g.banners[i]; if (b.his) { j.hopper = 'doubao'; say('doubao', '我写的！我写的！', 1.6); } else { j.hopper = ''; say('laozhou', '嗯。正。', 1.4); } return; }
      if (r === 'ok') { j.ink = 1; j.inkAt = clock; j.hopper = 'erniu'; sfx('paper'); sfx('hit1', 0.6); }
      else if (r === 'his') { j.hopper = 'doubao'; sfx('bubble'); say('doubao', ['就用这张嘛！', '念着就香！', '这张对什么都行！'][j.jokes++ % 3], 1.5); }
      else { j.hopper = 'erniu'; sfx('hit0'); const f = P.facing(g), up = g.up.slice(f.from, f.to), t = g.cards[i].text; say('erniu', g.wrong >= PAPER ? '没纸了……' : t.length !== up.length ? `「${up}」是${['', '一', '两', '三', '四'][up.length]}个字。` : `「${t}」对不上「${up}」。`, 1.7); }
      wiggle(i, r !== 'ok');
    },
    done: (g) => (g.grade ? `<span>${g.up}，${g.down.join('')}</span>` : '<span>贴在自家灶头上，也不算白写</span>'),
  };
  const pitch = (g) => (g.up.length > 5 ? 11.3 : 13.6);
  /** 点错的那张抖一抖。 */
  function wiggle(i, on) { const b = q('.wok-foot').querySelector(`[data-i="${i}"]`); if (b && on) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } }

  // ---------- 立蛋 ----------

  const eggArt = (yolk) => memo('egg:' + Math.round(yolk * 14), () => {
    const b = Px.brush(36, 47), cy = 17 + (Math.round(yolk * 14) / 14) * 17;
    b.each((x, y) => {
      const t = (y - 27) / (y < 27 ? 26.5 : 19.5), half = 17.6 * Math.sqrt(Math.max(0, 1 - t * t)) * (y < 27 ? 0.94 + 0.06 * (y / 27) : 1), dx = x - 17.5;
      if (Math.abs(dx) > half) return null;
      const u = dx / half + t * 0.18;
      const e = Math.hypot(dx / 10, (y - cy) / 8.6);
      const shell = u > 0.72 ? '#dcb488' : u > 0.42 ? '#eed0a6' : u < -0.62 ? '#fff4e0' : '#f9e4c4';
      return e < 0.62 ? (dx < -2 && y < cy - 1 ? '#ffd766' : '#ffb93a') : e < 0.86 ? '#f8c25a' : e < 1 ? '#f4cf86' : shell;
    });
    b.ell(10.5, 13, 2, 4.4, '#fffdf6').p(9, 20, '#fffdf6');
    return out(b);
  });
  const smallEgg = () => memo('egg:s', () => { const b = Px.brush(12, 15); b.ell(6, 8.4, 5.4, 6.2, '#f9e4c4').ell(6, 5.4, 4.2, 4.8, '#f9e4c4').ell(8.6, 9, 2.4, 4.6, '#eccb9e').ell(3.8, 5, 1, 2, '#fffdf6'); return out(b); });
  const EGGV = {
    draw(j, g, dt) {
      back('egg');
      const scare = !g.down && !g.up && Math.abs(g.a) > 0.5, shake = scare ? Math.round(Math.sin(clock * 40)) : 0, eat = g.down || (j.eat > 0 && (j.eat -= dt) > 0);
      if (g.wind && Math.abs(g.wind) > 0.12) for (let i = 0; i < 6; i++) { const u = (clock * 2.2 + i * 0.31) % 1, x = g.wind > 0 ? u * (W + 40) - 40 : W - u * (W + 40); alpha(Math.min(1, Math.abs(g.wind)) * 0.8, () => rect(x, 14 + i * 9 + (i % 2) * 4, 20 + (i % 3) * 8, 1, '#ffffff')); }
      stand('doubao', 24 + shake, 81 - (g.up ? Math.abs(Math.sin(clock * 8)) * 3 : 0), 2);
      stand('erniu', 126 + shake, 81, 2);
      back('eggtable', 0, 78);
      if (eat) put(smallEgg(), 17, 63 + Math.round(Math.sin(clock * 14)));
      let n = 0;
      g.marks.forEach((m, i) => { if (m && !(g.up && i === g.marks.length - 1)) put(smallEgg(), 42 - n++ * 13, 76); });
      const d = g.down, x = 75 + (d ? d.x + (d.side < 0 ? 0 : 6) : 0);
      if (d && d.x > 70) return;
      oval(x + 2, 88, d ? 18 : 13, 2, 'rgba(70,36,20,0.35)');
      c.save();
      c.translate(Math.round(x), d ? 72 : 87);
      if (d) { c.rotate(d.side * 1.1 + (d.a - d.side) * 0.9); put(eggArt(g.yolk), -19, -25); }
      else { c.rotate(g.a * 0.8); put(eggArt(g.yolk), -19, -48); }
      c.restore();
      if (g.up) for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + clock; rect(75 + Math.cos(a) * 30, 62 + Math.sin(a) * 27, 2, 2, i % 2 ? GOLD : '#fff6c8'); }
      if (g.tapped && g.t - g.tapped.t < 0.2) finger(75 + g.tapped.side * (26 + g.a * 12), 58, true);
      else if (!d && !g.up && Math.abs(g.a) > 0.34 && Math.floor(clock * 7) % 2) alpha(0.7, () => finger(75 + Math.sign(g.a) * (30 + Math.abs(g.a) * 10), 60, false));      // 要倒了：闪一只手，指着该托哪边
    },
    tip: (g) => `<span class="pl-now">第 ${Math.min(EGG.n, g.marks.length + (g.rest > 0 ? 0 : 1))} 个蛋</span>`,
    foot: (g) => `<button class="act alt" data-a="push" data-n="-1">托左边</button>${pips(g, EGG.n)}<button class="act alt" data-a="push" data-n="1">托右边</button>`,
    sig: (g) => [g.marks.length, g.rest > 0].join(),
    down(j, g, p, e) { const b = e.target.closest('[data-n]'); if (P.push(g, b ? +b.dataset.n : p.x < W / 2 ? -1 : 1)) sfx('tap'); },
    scored(j, g, m) {
      if (m) { sfx('ding'); say('erniu', ['站住了。', '第二个。记上了。', '三个了！'][g.score - 1] || '站住了。', 1.2); j.fx.spark(75, 60, 14, ['#fff6c8', GOLD], 50, 26); }
      else { sfx('miss'); j.eat = 2.2; say('doubao', ['归我！', '这个也归我！', '……有点撑了。'][g.marks.filter((x) => !x).length - 1], 1.5); }
    },
    done: (g) => `<span>站住了 ${g.score} 个${g.score < EGG.n ? `，豆包吃了 ${EGG.n - g.score} 个` : '，豆包眼睛都直了'}</span>`,
    hint(j, g) { if (g.tapped && g.t - g.tapped.t < 0.2) return; },
  };

  // ---------- 认食评家 ----------

  const SHIRT = { blue: ['#4f83c4', '#3f6aa4'], brown: ['#8f6844', '#745236'], red: ['#c9463a', '#a5372e'], green: ['#62a052', '#4d8241'] };
  const guestLook = (v) => ({ skin: 0, hair: v.hair, style: v.hat === 'none' && !v.beard ? 'bun' : 'short', shirtColor: SHIRT[v.shirt][0], pantsColor: SHIRT[v.shirt][1], cut: 'robe', hat: v.hat === 'none' ? undefined : v.hat, hatColor: v.hat === 'straw' ? '#e6c470' : '#4c5672', beard: v.beard });
  const bowlArt = (col) => memo('bowl:' + col, () => { const b = Px.brush(15, 9); b.ell(7.5, 2.5, 7, 2.4, '#fffaf0').ell(7.5, 2.6, 5.6, 1.5, col || '#e8b45a').r(1, 3, 13, 2, '#f4ead8').r(2, 5, 11, 1, '#5a86c8').r(3, 6, 9, 1, '#e6dac4').r(5, 7, 5, 1, '#c9b99e'); return out(b); });
  const ITEM = {
    book: (b) => b.r(1, 5, 13, 9, '#3f6a8a').r(2, 4, 11, 9, '#fffaf0').r(2, 4, 11, 1, '#e8dcc4').r(7, 4, 1, 9, '#c9b99e').r(4, 6, 2, 1, '#8a7a6a').r(4, 8, 2, 1, '#8a7a6a').r(10, 6, 2, 1, '#8a7a6a').r(10, 8, 2, 1, '#8a7a6a').r(4, 10, 2, 1, '#8a7a6a'),
    umbrella: (b) => b.line(3, 14, 12, 2, '#6a4a34').line(4, 14, 13, 2, '#6a4a34').line(5, 12, 11, 3, '#d86a3a').line(6, 12, 12, 4, '#d86a3a').line(5, 11, 10, 3, '#f0935a').line(6, 13, 12, 5, '#b04f2a').r(12, 0, 2, 3, '#4a3426'),
    fan: (b) => { for (let i = 0; i <= 12; i++) { const a = Math.PI * (1.08 + (i / 12) * 0.84); b.line(7, 13, 7 + Math.cos(a) * 8, 13 + Math.sin(a) * 10, i % 2 ? '#fff6e0' : '#ecd6a8'); } b.r(6, 12, 3, 3, '#a8703f').ell(7, 7, 2.4, 1.6, '#e2705a'); return b; },
    gourd: (b) => b.ell(7.5, 10, 5, 4.4, '#d8963a').ell(7.5, 4.6, 3, 2.8, '#d8963a').ell(6, 9, 1.6, 2, '#f4c470').ell(6.6, 4, 0.9, 1.1, '#f4c470').r(7, 0, 2, 2, '#6a8a3a').r(4, 7, 7, 1, '#c8402e').p(11, 8, '#c8402e').p(12, 9, '#c8402e'),
  };
  const itemArt = (id) => memo('item:' + id, () => { const b = Px.brush(16, 16); ITEM[id](b); return out(b); });
  const WRONG = ['先生？我字都不认得。', '你认错了，我姓王，杀猪的。', '我就是饿。', '我等我媳妇买布，坐会儿。', '……我是来躲雨的。'];
  const seatX = (i) => 20 + i * 36.7;
  const CRITIC = {
    quiet: true,
    draw(j, g) {
      back('critic');
      const found = g.last === g.who && g.marks[g.marks.length - 1] === 1;
      g.guests.forEach((v, i) => {
        const x = seatX(i), me = found && i === g.who, sip = Math.floor(clock * 0.8 + i * 1.7) % 4 === 0 ? 1 : 0;
        const img = me && j.shown > 0.35 ? who('tao').sprite.down[0] : S.char(guestLook(v))[v.out ? 'up' : 'down'][0];
        if (me) for (let k = 0; k < 10; k++) { const a = k * TAU / 10 + clock * 0.8; rect(x + Math.cos(a) * 21, 52 + Math.sin(a) * 21, 2, 2, k % 2 ? GOLD : '#fff6c8'); }
        alpha(v.out ? 0.55 : 1, () => put(img, x - 16, 80 - 44 + sip - (me ? Math.abs(Math.sin(clock * 9)) * 3 : 0), 2));
      });
      back('long', 0, 70);
      g.guests.forEach((v, i) => {
        const x = seatX(i);
        for (let k = 0; k < v.bowls; k++) put(bowlArt(), x - 17 + (k % 2), 80 - k * 4);
        put(itemArt(v.item), x + 0, 74);
        if (!v.out && Math.random() < 0.02) j.fx.puff(x - 9, 78 - v.bowls * 4);
      });
    },
    tip: (g) => `<ol class="dp-clues">${g.clues.map((k, i) => `<li class="${g.off === i ? 'off' : ''}">${G.UI.phrases(k.text)}</li>`).join('')}</ol>`,
    foot: (g) => `<span class="dp-note">${g.wrong ? '再认错一位，就都不说了' : '点一位客人'}</span>`,
    sig: (g) => [g.wrong, g.last, g.off].join(),
    down(j, g, p) { if (p.y < 24 || p.y > 104 || p.x < 0 || p.x > W) return; pick(G.clamp(Math.floor((p.x - 2) / 36.7), 0, 3)); },
    picked(j, g, r, i) {
      j.shown = 0;
      if (r === 'ok') { sfx('found'); const v = g.guests[i]; say('', `他放下勺子，${v.hat === 'none' ? '' : '摘了借来的帽子，'}${v.beard ? '擦掉胡子上的墨。' : '从领子里掏出一把胡子。'}`, 1.8); j.fx.spark(seatX(i), 52, 22, ['#fff6c8', GOLD, '#ffffff'], 60, 30); }
      else { sfx('hit0'); say('客人', WRONG[(i + g.clues.length + g.wrong + Math.floor(j.jokes++)) % WRONG.length], 1.9); }
    },
    done: (g) => (g.grade ? '<span>陶先生。吃遍十三省，今天坐在你家靠窗那张桌子边上</span>' : '<span>换一拨客人，再认一回</span>'),
  };

  // ---------- 立夏称人 ----------

  const basketArt = () => memo('basket2', () => { const b = Px.brush(38, 16); for (let y = 0; y < 16; y++) b.r(1 + y * 0.35, y, 36 - y * 0.7, 1, y < 3 ? '#e0b26a' : '#c08f4c'); for (let y = 4; y < 15; y += 3) for (let x = (y % 2) * 3 + 3; x < 28; x += 6) b.r(x + 2, y, 3, 1, '#9a6c34').r(x + 4, y + 1, 3, 1, '#d8a860'); b.r(0, 0, 38, 1, '#f0cc8a'); return out(b); });
  const ironArt = () => memo('iron', () => { const b = Px.brush(11, 13); b.r(4, 0, 3, 2, '#8f8a9c').ell(5.5, 7.5, 5, 5.2, '#5d5a6c').ell(4, 6, 1.6, 2.2, '#8f8a9c').r(3, 11, 5, 2, '#4a4656'); return out(b); });
  const sheepArt = () => memo('sheep', () => { const b = Px.brush(18, 13); b.ell(9, 5.5, 7, 4.8, '#fffaf0').ell(5, 4, 3, 2.6, '#ffffff').ell(11, 3.6, 3.4, 2.6, '#ffffff').ell(15.4, 5, 2.4, 2.8, '#5a4a4a').p(16, 4, '#ffffff').r(5, 10, 2, 3, '#5a4a4a').r(11, 10, 2, 3, '#5a4a4a'); return out(b); });
  const rockArt = () => memo('rock', () => { const b = Px.brush(8, 6); b.ell(4, 3.4, 3.8, 2.6, '#a9a4a4').ell(3, 2.4, 1.8, 1.2, '#d2cccc').r(5, 4, 2, 1, '#85808a'); return out(b); });
  const PIVOT = { x: 48, y: 31 };
  const SCALEV = {
    draw(j, g, dt) {
      back('scale');
      const person = g.people[g.i], ang = g.tilt * 0.1, cos = Math.cos(ang), sin = Math.sin(ang), at = (d, up) => ({ x: PIVOT.x + d * cos + (up || 0) * sin, y: PIVOT.y + d * sin - (up || 0) * cos });
      const hook = at(-24), kg = at(g.x - PIVOT.x), leave = g.said && g.rest < 0.35 ? (0.35 - g.rest) / 0.35 : 0;
      // 后头排着的
      g.people.slice(g.i + 1).forEach((v, i) => stand(v.id, 88 + i * 17 - leave * 6, 101 - (Math.floor(clock * 3 + i) % 5 === 0 ? 1 : 0), 1, 'left'));
      stand('lu', 66, 101, 1, 'up');
      rect(PIVOT.x, 8, 1, PIVOT.y - 9, '#6a4a34'); rect(PIVOT.x + 1, 8, 1, PIVOT.y - 9, '#a8805a');
      // 筐绳、人、筐
      const by = hook.y + 53, bx = hook.x;
      for (const s of [-1, 1]) for (let i = 0; i <= 40; i++) { const u = i / 40; rect(bx + s * 17 * u, hook.y + u * 42, 1, 1, i % 4 ? '#8a6a48' : '#c8a878'); }
      const swing = person.sway ? Math.round(Math.sin(clock * 5)) : 0;
      stand(person.id, bx + swing, by - (who(person.id).small ? 8 : 4), 2);
      if (person.id === 'qin' && !g.lost) put(sheepArt(), bx - 9, by - 15);
      put(basketArt(), bx - 20, by - 12);
      if (j.gone) { const u = (clock - j.gone.t) / 0.9; if (u < 1) { if (j.gone.id === 'qin') put(sheepArt(), 34 + u * 90, 84 - Math.abs(Math.sin(u * 9)) * 10); else for (const s of [0, 1]) put(rockArt(), 32 + u * 26 + s * 9, 82 + u * 12 - Math.abs(Math.sin(u * 7 + s)) * 9); } }
      // 秤杆
      const far = P.markAt(SCALE.max) + 6 - PIVOT.x;
      for (let d = -28; d <= far; d++) { const p = at(d), w = d < 8 ? 4 : d < 60 ? 3 : 2; rect(p.x, p.y - Math.floor(w / 2) - 1, 1, w + 2, PAL.line); }
      for (let d = -27; d <= far - 1; d++) { const p = at(d), w = d < 8 ? 4 : d < 60 ? 3 : 2; rect(p.x, p.y - Math.floor(w / 2), 1, w, '#a8703f'); rect(p.x, p.y - Math.floor(w / 2), 1, 1, '#dcaa6c'); }
      for (let k = 0; k <= SCALE.max; k += 10) { const p = at(P.markAt(k) - PIVOT.x); rect(p.x, p.y, 1, 1, k % 50 ? '#ffe8a8' : '#ffffff'); if (k && k % 50 === 0) { rect(p.x, p.y - 3, 1, 2, '#ffffff'); number(String(k), p.x - (k > 99 ? 5 : 3), p.y - 10, '#fff6d8'); } }
      oval(PIVOT.x, PIVOT.y, 2, 2, PAL.line); rect(PIVOT.x, PIVOT.y, 1, 1, GOLD);
      // 砣
      for (let y = kg.y; y < kg.y + 9; y++) rect(kg.x, y, 1, 1, '#6a4a34');
      put(ironArt(), kg.x - 6, kg.y + 8);
      if (j.drag) alpha(0.35, () => oval(kg.x, kg.y + 16, 10, 9, '#ffffff'));
      // 平不平：右头的小牌子
      const flat = Math.abs(g.tilt) < 0.17, tip = at(far);
      rect(146, PIVOT.y - 12, 2, 25, DARK); rect(144, PIVOT.y - 2, 4, 5, DARK); rect(145, PIVOT.y - 1, 2, 3, flat ? '#8fe060' : GOLD);
      if (g.hold > 0 && !g.said) { frame(PIVOT.x + 20, 50, 46, 4); rect(PIVOT.x + 20, 50, 46, 4, DARK); rect(PIVOT.x + 20, 50, 46 * Math.min(1, g.hold / SCALE.hold), 4, GREEN); }
      if (g.said && g.said.ok) for (let i = 0; i < 6; i++) rect(tip.x - 4 + Math.cos(clock * 3 + i) * 7, tip.y + Math.sin(clock * 3 + i) * 7, 1, 1, GOLD);
    },
    tip: (g) => `<span class="pl-now">${g.i + 1}/${g.people.length}　${nameOf(g.people[g.i].id)}</span>`,
    foot: (g) => pips(g, SCALE.n),
    sig: (g) => [g.i, g.marks.length].join(),
    down(j, g, p, e) {
      if (p.y > H + 4) return;
      const near = Math.abs(p.x - g.x) < 16, base = near ? g.x : G.clamp(p.x, SCALE.x0, SCALE.x1);
      j.drag = { id: e.pointerId, x: p.x, base };
      if (!near && p.y < 74) P.slide(g, base); else j.drag.base = g.x;
    },
    move(j, g, p, e) { if (j.drag && j.drag.id === e.pointerId) { const was = Math.floor(P.readAt(g.x) / 10); P.slide(g, j.drag.base + p.x - j.drag.x); if (Math.floor(P.readAt(g.x) / 10) !== was) sfx('tap', 0.6); } },
    up(j) { j.drag = null; },
    key(g, n) { P.slide(g, g.x + n * 1.5); },
    each(j, g) { if (g.lost && !j.lost) { j.gone = { id: g.people[g.i].id, t: clock }; say('', g.event, 1.5); sfx(g.people[g.i].id === 'qin' ? 'pop' : 'clink'); } j.lost = g.lost; },
    scored(j, g, m) {
      const v = g.said, id = g.people[g.i].id;
      if (m) { sfx('stamp'); sfx('ding', 0.7); q('.dp-over').innerHTML = `<div class="dp-kg${v.small ? ' low' : ''}">${cn(v.kg)}斤</div>`; j.kgT = 1.5; } else sfx('miss');
      say(id, v.say, 1.6);
    },
    done: (g) => `<span>称了 ${g.score} 位，一共${cn(Math.floor(g.people.filter((_, i) => g.marks[i]).reduce((n, v) => n + v.w - (v.drop ? v.drop.w : 0), 0) / 100) || 0) === '零' ? '不到一百' : cn(Math.floor(g.people.filter((_, i) => g.marks[i]).reduce((n, v) => n + v.w - (v.drop ? v.drop.w : 0), 0) / 100)) + '百多'}斤</span>`,
    hint(j, g) { finger(g.x, PIVOT.y + 22, true); },
  };

  // ---------- 打雪仗 ----------

  const OUCH = { doubao: ['不算！', '这回也不算！', '嘴里都是雪！'], erniu: ['记你账上。', '第几个了？我数着呢。', '帽子！我的头绳！'], tiedan: ['……这是雪水。', '我没哭。', '我找我娘去！'] };
  const mound = () => memo('mound', () => { const b = Px.brush(24, 11); b.ell(12, 8, 11, 6, '#ffffff').ell(8, 7, 5, 4, '#ffffff').ell(15, 8.5, 7, 3, '#dfe9f6'); b.clear(0, 11, 24, 2); return out(b); });
  const SNOWV = {
    draw(j, g, dt) {
      back('snow');
      for (const k of g.kids) {
        const low = k.duck > 0, hurt = k.hurt > 0.7, shake = hurt ? Math.round(Math.sin(clock * 46) * 1.4) : 0, step = low || hurt ? 0 : [1, 0, 2, 0][Math.floor(clock * k.speed * 0.36 + k.y) % 4];
        const img = who(k.id).sprite[hurt || low ? 'down' : k.dir > 0 ? 'right' : 'left'][step];
        if (low) { c.drawImage(img, 0, 0, 16, 14, Math.round(k.x - 8), Math.round(k.y - 18), 16, 14); put(mound(), k.x - 13, k.y - 9); }
        else put(img, k.x - 8 + shake, k.y - 22 - (step ? 1 : 0));
        if (hurt) { oval(k.x + shake, k.y - 21, 6, 2, '#ffffff'); rect(k.x - 5 + shake, k.y - 13, 3, 2, '#ffffff'); if (k.id === 'tiedan') { rect(k.x - 5 + shake, k.y - 11 + (clock * 20) % 5, 1, 2, '#7ac0f0'); rect(k.x + 4 + shake, k.y - 11 + (clock * 20 + 2) % 5, 1, 2, '#7ac0f0'); } }
      }
      for (const b of g.balls) {
        const u = b.t / b.dur, x = G.lerp(b.x0, b.x1, u), y = G.lerp(b.y0, b.y1, u), z = 4 * 15 * u * (1 - u), r = Math.round(4 - 1.6 * u);
        oval(x, y + 3, r, 1, 'rgba(70,90,130,0.25)');
        oval(x, y - z, r + 1, r + 1, PAL.line); oval(x, y - z, r, r, '#ffffff'); rect(x, y - z + 1, r, r - 1, '#dbe6f4');
      }
      // 自家这边：鲁木匠一个劲往边上扔
      const me = j.throwT > 0 ? 1 : 0; j.throwT = Math.max(0, (j.throwT || 0) - dt);
      stand('ayu', 72, 101 - me * 2, 1, 'up', me ? 1 : 0);
      stand('lu', 104, 101 - (j.luT > 1.9 ? 2 : 0), 1, 'up', j.luT > 1.9 ? 2 : 0);
      if (g.cool <= 0 && !me) { oval(81, 87, 3, 3, PAL.line); oval(81, 87, 2, 2, '#ffffff'); }
      for (const x of [50, 62, 75, 88, 101, 114]) { oval(x, 101, 9, 5, PAL.line); } for (const x of [50, 62, 75, 88, 101, 114]) { oval(x, 102, 8, 5, '#ffffff'); rect(x - 5, 102, 11, 2, '#dfe9f6'); }
      if (j.phase === 'play' && !g.done) {
        if ((j.luT = (j.luT || 0) - dt) <= 0) { j.luT = 2.2; j.lu = { t: 0, x: 118 + Math.random() * 40, y: 30 + Math.random() * 40 }; }
        if ((j.backT = (j.backT == null ? 5 : j.backT) - dt) <= 0) { j.backT = 4 + Math.random() * 3; j.splat = { t: 0, x: 24 + Math.random() * 100, y: 26 + Math.random() * 44 }; sfx('thud'); }
      }
      if (j.lu && (j.lu.t += dt) < 0.8) { const u = j.lu.t / 0.8, y = G.lerp(86, j.lu.y, u) - 60 * u * (1 - u), x = G.lerp(110, j.lu.x, u); oval(x, y, 3, 3, PAL.line); oval(x, y, 2, 2, '#ffffff'); }
      if (j.splat && (j.splat.t += dt) < 1.5) { const s = j.splat, a = s.t < 0.9 ? 0.96 : 0.96 * (1 - (s.t - 0.9) / 0.6); alpha(Math.max(0, a), () => { oval(s.x, s.y, 13, 11, '#ffffff'); for (let i = 0; i < 9; i++) oval(s.x + Math.cos(i * 0.7) * 16, s.y + Math.sin(i * 0.7) * 13, 3 - (i % 2), 3 - (i % 2), '#ffffff'); rect(s.x - 5, s.y + 8, 3, 6 + s.t * 9, '#ffffff'); rect(s.x + 5, s.y + 6, 2, 4 + s.t * 7, '#ffffff'); oval(s.x + 3, s.y + 3, 7, 5, '#dfe9f6'); }); }
      const left = Math.max(0, 1 - g.t / SNOW.time);
      rect(44, 3, 62, 5, DARK); rect(45, 4, 60 * left, 3, left < 0.25 ? '#ff6a4a' : '#8fd05a');
    },
    tip: (g) => `<span class="pl-now">${job.phase === 'play' && !g.thrown ? '往他们前头扔' : `中了 ${g.score} 个`}</span>`,
    foot: (g) => `<div class="dp-bar"><i style="width:${Math.min(100, (g.score / SNOW.good) * 100)}%"></i><u style="left:${(SNOW.ok / SNOW.good) * 100}%"></u></div>`,
    sig: (g) => [g.score, !!g.thrown].join(),
    down(j, g, p) { if (p.x < -6 || p.x > W + 6 || p.y < -6 || p.y > H + 6) return; if (P.throw(g, p.x, p.y)) { sfx('throw'); j.throwT = 0.18; } },
    each(j, g) {
      for (const h of g.hits.splice(0)) {
        for (let i = 0; i < 6; i++) j.fx.spark(h.x, h.y - 2, 2, ['#ffffff', '#dbe6f4'], h.id ? 46 : 26, 16);
        if (h.id) { sfx('hit1'); j.pops.push({ x: h.x, y: h.y - 14, t: 0 }); say(h.id, OUCH[h.id][j.jokes++ % 3], 1.1); } else sfx('thud', 0.5);
      }
    },
    done: (g) => `<span>扔了 ${g.thrown} 个，中了 ${g.score} 个${g.score ? '。鲁木匠一个也没中，说是风歪' : ''}</span>`,
    hint(j, g) { const b = g.balls[g.balls.length - 1]; if (b && b.t < 0.25) finger(b.x1, b.y1, true); },
  };

  // ---------- 酿酒 ----------

  const urnArt = () => memo('urn', () => {
    const b = Px.brush(52, 52);
    for (let y = 8; y < 52; y++) { const t = (y - 28) / 24, half = y < 14 ? 13 + (y - 8) * 1.4 : 25 * Math.sqrt(Math.max(0, 1 - t * t * 0.72)); b.r(26 - half, y, half * 2, 1, '#8a5438').r(26 - half, y, half * 0.34, 1, '#a86c48').r(26 + half * 0.62, y, half * 0.38, 1, '#6d3f2c'); }
    b.r(12, 2, 28, 7, '#6d3f2c').r(12, 2, 28, 2, '#a86c48').ell(26, 3, 12, 2.4, '#2f1f20');
    b.r(15, 24, 22, 17, '#d9b98a').r(15, 24, 22, 1, '#f0d8ac').r(31, 24, 6, 17, '#c4a272');
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4 - i; k++) b.r(18 + i * 5, 27 + k * 3, 3, 2, '#7a5236');      // 坛身上的字，右边磨没了
    b.line(30, 25, 33, 30, '#b08a5c').line(33, 30, 31, 35, '#b08a5c').line(31, 35, 35, 40, '#b08a5c');
    return out(b);
  });
  const bicon = (id) => G.Icons.get('brew_' + id);
  const BREWV = {
    draw(j, g, dt) {
      back('brew');
      const fire = g.stage === 'fire' && j.phase !== 'done', x = 75, y = fire ? 24 : 38;
      stand('laozhou', 24, 98, 2);
      if (fire) {
        rect(43, 74, 64, 26, PAL.line); rect(44, 75, 62, 24, '#9a4f3a'); rect(44, 75, 62, 2, '#c8785a'); rect(56, 82, 38, 17, '#2b1a20');
        const p = 0.35 + g.v * 1.1;
        for (let k = -15; k <= 15; k += 5) { const h = Math.max(2, Math.round((6 + 3 * Math.sin(clock * 11 + k * 1.9) + 2 * Math.sin(clock * 17 + k)) * p)); rect(75 + k - 2, 98 - h, 5, h, PAL.fire[3]); rect(75 + k - 1, 98 - Math.round(h * 0.7), 3, Math.round(h * 0.7), PAL.fire[2]); rect(75 + k, 98 - Math.round(h * 0.4), 1, Math.round(h * 0.4), PAL.fire[0]); }
        alpha(0.10 + g.v * 0.18, () => rect(0, 0, W, H, '#ff8a2e'));
        if (Math.random() < 0.08 + g.v * 0.3) j.fx.puff(68 + Math.random() * 14, 24);
      } else { oval(x, 90, 28, 4, 'rgba(30,16,20,0.4)'); }
      put(urnArt(), x - 27, y - (j.bump > 0 ? 1 : 0));
      j.bump = Math.max(0, (j.bump || 0) - dt);
      if (j.phase === 'done' && g.grade) { oval(75, 40, 13, 3, PAL.line); oval(75, 39, 12, 3, '#c89a6a'); rect(63, 38, 25, 3, '#c89a6a'); rect(66, 43, 19, 2, '#c8402e'); }      // 封了泥，扎上红绳
      // 挑对的料落进坛子
      const last = g.put[g.put.length - 1];
      if (g.stage === 'pick' && last && g.rest > 0.1) { const u = 1 - (g.rest - 0.1) / 0.5; if (u < 0.92) put(bicon(last), 75 - 14, 2 + u * u * 30 - 14 * (1 - u), 2); }
      if (!fire) return;
      const gx = 126, y0 = 12, gh = 62, w = 11, at = (v) => y0 + (1 - G.clamp(v, 0, 1)) * gh, band = FIRE.band + 0.025 * g.ease;
      frame(gx, y0, w, gh); rect(gx, y0, w, gh, '#c8503a'); rect(gx, y0 + gh * 0.3, w, gh * 0.4, '#d8903a'); rect(gx, y0 + gh * 0.7, w, gh * 0.3, '#5a8ab0');
      const top = at(g.center + band), bot = at(g.center - band);
      rect(gx, top, w, bot - top, g.ok ? '#9be070' : GREEN); rect(gx, top, w, 1, '#e4ffd0'); rect(gx, bot - 1, w, 1, '#3f7e34');
      const vy = Math.round(at(g.v));
      rect(gx - 5, vy - 2, w + 10, 5, PAL.line); rect(gx - 4, vy - 1, w + 8, 3, g.ok ? '#ffffff' : '#ffd0b0');
    },
    tip(g) {
      if (g.stage === 'fire') return `<span class="pl-now">${G.UI.phrases('按住添火，松手压火，别出绿框')}</span>`;
      return `<b class="dp-torn">「${G.UI.phrases(g.clues[Math.min(2, g.i)].text)}」</b><span>坛底刻的字磨掉了一半。${['头', '第二', '第三'][Math.min(2, g.i)]}样是什么？</span>`;
    },
    foot(g) {
      if (g.stage === 'fire') return `<div class="dp-bar"><i style="width:${Math.min(100, g.frac * 100)}%"></i><u style="left:${FIRE.ok * 100}%"></u><u class="best" style="left:${FIRE.good * 100}%"></u></div>`;
      return `<div class="dp-cards goods">${g.baskets.map((id, i) => `<button class="act alt dp-good" data-a="pick" data-i="${i}" ${g.put.includes(id) ? 'disabled' : ''}>${G.Icons.img('brew_' + id, 'l')}<span>${P.BREW[id].name}</span></button>`).join('')}</div>`;
    },
    sig: (g) => [g.i, g.stage, g.put.length].join(),
    down(j, g) { P.press(g); }, up(j, g) { P.release(g); },
    picked(j, g, r, i) {
      if (r === 'ok') { sfx('bubble'); j.bump = 0.2; say('laozhou', ['嗯，是这个。', '对，闻着像。', '就是它。'][g.put.length - 1], 1.1); } else { sfx('hit0'); say('laozhou', ['闻着不像。', '这个……她没放过。', '再闻闻。'][j.jokes++ % 3], 1.4); wiggle(i, true); }
    },
    each(j, g, dt) {
      if (g.stage !== 'fire') return;
      if ((j.hiss = (j.hiss || 0) - dt) <= 0) { j.hiss = 0.55; sfx('sizzle', 0.3 + g.v * 0.7); }
      const bar = q('.dp-bar i'); if (bar) bar.style.width = Math.min(100, g.frac * 100) + '%';
      const bad = g.ok ? 0 : g.v > g.center ? 1 : -1;
      if (bad !== j.bad) { j.bad = bad; if (bad && g.fire > 1.5 && !(j.sayT > 0)) say('laozhou', bad > 0 ? '火大了。' : '要灭了。', 0.9); }
    },
    done: (g) => `<span>${g.put.map((id) => P.BREW[id].name).join('、')}${g.grade ? '，一样一把。' : '，可惜了。'}</span>`,
    rehearse(g) { if (g.stage === 'pick') { g.stage = 'fire'; g.put = g.clues.map((k) => k.id); } },
    hint(j, g) { finger(98, 88, g.hold); },
  };

  // ---------- 尝三碗 ----------

  const POT = {
    sanniang: { col: '#c8853a', on: (b) => { for (let i = 0; i < 46; i++) b.p(7 + h2(i, 1) * 42, 6 + h2(i, 2) * 9, i % 3 ? '#3a2a26' : '#7a5236'); } },
    lu: { col: '#e8cf9a', slope: true, on: (b) => { for (const [x, y] of [[14, 8], [26, 6], [37, 10], [22, 12]]) { b.r(x, y, 7, 4, '#fffaf0').r(x + 5, y + 1, 4, 2, '#f0e4cc').r(x, y, 7, 1, '#ffffff'); b.clear(-1, -1, 1, 1); } } },
    ajin: { col: '#e6f0ea', on: (b) => { b.ell(28, 9, 4, 3, '#f6e0c8').r(24, 6, 9, 2, '#4a3a4e').p(26, 9, '#4a3a4e').p(30, 9, '#4a3a4e').r(12, 8, 5, 1, '#ffffff').r(38, 11, 6, 1, '#ffffff'); } },
    doubao: { col: '#d8a45a', half: true, on: (b) => { for (const x of [10, 14, 18, 38, 42, 46]) b.r(x, 3, 3, 2, '#c89a7a'); } },
    erniu: { col: '#e0bc7a', on: (b) => { for (let i = 0; i < 10; i++) { const x = 13 + (i % 5) * 7.4, y = 7 + Math.floor(i / 5) * 5; b.ell(x, y, 2.8, 2.2, '#a86a44').p(x - 1, y - 1, '#d89a6a'); } } },
    qin: { col: '#f2dcb0', on: (b) => { let x = 16, y = 8; for (let i = 0; i < 40; i++) { const u = x + i * 0.62, v = y + 1 + Math.sin(i * 0.5) * 2.6; b.r(u, v + 1, 2, 1, '#cdb48c').r(u, v, 2, 1, '#ffffff'); } } },
    laozhou: { col: '#a8c4c0', on: (b) => { for (let i = 0; i < 22; i++) b.p(15 + h2(i, 5) * 26, 9 + h2(i, 6) * 5, i % 2 ? '#e8cf8a' : '#b8925a'); b.r(30, 6, 6, 1, '#e8f4f2'); } },
    laohe: { col: '#d8dca0', mat: true, on: (b) => { b.r(18, 8, 9, 2, '#7fae4a').r(30, 10, 8, 2, '#94c25c').r(19, 8, 7, 1, '#b4d880'); } },
    yunjie: { col: '#e8c078', on: (b) => { b.ell(20, 9, 3, 1.6, '#f6dca0').ell(33, 11, 4, 1.8, '#f6dca0').ell(29, 7, 2, 1, '#f6dca0'); } },
    xiaoman: { col: '#c87a3a', on: (b) => { b.ell(24, 9, 9, 4.4, '#e6b86a').ell(23, 8, 7, 3, '#f4d08c').p(20, 7, '#8a5a34').p(25, 8, '#8a5a34').p(22, 10, '#8a5a34'); for (let i = 0; i < 12; i++) b.p(34 + h2(i, 7) * 12, 6 + h2(i, 8) * 8, '#7a4a24'); } },
    azhou: { col: '#5f4634', on: (b) => { for (let i = 0; i < 24; i++) b.r(10 + h2(i, 9) * 36, 6 + h2(i, 10) * 8, 2, 1, i % 3 ? '#8fcf5a' : '#e8f4d0'); } },
  };
  /** 一碗汤，各人煮的各是各的样子。 */
  const soupArt = (id) => memo('soup:' + id, () => {
    const d = POT[id], b = Px.brush(56, 40);
    if (d.mat) { b.r(6, 34, 44, 4, '#a8c46a'); for (let x = 6; x < 50; x += 4) b.r(x, 34, 2, 2, '#c8dc92').r(x + 2, 36, 2, 2, '#8aa84e'); }
    for (let y = 8; y < 35; y++) { const half = 27 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 8) / 29, 2.4))); b.r(28 - half, y, half * 2, 1, '#f6eede').r(28 - half, y, half * 0.3, 1, '#ffffff').r(28 + half * 0.66, y, half * 0.34, 1, '#dccdb4'); }
    for (let x = 6; x < 50; x += 6) b.r(x, 17, 4, 2, '#5a86c8').p(x + 1, 20, '#5a86c8');
    b.r(18, 33, 20, 4, '#dccdb4').r(18, 36, 20, 1, '#b8a68a');
    b.ell(28, 9, 27, 8.6, '#fffaf0').ell(28, 9.6, 25, 7.4, C.dim(d.col, 0.28));
    if (d.half) b.ell(28, 11.6, 19, 4.6, d.col); else if (d.slope) { b.g.save(); b.g.translate(28, 9.6); b.g.rotate(0.07); b.ell(0, 0.6, 24, 6, d.col); b.g.restore(); } else b.ell(28, 9.8, 24, 6.6, d.col);
    d.on(b);
    return out(b);
  });
  const REVEAL = {
    sanniang: '谁嫌胡椒多了？', lu: '汤是平的，是碗歪。', ajin: '……尝出来了？', doubao: '我就尝了一口。一大口。', erniu: '十个，你吃了几个？', qin: '咩……它自己掉进去的。',
    laozhou: '船上就这个味。', laohe: '垫子送你，碗还我。', yunjie: '有葱的那碗，不是我的。', xiaoman: '馕泡软了才好吃。', azhou: '……就糊了一点。',
  };
  const TASTE = {
    quiet: true,
    draw(j, g) {
      back('taste');
      const b = g.bowls[g.i], shown = g.last >= 0 && g.rest > 0, k = Math.min(1, j.bowlT / 0.3);
      stand('tao', 22, 82, 2);
      stand('tiedan', 128, 77 + (shown || g.done ? 0 : Math.round(Math.sin(clock * 24) * 0.6)), 2);
      if (shown) { const u = Math.min(1, j.shown / 0.2); stand(b.who, 75, 100 - u * (who(b.who).small ? 34 : 29), 2); }
      back('long', 0, 70);
      g.bowls.forEach((v, i) => { if (i < g.i) { put(bowlArt('#fffaf0'), 8 + i * 17, 92); } else if (i > g.i) put(bowlArt(POT[v.who].col), 108 + (i - g.i) * 17 - 14, 92); });
      const y = 58 - (1 - k) * 20;
      oval(75, 94, 24, 3, 'rgba(50,26,16,0.35)');
      if (j.phase === 'done') return;
      alpha(k, () => put(soupArt(b.who), 46, y));
      if (Math.random() < 0.09) j.fx.puff(62 + Math.random() * 26, 62);
      if (!shown && j.bowlT > 0.9 && j.bowlT < 1.7) { const u = (j.bowlT - 0.9) / 0.8, sx = 96 + Math.sin(u * Math.PI) * -14, sy = 66 - u * 14; rect(sx, sy, 13, 2, '#8a5a3c'); oval(sx, sy + 1, 4, 2, PAL.line); oval(sx, sy + 1, 3, 1, POT[b.who].col); }
    },
    tip(g) { const k = P.COOKS[g.bowls[g.i].who]; return `<b>${G.UI.phrases(k.look)}</b><b class="dp-sip">${G.UI.phrases(k.sip)}</b>`; },
    foot(g) {
      const b = g.bowls[g.i], shown = g.last >= 0;
      return `<div class="dp-who">${b.options.map((id, i) => `<button class="act alt${shown ? (id === b.who ? ' right' : i === g.last ? ' wrong' : ' off') : ''}" data-a="pick" data-i="${i}" ${shown ? 'disabled' : ''}><img class="px" src="${faceUrl(id)}" alt="" draggable="false"><span>${nameOf(id)}<small>${P.COOKS[id].way}</small></span></button>`).join('')}</div>`;
    },
    sig: (g) => [g.i, g.last].join(),
    fresh: (j, g) => { if (j.bowl !== g.i) { j.bowl = g.i; j.bowlT = 0; } },
    picked(j, g, r) { const b = g.bowls[g.i].who; j.shown = 0; sfx(r === 'ok' ? 'hit2' : 'hit0'); say(b, REVEAL[b], r === 'ok' ? 1 : 1.6); if (r === 'ok') j.fx.spark(75, 60, 16, ['#fff6c8', GOLD, '#ff9a3c'], 56, 30); },
    done: (g) => `<span>${g.bowls.map((b, i) => `${nameOf(b.who)}${g.marks[i] ? '' : '（没猜着）'}`).join('、')}</span>`,
  };
  const faceUrl = (id) => memo('face:' + id, () => { const img = who(id).bust.down[0], b = Px.make(16, 16); b.getContext('2d').drawImage(img, 0, 1, 16, 16, 0, 0, 16, 16); return b.toDataURL(); });

  const VIEW = { couplet: COUPLET, egg: EGGV, critic: CRITIC, scale: SCALEV, snow: SNOWV, brew: BREWV, taste: TASTE };

  // ---------- 窗口里的字和按钮 ----------

  const busy = () => !!job && job.phase === 'play' && !job.quit;
  function show() {
    const j = job, d = P.GAMES[j.id], v = VIEW[j.id], g = j.g, tip = q('.wok-tip'), foot = q('.wok-foot'), grade = q('.wok-grade');
    j.root.className = `wok playing dp k-${j.id} at-${j.phase}${j.phase === 'play' && g.stage ? ' s-' + g.stage : ''}${v.quiet ? ' quiet' : ''}`;
    grade.textContent = ''; grade.className = 'wok-grade';
    if (j.phase === 'intro') {
      tip.innerHTML = `<b>${G.UI.phrases(d.how)}</b>`;
      foot.innerHTML = '<button class="act go" data-a="go">开始</button>';
    } else if (j.phase === 'play') { tip.innerHTML = v.tip(g); foot.innerHTML = v.foot(g); }
    else {
      grade.className = 'wok-grade g' + g.grade;
      grade.textContent = ['没成', '成了', '漂亮！'][g.grade];
      tip.innerHTML = `<b>${G.UI.phrases(d.win[g.grade])}</b>${v.done(g)}`;
      foot.innerHTML = g.grade ? '<button class="act alt" data-a="go">再玩一次</button><button class="act go" data-a="close">好了</button>'
        : `<button class="act alt" data-a="close">${j.arg.best ? '好了' : '先不玩了'}</button><button class="act go" data-a="go">再来一局</button>`;
    }
    q('.dp-over').innerHTML = v.over ? v.over(g) : '';
    j.sig = v.sig(g);
  }
  /** 局里变了才改字。 */
  function sync() {
    const j = job, v = VIEW[j.id], g = j.g, sig = v.sig(g);
    if (sig === j.sig) return;
    j.sig = sig;
    j.root.className = `wok playing dp k-${j.id} at-${j.phase}${g.stage ? ' s-' + g.stage : ''}${v.quiet ? ' quiet' : ''}`;
    q('.wok-tip').innerHTML = v.tip(g);
    q('.wok-foot').innerHTML = v.foot(g);
    if (v.over) q('.dp-over').innerHTML = v.over(g);
  }

  const blank = () => ({ jokes: Math.floor(Math.random() * 3), hop: 0, hopper: '', ink: 0, pops: [], drag: null, gone: null, lost: 0, eat: 0, splat: null, lu: null, luT: 1.4, backT: null, throwT: 0, bowl: -1, bowlT: 0, shown: 0, bad: 0, doneT: 0, kgT: 0, sayT: 0, wait: 0 });
  function begin() {
    const j = job;
    Object.assign(j, blank(), { g: P.start(j.id, Object.assign({}, j.arg.opts, { ease: j.ease })), phase: 'play' });
    hush();
    show();
  }
  const hush = () => { job.sayT = 0; q('.dp-say').className = 'dp-say'; };
  function finish() {
    const j = job, g = j.g;
    j.phase = 'done'; j.doneT = 0; j.drag = null;
    if (g.grade) { if (!j.arg.best || g.grade > j.arg.best.grade) j.arg.best = { grade: g.grade, score: g.score }; j.ease = 0; } else j.ease++;
    P.settle(G.state, g);
    hush();
    sfx(['burnt', 'good', 'perfect'][g.grade]);
    if (g.grade) j.fx.spark(75, 44, g.grade === 2 ? 34 : 14, g.grade === 2 ? ['#fff6c8', GOLD, '#ff9a3c'] : ['#fff6c8', '#c8f0a0'], g.grade === 2 ? 90 : 50, 40);
    show();
  }

  // ---------- 手指 ----------

  const spot = (e) => { const r = job.cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  /** 点了第几样：先问规则，再看各样怎么应。 */
  function pick(i) {
    const j = job;
    if (!busy() || j.g.done) return;
    const was = j.g.stage, r = P.pick(j.g, i);
    if (r) VIEW[j.id].picked(j, j.g, r, i, was);
    sync();
    if (r && r !== 'ok') wiggle(i, j.id === 'couplet' || j.id === 'brew');
  }
  function down(e) {
    if (!job) return;
    if (e.target.closest('.x')) { job.quit = true; return; }
    const v = VIEW[job.id];
    if (e.button || job.phase !== 'play' || job.g.done || !v.down || (e.target.closest('button') && job.id !== 'egg')) return;
    v.down(job, job.g, spot(e), e);
  }
  function move(e) { const v = job && VIEW[job.id]; if (v && v.move && job.phase === 'play') v.move(job, job.g, spot(e), e); }
  function up(e) { const v = job && VIEW[job.id]; if (v && v.up && job.phase === 'play') v.up(job, job.g, e); }

  G.Panels.define('dayplay', {
    title: (arg) => P.GAMES[arg.game].name,
    sub: '玩的时候钟停着',
    dialog: true,
    cls: 'wok-sheet play-sheet dp-sheet',
    locked: busy,
    render: () => `<div class="wok playing dp">
      <div class="wok-view"><canvas width="${W}" height="${H}"></canvas><div class="dp-over"></div><div class="dp-say" aria-live="polite"></div><div class="pl-demo">看人玩一把</div><div class="wok-grade" aria-live="polite"></div></div>
      <div class="wok-side"><div class="wok-tip"></div><div class="wok-foot"></div></div></div>`,
    onOpen: (body, arg) => {
      const root = body.querySelector('.wok'), cv = root.querySelector('canvas'), sheet = body.parentElement;
      job = Object.assign({ id: arg.game, arg, phase: 'intro', root, cv, fx: G.Arcade.sparks(rect), g: P.start(arg.game, arg.opts), quit: false, ease: 0 }, blank());
      if (VIEW[job.id].rehearse) VIEW[job.id].rehearse(job.g);
      c = cv.getContext('2d');
      c.imageSmoothingEnabled = false;
      fit();
      show();
      sheet.addEventListener('pointerdown', down);
      sheet.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    },
    onClose: (arg) => {
      job = null;
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (arg.done) arg.done(arg.best || { grade: 0, score: 0 });
    },
    on: (a, d) => {
      const j = job;
      if (!j || (j.phase === 'done' && j.doneT < 0.45)) return;                 // 手还没停下来，先不认
      if (a === 'close') G.Panels.close();
      else if (a === 'go' && j.phase !== 'play') begin();
      else if (a === 'pick') pick(+d.i);
    },
  });
  P.open = (game, opts, done) => G.Panels.open('dayplay', { game, opts: opts || {}, done, best: null });

  // ---------- 每帧 ----------

  function step(dt) {
    const j = job, v = VIEW[j.id];
    j.bowlT += dt; j.shown += dt; j.hop = Math.max(0, j.hop - dt);
    if (j.sayT > 0 && (j.sayT -= dt) <= 0) q('.dp-say').className = 'dp-say';
    if (j.kgT > 0 && (j.kgT -= dt) <= 0) q('.dp-over').innerHTML = '';
    if (j.phase === 'intro' && !v.quiet) {                                      // 示范：自己跟自己玩一把
      if (j.g.done && (j.wait += dt) > 0.8) { Object.assign(j, blank()); j.g = P.start(j.id, j.arg.opts); if (v.rehearse) v.rehearse(j.g); }
      P.auto(j.g, dt); P.tick(j.g, dt);
      if (j.g.hits) j.g.hits.length = 0;
    } else if (j.phase === 'play') {
      const g = j.g, n = g.marks.length;
      if (g.done) { if ((j.doneT += dt) > 0.4) finish(); }
      else {
        for (let left = dt; left > 0 && !g.done; left -= 1 / 60) P.tick(g, Math.min(left, 1 / 60));
        if (v.scored) for (let i = n; i < g.marks.length; i++) v.scored(j, g, g.marks[i]);
        if (v.each) v.each(j, g, dt);
        if (v.fresh) v.fresh(j, g);
        sync();
      }
      if (!job) return;
    } else j.doneT += dt;
    v.draw(j, j.g, dt);
    if (j.phase === 'intro' && v.hint) v.hint(j, j.g);
    j.fx.draw(dt);
    for (const p of j.pops) { p.t += dt; if (p.t < 0.9) number('+1', p.x - 4, p.y - p.t * 14, GOLD); }
    j.pops = j.pops.filter((p) => p.t < 0.9);
  }
  /** 每帧调用（小窗开着、世界停着的时候也要走）。 */
  P.update = (dt) => { clock += dt; if (job) step(Math.min(dt, 0.1)); };
  /** 正开着的小窗（测试用）。 */
  P.current = () => job;

  function fit() {
    if (!job) return;
    G.Arcade.fit(job.cv, true);
    job.root.style.setProperty('--k', parseFloat(job.cv.style.width) / W + 'px');      // 画面上的一格是几个像素：叠在上头的字照着它放大
  }

  const DRAWN = {
    brew_sticky: (b) => b.ell(7, 7, 5, 3.4, '#ffffff').r(1, 7, 12, 6, '#b8804a').r(1, 7, 12, 1, '#e0b078').r(3, 9, 8, 1, '#98683a').p(5, 5, '#ddd2bc').p(8, 4, '#ddd2bc').p(9, 6, '#ddd2bc').p(4, 6, '#ddd2bc'),
    brew_millet: (b) => b.ell(7, 7, 5, 3.4, '#f7cf4a').r(1, 7, 12, 6, '#b8804a').r(1, 7, 12, 1, '#e0b078').r(3, 9, 8, 1, '#98683a').p(5, 5, '#fff0a0').p(8, 4, '#fff0a0').p(9, 6, '#d8a02a').p(4, 6, '#d8a02a'),
    brew_sorghum: (b) => { b.line(7, 13, 7, 6, '#6fae4c').line(8, 13, 11, 9, '#8fce62').line(6, 13, 3, 10, '#8fce62'); for (let i = 0; i < 15; i++) b.ell(4.5 + (i % 3) * 2.4, 2 + Math.floor(i / 3) * 1.8, 1.3, 1.1, i % 2 ? '#b03c2c' : '#d8604a'); },
    brew_persimmon: (b) => b.ell(7, 8, 6, 5, '#f08a2e').ell(5, 7, 2.4, 2, '#ffb868').ell(7, 12, 4, 1.2, '#d06a1e').r(3, 3, 8, 2, '#6f9a44').r(6, 1, 2, 3, '#7a5236').p(2, 5, '#6f9a44').p(11, 5, '#6f9a44'),
    brew_plum: (b) => b.ell(5, 9, 4, 4, '#9ccf4a').ell(10, 8, 3.6, 3.8, '#84bb3c').ell(3.8, 7.6, 1.3, 1.4, '#d4f08a').ell(9, 6.6, 1, 1.2, '#c8e87c').line(5, 5, 8, 1, '#7a5236').line(10, 4, 8, 1, '#7a5236').ell(11, 2, 2.4, 1.2, '#5f9a44'),
    brew_jujube: (b) => b.ell(4.5, 8, 3.4, 4.6, '#b03428').ell(9.8, 9, 3.2, 4.2, '#94281f').line(3, 6, 4, 10, '#7a1f1a').line(6, 6, 5, 11, '#d8604a').line(9, 7, 9, 11, '#6d1b17').line(11, 7, 11, 11, '#c04a3a').r(4, 3, 1, 1, '#e8c890').r(9, 4, 1, 1, '#e8c890'),
    brew_osmanthus: (b) => { b.line(1, 12, 12, 3, '#7a5236').line(2, 12, 12, 4, '#7a5236').ell(4, 5, 3, 1.6, '#5f9a44').ell(11, 9, 2.8, 1.6, '#6fae4c'); for (const [x, y] of [[6, 7], [8, 5], [9, 7], [5, 9], [7, 9], [11, 4], [4, 11]]) b.r(x, y, 2, 2, '#ffc83a').p(x, y, '#fff0a0'); },
    brew_wintersweet: (b) => { b.line(1, 13, 7, 6, '#5f4436').line(2, 13, 8, 6, '#5f4436').line(7, 6, 12, 2, '#5f4436').line(6, 8, 12, 9, '#5f4436'); for (const [x, y] of [[4, 4], [9, 3], [11, 8], [5, 10]]) b.ell(x, y, 2.6, 2.4, '#f6dc4e').ell(x, y, 1, 1, '#a8402e').p(x - 1, y - 2, '#fff6b0'); },
    brew_mum: (b) => { for (let i = 0; i < 12; i++) { const a = i * TAU / 12; b.ell(7 + Math.cos(a) * 4.4, 7 + Math.sin(a) * 4.4, 1.7, 1.7, i % 2 ? '#ffd94a' : '#f4bc2e'); } b.ell(7, 7, 3.4, 3.4, '#ffe67a').ell(7, 7, 1.7, 1.7, '#e89a24'); },
  };
  // 三十天里横幅上用的几样
  const SIGNS = {
    noodle: (b) => b.line(9, 0, 6, 6, '#8a5a34').line(12, 0, 8, 6, '#a8703f').ell(7, 6, 6, 2.6, '#ffe9b0').r(2, 5, 9, 1, '#f2c86a').r(3, 7, 9, 1, '#f2c86a').ell(4.4, 5.2, 2.2, 1.6, '#ffffff').ell(4.4, 5.2, 1.1, 0.9, '#ffb43a').r(9, 5, 3, 1, '#6fae4c').p(10, 4, '#8fce62')
      .r(0, 7, 14, 2, '#b8453a').r(1, 7, 12, 1, '#e8806a').r(1, 9, 12, 2, '#a03a30').r(3, 11, 8, 1, '#8a2f28').r(4, 12, 6, 2, '#b8453a').r(3, 9, 2, 1, '#ffd98a').r(9, 9, 2, 1, '#ffd98a'),
    shovel: (b) => b.line(11, 2, 5, 8, '#b8804a').line(12, 2, 6, 8, '#8a5a34').line(9, 0, 13, 4, '#e0b078').ell(4, 10, 3.8, 3.8, '#9aa6b8').ell(3.2, 9.4, 2, 2.2, '#dfe8f2').line(6, 8, 2, 12, '#7a8496').ell(3, 12, 3, 1.6, '#ffffff'),
    bell: (b) => b.r(5, 0, 4, 1, '#e2483a').r(6, 0, 2, 3, '#e2483a').ell(7, 5.4, 4.2, 3.8, '#f2c84a').r(3, 5, 8, 5, '#f2c84a').r(4, 4, 2, 6, '#fff0a0').r(10, 5, 1, 5, '#c98a24').r(1, 10, 12, 2, '#d89a2a').r(2, 10, 4, 1, '#fff0a0').ell(7, 13, 1.8, 1.2, '#8a5a34'),
    couplet: (b) => { b.r(5, 4, 4, 10, '#8a5a34').r(5, 4, 1, 10, '#b8804a').p(8, 9, '#f2c84a').r(4, 0, 6, 3, '#e2483a').r(0, 2, 4, 12, '#e2483a').r(10, 2, 4, 12, '#e2483a').r(0, 2, 4, 1, '#ff8a6a').r(10, 2, 4, 1, '#ff8a6a').r(5, 1, 1, 1, '#f2c84a').r(7, 1, 2, 1, '#f2c84a'); for (const y of [4, 7, 10]) b.r(1, y, 2, 2, '#4a1f2a').r(11, y, 2, 2, '#4a1f2a').p(2, y, '#e2483a').p(11, y + 1, '#e2483a'); },
    scale: (b) => b.r(6, 0, 2, 3, '#8a5a34').r(0, 3, 14, 2, '#b8804a').r(0, 3, 14, 1, '#e8bc80').p(4, 4, '#5b3a22').p(6, 4, '#5b3a22').p(8, 4, '#5b3a22').line(3, 5, 0, 9, '#e8d8b0').line(3, 5, 6, 9, '#e8d8b0').r(0, 9, 7, 4, '#d8a45c').r(0, 9, 7, 1, '#f6d69a').r(1, 11, 5, 1, '#a8703f').r(11, 5, 1, 3, '#e8d8b0').ell(11.4, 10, 2.5, 2.9, '#5b5b6a').ell(10.6, 9.2, 0.9, 1.3, '#9a9aac'),
    ladle: (b) => b.line(12, 0, 8, 7, '#e0b078').line(13, 0, 9, 7, '#8a5a34').r(11, 0, 3, 1, '#b8804a').ell(5.4, 9.4, 5, 3.9, '#aab0c0').r(0, 7, 11, 1, '#eef2f8').ell(5.4, 8.6, 4, 1.4, '#e8a04a').ell(4, 8.3, 1.4, 0.6, '#ffd890').r(3, 12, 6, 1, '#7a8496').p(7, 8, '#6fae4c'),
  };
  for (const id of Object.keys(DRAWN)) G.Icons.define(id, DRAWN[id]);
  for (const id of Object.keys(SIGNS)) if (!G.Icons.has(id)) G.Icons.define(id, SIGNS[id]);

  P.init = () => {
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', () => setTimeout(fit, 250));
    window.addEventListener('keydown', (e) => {
      if (!busy() || job.g.done) return;
      const v = VIEW[job.id], g = job.g, n = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 }[e.key];
      if (/^[1-6]$/.test(e.key)) pick(e.key - 1);
      else if (n && job.id === 'egg') { if (!e.repeat && P.push(g, n)) sfx('tap'); }
      else if (n && v.key) v.key(g, n);
      else if (e.key === ' ' && job.id === 'brew') P.press(g);
      else return;
      e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { if (e.key === ' ' && busy()) P.release(job.g); });
    window.addEventListener('blur', () => { if (busy()) { P.release(job.g); job.drag = null; } });
  };
})(globalThis.G = globalThis.G || {});
