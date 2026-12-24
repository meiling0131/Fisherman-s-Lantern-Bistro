// 菜王赛：一季一回，地东头四张桌子，各摆九样自家的菜，老周来评：几样、成色、个头，合不合他这回的胃口。名次给东西，不给钱。
// state.farm.fair = { n 办过几回, wins 当过几回菜王, last 上回是第几天, rank 上回第几名（0 没去）, king 眼下的菜王（her 是她）, crop 上回以后收过的 -> 最好的成色 }
// 话、面板在 ui/farmfair.js，画在 art/farmfair.js（晚到）。不依赖 DOM。
(function (G) {
  'use strict';

  const F = G.Farm, V = (G.VegFair = { SIZE: 9, FROM: 14, TILL: 17, MINE: 3 }), emit = (evt, e) => G.bus.emit(evt, e);
  V.PRIZES = ['king_plaque', 'king_string', 'king_stool'];      // 头三回菜王，一回一样
  const LOTS = [0, 2, 1];                                        // 往后的菜王、第二名：几支签
  V.WHIMS = {
    root: { name: '底下长的', ids: ['radish', 'carrot', 'potato', 'taro', 'garlic', 'ginger', 'sweetpotato', 'peanut'] },
    soft: { name: '嫩的', ids: ['greens', 'cress', 'chive', 'pea', 'bean', 'scallion', 'strawberry'] },
    juicy: { name: '水灵的', ids: ['cuke', 'tomato', 'strawberry', 'greens', 'radish', 'melon', 'eggplant', 'cane'] },
    heavy: { name: '沉手的', ids: ['pumpkin', 'melon', 'taro', 'sweetpotato', 'corn', 'napa', 'potato', 'cane'] },
  };
  const DAYS = { 2: 'heavy', 7: 'root', 11: 'soft', 20: 'juicy' };      // 一年里第几天比：都在一季的后头，种得及
  // 对手一回来三位，五回一轮，压轴的是真能赢的那位；他是第几回来，摆的、说的都不一样
  const BOARD = [['qin', 'doubao', 'lu'], ['yunjie', 'qin', 'sanniang'], ['doubao', 'sanniang', 'lu'], ['yunjie', 'qin', 'lu'], ['doubao', 'yunjie', 'sanniang']];
  const WEAK = { qin: [5, 0, 2], doubao: [1, 1, 3], sanniang: [0, 3], yunjie: [0, 2, 30] };      // 来凑热闹的，得几分
  const strong = (n) => Math.min(44, 24 + 5 * n);

  /** 这天比不比：不比是空串，比就是老周那天的胃口。 */
  V.on = (s, day) => { const d = day || s.day; return F.open(s) && d - s.farm.at > 1 ? DAYS[G.Year.of(s, d)] || '' : ''; };
  /** 这天的比过了。 */
  V.over = (s, day) => s.farm.fair.last >= (day || s.day);
  /** 再过几天比；今天比过了就看下一回。 */
  V.next = (s) => { for (let k = 0; k <= G.Year.DAYS; k++) if (V.on(s, s.day + k) && !V.over(s, s.day + k)) return k; return -1; };
  /** 正比着，等她来摆。 */
  V.busy = (s) => !!V.on(s) && !V.over(s) && s.clock >= V.FROM && s.clock < V.TILL;

  /** 这样菜摆上去得几分；上回以后没收过是 0。 */
  V.mark = (s, id) => { const { fair: { crop }, bigs } = s.farm, w = V.WHIMS[V.on(s)]; return id in crop ? 2 + crop[id] + (bigs[id] ? 2 : 0) + (w && w.ids.includes(id) ? 2 : 0) : 0; };
  V.sum = (s, ids) => ids.reduce((n, id) => n + V.mark(s, id), 0);
  /** 摆得上去的，分高的在前。 */
  V.list = (s) => F.ORDER.filter((id) => id in s.farm.fair.crop).sort((a, b) => V.mark(s, b) - V.mark(s, a));
  V.best = (s) => V.list(s).slice(0, V.SIZE);
  /** 第 n 回（不写是眼下这回）的三位对手：[{ who, step 他第几回来, score }]。 */
  V.rivals = (s, n = s.farm.fair.n) => {
    const k = n % BOARD.length;
    return BOARD[k].map((who, i) => { const step = BOARD.slice(0, k).filter((l) => l.includes(who)).length; return { who, step, score: i === 2 ? strong(n) : WEAK[who][step] }; });
  };
  const top = (list) => list.reduce((a, b) => (b.score > a.score ? b : a)).who;

  /** 摆上这几样，会是第几名：{ whim, ids, score, rank, rivals, king, prize 该给哪件东西, lots 几支签 }，什么都不改；比不了是 null。 */
  V.rate = (s, list) => {
    const ids = [...new Set(list)].filter((id) => V.mark(s, id) > 0).slice(0, V.SIZE), whim = V.on(s);
    if (!whim || V.over(s) || !ids.length) return null;
    const rivals = V.rivals(s), score = V.sum(s, ids), rank = 1 + rivals.filter((r) => r.score > score).length, prize = (rank === 1 && V.PRIZES[s.farm.fair.wins]) || '';
    return { whim, ids, score, rank, rivals, king: rank === 1 ? 'her' : top(rivals), prize, lots: prize ? 0 : LOTS[rank] || 0 };
  };
  const close = (s, day, rank, king) => { const f = s.farm.fair; Object.assign(f, { n: f.n + 1, last: day, rank, king, crop: {}, wins: f.wins + (rank === 1 ? 1 : 0) }); };
  /** 评定了：记下来，给东西。头一回摆出来，有一包草莓种子。 */
  V.judge = (s, list) => {
    const e = V.rate(s, list);
    if (!e) return null;
    close(s, s.day, e.rank, e.king);
    s.daily.farm.fair = e.ids;
    if (e.prize) G.Decor.give(s, e.prize);
    if (e.lots) G.Cards.add(s, e.lots, '菜王赛');
    F.learn(s, 'strawberry', 'fair');
    emit('veg:done', e);
    return e;
  };
  /** 她没去：照样有人赢。 */
  const missed = (s, day) => close(s, day, 0, top(V.rivals(s)));
  V.update = (s) => { if (V.on(s) && !V.over(s) && s.clock >= V.TILL) { missed(s, s.day); emit('veg:over', { king: s.farm.fair.king }); } };

  F.nights.push((s) => { const d = s.day - 1; if (V.on(s, d) && !V.over(s, d)) missed(s, d); });      // 没等到散场就睡了
  F.hooks.push(['farm:reap', (e) => { const { crop } = G.state.farm.fair; if (!(e.by && e.by.guest)) crop[e.id] = Math.max(crop[e.id] || 0, e.grade); }]);

  // 桌子那天早上摆好，第二天收走；最后一张是她的
  V.STANDS = [{ x: 45, y: 4 }, { x: 49, y: 4 }, { x: 48, y: 8 }, { x: 47, y: 4 }];
  F.lays.push((s, add) => { if (V.on(s)) V.STANDS.forEach((c, id) => add(Object.assign({ kind: 'farm_stand', act: 'vegfair', id, w: 2, h: 1, tall: 14 }, c))); });
  /** 走到桌子跟前：正比着就摆；没到时候、比完了，说一声。 */
  F.uses.vegfair = (s, o) => { if (V.busy(s)) emit('veg:open', {}); else emit('farm:peek', { text: G.FarmLore.stand(s, V.over(s)), x: (o.x + 1) * G.TILE, y: o.y * G.TILE }); };

  V.clean = (s) => {
    const num = (v) => (v > 0 && Number.isFinite(v) ? Math.floor(v) : 0), f = s.farm.fair, crop = {};
    for (const id of Object.keys(f.crop || {})) if (F.CROPS[id]) crop[id] = Math.min(2, num(f.crop[id]));
    s.farm.fair = { n: num(f.n), wins: num(f.wins), last: num(f.last), rank: num(f.rank), king: typeof f.king === 'string' ? f.king : '', crop };
  };
})(globalThis.G = globalThis.G || {});
