// 节日：八个节各有一样玩法，在节庆台上玩。玩一次就学会当天的节日菜，一天拿一次奖；玩的时候钟停着，不耽误开店。
// 只管规则：g 是玩着的那一局，画面在 fair.js。镇子哪天打扮成什么样也在这儿定。不依赖 DOM。
// state.fests = { 节: 玩过几次 }，state.daily.fest = { id 今天玩过的节, grade 成绩, show 备好的烟花, shot 放了几支 }，state.wish 河灯上许的愿
(function (G) {
  'use strict';

  const F = (G.Fest = {});
  // play 是玩法叫什么，how 是怎么玩，kind 是哪种手法，win 是三档成绩各怎么说
  G.FESTS = {
    solstice: { name: '冬至', play: '包饺子', kind: 'crimp', how: '手指沿着饺子边走，到褶子时点一下', win: ['破了两个，下锅成了面片汤', '样子还行，煮不破', '个个像元宝'] },
    eve: { name: '除夕', play: '放烟花', kind: 'rocket', how: '挑三支，按住点火，火星烧到金线时松手', win: ['有一支没飞高，也算热闹', '海面都照亮了', '全村人都出来看了'] },
    newyear: { name: '新年', play: '拜年', kind: 'pick', how: '六位街坊各封了一个红包，挑三个拆', win: ['新年好', '新年好', '新年好'] },
    lantern: { name: '元宵', play: '猜灯谜', kind: 'riddle', how: '灯上三道谜，一道三个谜底，挑一个', win: ['灯谜难，灯好看', '猜中一大半', '三道全中，满街叫好'] },
    qingming: { name: '清明', play: '放风筝', kind: 'kite', how: '按住放线，松手收线，让风筝待在风里', win: ['挂到树上了，明年再来', '飞得挺稳', '飞得最高的就是你这只'] },
    dragon: { name: '端午', play: '赛龙舟', kind: 'drum', how: '鼓点滑到圈里时点一下，划得越齐越快', win: ['落在后头，不过划得开心', '差半条船', '头一个撞线'] },
    seven: { name: '七夕', play: '放河灯', kind: 'wish', how: '写一个愿望放进河里，明天就应验', win: ['灯漂远了', '灯漂远了', '灯漂远了'] },
    moon: { name: '中秋', play: '做月饼', kind: 'press', how: '按住压模子，力气到金线时松手，一共三块', win: ['花纹糊了，味道没差', '花纹挺清楚', '块块都像印章'] },
  };
  /** 烟花有哪几种。 */
  F.ROCKETS = { peony: '牡丹', fish: '锦鲤', willow: '金柳', star: '满天星', ring: '同心圆' };
  /** 河灯上能许的愿：明天怎么应验。 */
  F.WISHES = [
    { id: 'coin', name: '生意兴隆', desc: '明天菜价多一成半', icon: 'coin' },
    { id: 'fish', name: '年年有鱼', desc: '明天鱼笼是满的，多来一趟鱼汛', icon: 'carp' },
    { id: 'crowd', name: '高朋满座', desc: '明天客人多三成', icon: 'people' },
  ];
  const PRICE = 0.15, CROWD = 1.3;         // 愿望应验：菜价、客人各多几成
  const SHOW = 1.5;                        // 看过烟花，小费几倍
  const DARK = 20;                         // 晚上八点放烟花
  const GAP = [2.5, 4];                    // 开场等几秒，两支之间隔几秒
  const COINS = [0.03, 0.05, 0.08];        // 奖金是当天收入目标的几成，按成绩
  const GIFT = [0.006, 0.01, 0.015, 0.02, 0.03, 0.045];      // 六个红包各是几成
  const PLATES = [2, 4, 6];                // 做好的节日菜几份，按成绩

  const idOf = (f) => (f && G.FESTS[f.id] ? f.id : '');
  /** 今天有玩的节；平常日子是空串。 */
  F.today = (s) => idOf(G.Year.fest(s));
  /** 明天有玩的节。 */
  F.next = (s) => idOf(G.Year.fest(s, s.day + 1));
  /** 节庆台：'day' 今天能玩 | 'eve' 明天的节，先搭起来 | '' 没有。 */
  F.stall = (s) => (F.today(s) ? 'day' : F.next(s) ? 'eve' : '');
  /** 镇子现在照哪个节打扮：先看今天，再看明天，再看昨天。 */
  F.dress = (s) => F.today(s) || F.next(s) || (s.day > 1 ? idOf(G.Year.fest(s, s.day - 1)) : '');
  /** 这个节学会哪道菜；没有返回空串。清明的青团本来就是春天的时令菜。 */
  F.dish = (id) => (id === 'qingming' ? 'qingtuan' : G.RECIPE_ORDER.find((d) => G.RECIPES[d].fest === id) || '');
  /** 今天的奖拿过了没有。 */
  F.played = (s) => !!F.today(s) && s.daily.fest.id === F.today(s);

  // ---------- 灯谜 ----------

  // 谜底放在头一个，摆出来的时候再打乱
  G.RIDDLES = [
    { q: '身穿红甲，横着走路', options: ['螃蟹', '龙虾', '蜻蜓'] },
    { q: '两扇小门，关着个舌头', options: ['蛤蜊', '螺丝', '荷包'] },
    { q: '弯腰驼背，一身透明', options: ['虾', '月牙', '豆芽'] },
    { q: '一肚子墨水，一个字也不识', options: ['鱿鱼', '先生', '毛笔'] },
    { q: '日日张嘴，却从不说话', options: ['鱼', '灶王爷', '门神'] },
    { q: '肚里有火，挂在檐下', options: ['灯笼', '火锅', '萤火虫'] },
    { q: '有腿不走路，天天背饭菜', options: ['桌子', '骡子', '伙计'] },
    { q: '没有脚，日夜赶路，奔着海去', options: ['河', '影子', '风'] },
    { q: '水里一把伞，不遮人，遮鱼', options: ['荷叶', '渔网', '石桥'] },
    { q: '天上一张饼，越吃越小，又长回来', options: ['月亮', '太阳', '云'] },
    { q: '越洗越脏，不洗反倒干净', options: ['水', '抹布', '碗'] },
    { q: '白白胖胖，煮熟了就浮上来', options: ['汤圆', '鹅卵石', '鸡蛋'] },
    { q: '穿着绿衣裳，肚里全是米', options: ['粽子', '稻草人', '竹筒'] },
    { q: '薄皮大肚，捏一圈花边', options: ['饺子', '荷包', '帽子'] },
    { q: '木字旁边，又站着一个木', options: ['林', '森', '相'] },
    { q: '一条线牵着，越松越高', options: ['风筝', '钓竿', '水桶'] },
    { q: '千根线，万根线，掉进河里看不见', options: ['雨', '渔网', '柳条'] },
    { q: '白天睡觉，晚上睁眼，一排一排', options: ['路灯', '猫头鹰', '星星'] },
    { q: '摇一摇，风就来；放下它，风就停', options: ['扇子', '风车', '船帆'] },
    { q: '四四方方，写满菜名', options: ['菜单', '棋盘', '窗户'] },
    { q: '兄弟俩一样高，一日三顿忙着跑', options: ['筷子', '门神', '水桶'] },
    { q: '肚皮圆圆站墙角，存米不存水', options: ['米缸', '水缸', '酒坛'] },
    { q: '你哭它也哭，你笑它也笑', options: ['镜子', '孩子', '戏台'] },
    { q: '浑身是洞，偏偏能装鱼', options: ['鱼篓', '水瓢', '鱼缸'] },
  ];

  // ---------- 开局 ----------

  const CRIMP = { dur: 7.5, gold: 0.022, green: 0.05, near: 0.075 };      // 饺子边 0–1 走一趟几秒；离褶子多近算金、绿
  const ROCKET = { rise: 1.15, gold: 0.055, green: 0.14, wait: 0.8 };     // 引线烧满要几秒；离红线多近
  const KITE = { ready: 1, dur: 9, band: 0.17, up: 1.7, down: 1.5, top: 0.62, perfect: 0.66, good: 0.3 };
  const DRUM = { first: 1.4, gold: 0.085, green: 0.17, near: 0.24, tail: 0.8 };
  const PRESS = { rise: 1.3, gold: 0.05, green: 0.12, wait: 0.7 };
  F.RULES = { crimp: CRIMP, rocket: ROCKET, kite: KITE, drum: DRUM, press: PRESS };      // 画面照着画判定的宽窄
  const PAUSE = 1.1;                       // 猜完一道，隔多久换下一道
  const BEATS = [0.62, 0.62, 0.62, 0.62, 0.52, 0.52, 0.52, 0.52, 0.44, 0.44, 0.44, 0.44, 0.44];      // 鼓点越来越紧

  const shuffled = (list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const k = G.randInt(0, i); [a[i], a[k]] = [a[k], a[i]]; } return a; };

  /** 开一局。kind 决定怎么玩，marks 是每一下的得分（2 正好，1 差一点，0 偏了），grade 是最后的成绩。 */
  F.start = (id) => {
    const g = { id, kind: G.FESTS[id].kind, t: 0, done: false, grade: 0, marks: [] };
    if (g.kind === 'crimp') {
      g.u = 0;
      g.notches = [0, 1, 2, 3, 4].map((i) => 0.16 + 0.175 * i + G.randRange(-0.025, 0.025));
    } else if (g.kind === 'rocket') {
      Object.assign(g, { phase: 'choose', kinds: [], v: 0, hold: false, rest: 0, line: 0 });
    } else if (g.kind === 'press') {
      Object.assign(g, { v: 0, hold: false, rest: 0, line: G.randRange(0.62, 0.86) });
    } else if (g.kind === 'pick') {
      Object.assign(g, { gifts: shuffled(GIFT), open: [] });
    } else if (g.kind === 'riddle') {
      g.i = 0; g.rest = 0; g.chosen = -1;
      g.list = shuffled(G.RIDDLES).slice(0, 3).map((r) => { const options = shuffled(r.options); return { q: r.q, options, answer: options.indexOf(r.options[0]) }; });
    } else if (g.kind === 'kite') {
      Object.assign(g, { v: 0.2, vel: 0, hold: false, inside: 0, frac: 0, ok: false, phase: G.random() * Math.PI * 2 });
      g.center = wind(g);
    } else if (g.kind === 'drum') {
      g.beats = [DRUM.first];
      for (const gap of BEATS) g.beats.push(g.beats[g.beats.length - 1] + gap);
    } else if (g.kind === 'wish') g.wish = -1;
    return g;
  };
  /** 风筝要待的那股风，慢慢飘。 */
  const wind = (g) => 0.58 + 0.2 * Math.sin(g.t * 0.95 + g.phase);

  const sum = (g) => g.marks.reduce((a, b) => a + b, 0);
  const finish = (g, perfect, good) => { g.done = true; g.grade = perfect ? 2 : good ? 1 : 0; };
  const score = (d, r) => (d <= r.gold ? 2 : d <= r.green ? 1 : 0);

  // ---------- 玩 ----------

  /** 按下去；arg 是挑了第几个（烟花是哪一种）。 */
  F.press = (g, arg) => {
    if (g.done) return;
    if (g.kind === 'crimp') {
      const i = g.marks.length;
      if (i >= g.notches.length) return;
      const d = Math.abs(g.u - g.notches[i]);
      if (d <= CRIMP.near) g.marks.push(score(d, CRIMP));
    } else if (g.kind === 'drum') {
      const i = g.marks.length;
      if (i >= g.beats.length) return;
      const d = Math.abs(g.t - g.beats[i]);
      if (d <= DRUM.near) g.marks.push(score(d, DRUM));
    } else if (g.kind === 'rocket' && g.phase === 'choose') {
      if (!F.ROCKETS[arg]) return;
      g.kinds.push(arg);
      if (g.kinds.length === 3) { g.phase = 'fire'; g.rest = 0.5; g.line = G.randRange(0.62, 0.88); }
    } else if (g.kind === 'rocket' || g.kind === 'press') {
      if (!g.rest) g.hold = true;
    } else if (g.kind === 'kite') g.hold = true;
    else if (g.kind === 'pick') {
      if (g.gifts[arg] == null || g.open.includes(arg)) return;
      g.open.push(arg);
      if (g.open.length === 3) finish(g, true);
    } else if (g.kind === 'riddle') {
      if (g.rest || !(arg >= 0 && arg < 3)) return;
      g.chosen = arg;
      g.marks.push(arg === g.list[g.i].answer ? 2 : 0);
      g.rest = PAUSE;
    } else if (g.kind === 'wish') {
      if (!F.WISHES[arg]) return;
      g.wish = arg;
      finish(g, true);
    }
  };
  F.release = (g) => {
    if (g.done || !g.hold) return;
    g.hold = false;
    if (g.kind === 'rocket' || g.kind === 'press') stop(g, g.kind === 'rocket' ? ROCKET : PRESS);
  };
  /** 松手：看停在离线多远的地方，然后歇一下换下一支。 */
  function stop(g, r) {
    g.marks.push(score(Math.abs(g.v - g.line), r));
    g.hold = false;
    g.rest = r.wait;
  }

  F.update = (g, dt) => {
    if (g.done) return;
    g.t += dt;
    if (g.kind === 'crimp') {
      g.u += dt / CRIMP.dur;
      while (g.marks.length < g.notches.length && g.u > g.notches[g.marks.length] + CRIMP.near) g.marks.push(0);
      if (g.u >= 1) finish(g, sum(g) >= 9, sum(g) >= 5);
    } else if (g.kind === 'drum') {
      while (g.marks.length < g.beats.length && g.t > g.beats[g.marks.length] + DRUM.near) g.marks.push(0);
      if (g.t > g.beats[g.beats.length - 1] + DRUM.tail) finish(g, F.race(g).me > F.race(g).rival, sum(g) >= g.beats.length * 0.9);
    } else if (g.kind === 'kite') {
      g.vel = G.clamp(g.vel + (g.hold ? KITE.up : -KITE.down) * dt, -KITE.top, KITE.top);
      g.v += g.vel * dt;
      if (g.v < 0 || g.v > 1) { g.v = G.clamp(g.v, 0, 1); g.vel = 0; }
      g.center = wind(g);
      g.ok = Math.abs(g.v - g.center) <= KITE.band;
      if (g.t > KITE.ready) {
        if (g.ok) g.inside += dt;
        g.frac = g.inside / (KITE.dur - KITE.ready);
      }
      if (g.t >= KITE.dur) finish(g, g.frac >= KITE.perfect, g.frac >= KITE.good);
    } else if (g.kind === 'press' || (g.kind === 'rocket' && g.phase === 'fire')) {
      const r = g.kind === 'press' ? PRESS : ROCKET;
      if (g.rest) {
        g.rest = Math.max(0, g.rest - dt);
        if (g.rest) return;
        if (g.marks.length >= 3) { finish(g, sum(g) >= 5, sum(g) >= 3); return; }
        g.v = 0; g.idle = 0;
        if (g.marks.length) g.line = G.randRange(0.6, 0.9);
        return;
      }
      if (g.hold) {
        g.v += dt / r.rise;
        if (g.v >= 1) { g.v = 1; stop(g, { gold: 0, green: 0, wait: r.wait }); }      // 按过了头
      } else if ((g.idle = (g.idle || 0) + dt) > 6) stop(g, { gold: -1, green: -1, wait: 0.1 });      // 一直不动，当他不要了
    } else if (g.kind === 'riddle') {
      if (!g.rest) return;
      g.rest = Math.max(0, g.rest - dt);
      if (g.rest) return;
      g.chosen = -1;
      if (++g.i >= 3) { g.i = 2; finish(g, sum(g) >= 6, sum(g) >= 4); }
    }
  };

  /** 赛龙舟划到几成了：{ me, rival }，1 是终点。对手匀着划，每一下划准了就追上去一截。 */
  F.race = (g) => {
    const end = g.beats[g.beats.length - 1] + DRUM.tail;
    return { me: G.clamp((0.25 * g.t) / end + (0.8 * sum(g)) / (2 * g.beats.length), 0, 1.05), rival: 0.86 * G.clamp(g.t / end, 0, 1) };
  };

  /** 照着最好的时候按一下：给测试和自动演示用，每走一步调一次。 */
  F.auto = (g) => {
    if (g.kind === 'crimp' && g.marks.length < g.notches.length && g.u >= g.notches[g.marks.length] - 0.004) F.press(g);
    else if (g.kind === 'drum' && g.marks.length < g.beats.length && g.t >= g.beats[g.marks.length] - 0.02) F.press(g);
    else if (g.kind === 'kite') g.hold = g.v + g.vel * 0.22 < g.center;
    else if (g.kind === 'press' || g.kind === 'rocket') {
      if (!g.hold) F.press(g);
      else if (g.v >= g.line - 0.02) F.release(g);
    }
  };

  // ---------- 领奖 ----------

  /**
   * 玩完一局。头一回：金币、几份节日菜、学会这道菜；今天再玩只图个乐。
   * 返回 { id, grade, first 是不是今天头一回, coins, dish, n, learned }。
   */
  F.finish = (s, g) => {
    const dish = F.dish(g.id), first = s.daily.fest.id !== g.id;
    const out = { id: g.id, grade: g.grade, first, coins: 0, dish, n: 0, learned: false };
    if (first) {
      const share = g.kind === 'pick' ? g.open.reduce((n, i) => n + g.gifts[i], 0) : COINS[g.grade];
      out.coins = Math.round(G.Evening.EARN_GOAL[s.buildings.restaurant] * share);
      G.addCoins(s, out.coins, false);
      if (dish) {
        out.n = PLATES[g.grade];
        s.dishes[dish] = (s.dishes[dish] || 0) + out.n;
        out.learned = !!G.RECIPES[dish].fest && !s.known[dish];
        if (out.learned) s.known[dish] = 1;
      }
      s.fests[g.id] = (s.fests[g.id] || 0) + 1;
      s.daily.fest.id = g.id;
      s.daily.fest.grade = g.grade;
      if (g.kind === 'rocket') { s.daily.fest.show = g.kinds.map((kind, i) => ({ kind, mark: g.marks[i] })); s.daily.fest.shot = 0; }
      if (g.kind === 'wish') s.wish = F.WISHES[g.wish].id;
      G.Glow.add(s, 10 + 10 * g.grade);
    }
    G.bus.emit('fest:done', out);
    return out;
  };

  // ---------- 天黑放烟花 ----------

  let wait = GAP[0];
  F.init = () => { wait = GAP[0]; };
  F.tick = (dt, s) => {
    const f = s.daily.fest;
    if (f.shot >= f.show.length || s.clock < DARK) return;
    wait -= dt;
    if (wait > 0) return;
    wait = GAP[1];
    const r = f.show[f.shot++];
    if (f.shot >= f.show.length) wait = GAP[0];
    G.bus.emit('fest:firework', { kind: r.kind, mark: r.mark, i: f.shot - 1, last: f.shot >= f.show.length });
  };
  /** 看过今晚的烟花，小费几倍。 */
  F.tip = (s) => (s.daily.fest.shot > 0 ? SHOW : 1);

  // ---------- 许的愿 ----------

  /** 第二天早上：昨晚的愿今天应验。 */
  F.morning = (s) => {
    s.daily.wish = s.wish;
    s.wish = '';
    if (wished(s, 'fish')) G.Trap.fill(s);
  };
  const wished = (s, id) => s.daily.wish === id;
  F.markup = (s) => (wished(s, 'coin') ? PRICE : 0);
  F.crowd = (s) => (wished(s, 'crowd') ? CROWD : 1);
  F.run = (s) => wished(s, 'fish');
})(globalThis.G = globalThis.G || {});
