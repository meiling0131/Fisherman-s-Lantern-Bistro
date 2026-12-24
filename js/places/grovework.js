// 竹溪的两样手上活：茶寮门口那口锅里炒茶，蜂场里割蜜；还有茶、笋、竹荪、蜂各看什么天。不依赖 DOM。
// 登记和地图在 places/grove.js，两块面板在 ui/grove.js。
// 记在 towns.grove.bag 里：grovebud 篓子里几把鲜叶, fry 炒过几锅, fine 炒得好的几锅, honey 割过几格蜜
(function (G) {
  'use strict';

  const TOWN = 'grove', me = (s) => s.towns[TOWN], { did, mark } = G.Outing;

  // ---------- 看天 ----------
  const W = (G.GroveSky = {});
  W.raining = (s) => s.daily.weather === '小雨';
  /** 昨天下过雨没有。 */
  W.rained = (s) => { const q = { day: s.day - 1, tale: s.tale, daily: { weather: G.newDaily(s.day - 1).weather } }; G.Year.clear(q); return W.raining(q); };
  /** 今天是下过雨、又放晴了的那天。 */
  W.after = (s) => W.rained(s) && !W.raining(s);
  W.snowy = (s) => G.Year.look(s) === 'snow';

  // ---------- 炒茶 ----------
  // 一口锅两段火。旺火：叶子一趴下就粘锅，手要快，抖得它跳起来，水汽才散；水汽散了，撤柴。小火：手要慢，压着推过去，叶子才成形；一急就碎。
  // 没有时候管着：手一停，火也等她。手法不对的时候才慢慢糊。一趟是 { stage 0 旺火 1 小火, wet 水汽还剩几成, shape 成形几成, burn 糊了几成, v 手有多快, auto 青姑替着看火, done }，不进存档
  const F = (G.TeaFry = {});
  F.NEED = 3;                          // 一锅几把鲜叶
  F.TINS = { fine: 3, ok: 2, burnt: 1 };      // 炒得好、一般、糊了，各得几罐
  F.TIP = 18;                          // 糊了的那锅，有人掏钱喝
  F.DRY = 0.35;                        // 水汽剩这么多，就撤柴
  const QUICK = 150, LAZY = 80;        // 旺火上，手这么快（锅里的像素/秒）才抖得起来，慢过这个就趴下了
  const SLOW = [14, 118], HASTY = 190; // 小火上，快慢在这两个数中间才压得住，快过那个就碎
  const TOSS = 0.12, PRESS = 0.15, SPOIL = 0.1;      // 一秒散掉几成水汽、压成几成形、弄糊几成
  const FEEL = 0.12;                   // 手的快慢，摊在这么久里看（秒）
  F.GOOD = 0.14; F.BAD = 0.55;         // 糊得比这个少是炒得好，比这个多就是糊了
  const HELP = 0.3;                    // 青姑替着看火：不好不坏

  F.start = () => ({ stage: 0, wet: 1, shape: 0, burn: 0, v: 0, t: 0, auto: false, done: false });
  /** 这一下手法怎么样：good 对了 | lazy 旺火上慢了 | hasty 小火上急了 | '' 不好不坏。 */
  F.touch = (r) => (r.stage ? (r.v > HASTY ? 'hasty' : r.v > SLOW[0] && r.v < SLOW[1] ? 'good' : '') : r.v > QUICK ? 'good' : r.v < LAZY ? 'lazy' : '');
  function turn(r) {
    if (!r.stage && r.wet <= F.DRY) { r.stage = 1; r.v = 0; } else if (r.stage && r.shape >= 1) { r.shape = 1; r.done = true; }
  }
  /** 手在锅里按着，这一帧划了 d 个像素，用了 dt 秒。 */
  F.rub = (r, d, dt) => {
    if (r.done) return;
    r.t += dt;
    r.v += (d / dt - r.v) * (r.v ? Math.min(1, dt / FEEL) : 1);
    const how = F.touch(r);
    if (how === 'good') { if (r.stage) r.shape += PRESS * dt; else r.wet -= TOSS * dt; } else if (how) r.burn = Math.min(1, r.burn + SPOIL * dt);
    turn(r);
  };
  /** 手离了锅：火也等着，什么都不变。 */
  F.rest = (r) => { r.v = 0; };
  /** 「慢慢炒」：她把着手，一段一段自己走完。 */
  F.drift = (r, dt) => {
    if (r.done) return;
    r.t += dt; r.v = r.stage ? 60 : 240;
    if (r.stage) r.shape += 2 * PRESS * dt; else r.wet -= 2 * TOSS * dt;
    r.burn = Math.max(r.burn, HELP);
    turn(r);
  };
  const grade = (burn) => (burn < F.GOOD ? 'fine' : burn < F.BAD ? 'ok' : 'burnt');
  F.how = (r) => grade(r.burn);
  F.buds = (s) => me(s).bag.grovebud || 0;
  F.ready = (s) => F.buds(s) >= F.NEED;
  /** 起锅：burn 糊了几成。鲜叶这时候才用掉，半路走开不少一片。返回 { how, n 几罐 }；叶子不够是 null。 */
  F.finish = (s, burn) => {
    if (!F.ready(s)) return null;
    const { bag } = me(s), how = grade(burn), p = G.player;
    bag.grovebud -= F.NEED;
    bag.fry = (bag.fry || 0) + 1;
    if (how === 'fine') bag.fine = (bag.fine || 0) + 1;
    const got = G.Outing.earn(s, Object.assign({ grovetea: F.TINS[how] }, how === 'burnt' ? { coins: F.TIP } : {}), { x: p.x, y: p.y });
    G.bus.emit('tea:done', { how, n: got[0].n, first: bag.fry === 1 });
    return { how, n: got[0].n };
  };

  // ---------- 蜂场 ----------
  // 走得急，蜂就惊起来围着人转；站着别动，一会儿自己散了，箱子才开得了。开了箱：封了盖的才熟，没封的还稀；养蜂人摆摆手的那一格不动；割几格就盖上，剩下的留给它们
  const TILE = G.TILE, B = (G.Bees = { stir: 0, want: false });
  B.AT = [46, 39];                     // 今天开的那只箱子（格），地图上摆在这儿
  B.CELLS = 8;                         // 一张巢脾上几格
  B.MOST = 3; const COLD = 1;          // 一天割几格；冬天只许割一格
  const CAPPED = 5;                    // 封了盖的几格，当中一格是他摆手的
  const NEAR = 96, HUSH = 36;          // 离多近会惊着它们（像素），走多快以下不要紧（像素/秒）
  const ROUSE = 1.1, SETTLE = 0.42;    // 一秒惊起来几成、散掉几成
  const CALM = 0.3, LOUD = 0.6;        // 惊到几成以下开得了箱；几成以上嗡起来
  const BY = 40;                       // 等着开箱的人，走开这么远就不等了（像素）
  let from = null, loud = false;

  const px = () => ({ x: (B.AT[0] + 1) * TILE, y: B.AT[1] * TILE + 8 });
  B.reset = () => { B.stir = 0; B.want = loud = false; from = null; };
  /** 蜂出没出门：下雨、天黑、下雪的日子都在箱子里。 */
  B.out = (s) => !W.raining(s) && !W.snowy(s) && s.clock >= 6 && s.clock < 18.5;
  B.calm = () => B.stir < CALM;
  B.most = (s) => (W.snowy(s) ? COLD : B.MOST);
  const taken = (s) => [...Array(B.CELLS).keys()].filter((i) => did(s, 'comb', i)).length;
  B.left = (s) => Math.max(0, B.most(s) - taken(s));
  /** 今天这张巢脾：[{ cap 封了盖, keep 他摆手的, cut 割过了 }]，上下两排。 */
  B.frame = (s) => {
    const order = [...Array(B.CELLS).keys()].sort((a, b) => G.hash2(a * 7 + s.day, 31) - G.hash2(b * 7 + s.day, 31));
    return order.map((_, i) => ({ cap: order.indexOf(i) < CAPPED, keep: order[0] === i, cut: did(s, 'comb', i) }));
  };
  /** 下刀：honey 割下来了 | thin 还稀着 | keep 他摆手 | gone 割过了 | enough 今天够了。 */
  B.cut = (s, i) => {
    const c = B.frame(s)[i];
    if (c.cut) return 'gone';
    if (!B.left(s)) return 'enough';
    if (c.keep) return 'keep';
    if (!c.cap) return 'thin';
    mark(s, 'comb', i);
    me(s).bag.honey = (me(s).bag.honey || 0) + 1;
    G.Outing.earn(s, { grovehoney: 1 }, px());
    return 'honey';
  };
  B.tick = (dt, s) => {
    const p = G.player, at = px(), v = from ? G.dist(p.x, p.y, from.x, from.y) / dt : 0, near = G.dist(p.x, p.y, at.x, at.y);
    from = { x: p.x, y: p.y };
    B.stir = B.out(s) && near < NEAR && v > HUSH ? Math.min(1, B.stir + ROUSE * dt * Math.min(1, v / 70)) : Math.max(0, B.stir - SETTLE * dt);
    if (!loud && B.stir > LOUD) { loud = true; G.bus.emit('bees:stir', { x: p.x, y: p.y }); }
    if (loud && B.calm()) { loud = false; G.bus.emit('bees:calm', at); }
    if (!B.want) return;
    if (near > BY + 16) B.want = false; else if (B.calm()) { B.want = false; G.bus.emit('ui:open', { panel: 'grovehive' }); }
  };
  /** 明天下不下雨（雪也算）：蜂知道，飞得低。 */
  B.rain = (s) => { const { sky } = G.Year.next(s); return sky === '小雨' || sky === '飘雪'; };
  const SPOTS = { grovebud: '茶山', groveshoot: '竹林', grovenet: '竹林' };
  /** 蜂往哪边飞：那边还有没采完的 { name, x, y }；都采完了是 null。 */
  B.toward = () => {
    const o = G.map && ['grovebud', 'grovenet', 'groveshoot'].map((it) => G.map.objects.find((q) => q.item === it || (it === 'groveshoot' && q.act === 'dig'))).find(Boolean);
    return o ? { name: SPOTS[o.item || 'groveshoot'], x: o.x * TILE + 8, y: o.y * TILE + 8 } : null;
  };
  /** 他不说话，点点头；蜂怎么飞，就是他的话。 */
  B.says = (s) => {
    if (!s || !s.towns[TOWN]) return ['（他点点头。）', '（他看着蜂，蜂看着花。）'];
    if (W.snowy(s)) return ['（他点点头，拍拍裹着稻草的箱子。）', '（贴着箱子听，里头嗡嗡的，挤成一团。）'];
    if (W.raining(s)) return ['（他点点头。雨打在箱盖上，里头嗡嗡的。）', '（他把箱盖上的石头，又挪正了一点。）'];
    if (!B.out(s)) return ['（他指指箱子，又把指头竖在嘴边。）', '（蜂都睡了。他还坐着。）'];
    const to = B.toward();
    return [`（他点点头。${B.rain(s) ? '蜂贴着草尖飞，回得急——明天有雨。' : '蜂飞得高，一圈一圈的——明天是晴天。'}）`,
      to ? `（他抬抬下巴。蜂一串一串，都往${to.name}那边去了。）` : '（他抬抬下巴。蜂在头顶上转圈，四处的花都看遍了。）', '（他点点头。有一只蜂也点了点头。）'];
  };
})(globalThis.G = globalThis.G || {});
