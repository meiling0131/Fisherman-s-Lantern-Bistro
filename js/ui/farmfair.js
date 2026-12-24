// 菜王赛的界面：地头的告示、在场的人、摆台子的面板、评菜时说的话。开了局才下载；没到的时候走到桌边没动静，五点照样散场。
// 规则在 village/farmfair.js，画在 art/farmfair.js。
(function (G) {
  'use strict';

  const V = G.VegFair, F = G.Farm, A = G.FarmArt, R = G.Render, U = G.UI, P = G.Panels, W = G.FarmUI, L = G.Lore, S = G.Sprites, TILE = G.TILE, on = G.Town.hear, { ico } = U;
  const HER = G.Story.HER, OLD = '老周', CAST = G.DayLore.CAST, named = (who) => CAST[who].name, item = (id) => F.CROPS[id].item;
  const COME = 13.7, GONE = 17.2, FADE = 0.2;      // 几点来，几点散，淡入淡出多久（钟点）
  const live = (s) => !!V.on(s) && !G.Town.at && s.clock > COME && s.clock < GONE;

  // ---------- 评菜时说的话 ----------
  const OPEN = { root: '天冷。这回要底下长的。', soft: '牙不好。这回要嫩的。', juicy: '天热。要咬一口，淌一手的。', heavy: '这回要沉的。秤，我借来了。' };
  /** 三位对手，头一回、第二回、第三回来。 */
  const SAY = {
    lu: [[['鲁木匠', '量过的。三寸三。'], [OLD, '弯的呢？'], ['鲁木匠', '……锯了。']], [['鲁木匠', '搭着架子长的。榫头都留好了。'], [OLD, '这是菜，还是凳子？'], ['鲁木匠', '……都行。']], [['鲁木匠', '一根比一根长一寸，墨线弹过的。'], [OLD, '第四根歪了。'], ['鲁木匠', '……是台子歪。']]],
    qin: [[['秦羊倌', '对不住。来的时候，是一整棵。'], [OLD, '那半棵呢？'], ['秦羊倌', '跟过来了。在桌子底下。']], [[OLD, '菜呢？'], ['秦羊倌', '守到第七夜，我睡着了。'], [OLD, '……盘子不错。']], [['秦羊倌', '九样，都在它里头。'], [OLD, '……算它一样。']]],
    yunjie: [[['云姐', '都是我亲手……'], [OLD, '萝卜底下贴着价签。三文一把。'], ['云姐', '……亲手挑的。']], [['云姐', '自己种的！'], [OLD, '一根。'], ['云姐', '一根也是种的。']], [['云姐', '自己种的，自己调的蘸料。尝一口？'], [OLD, '评完再吃。'], [OLD, '……再来一口。']]],
    sanniang: [[['柳三娘', '你家的葱，可没这么冲。'], ['', '老周掰了一瓣蒜，转过身去，半天没转回来。'], [OLD, '……风大。']], [['柳三娘', '真的下了锅。拿面捏了九样，先顶着。'], ['', '老周咬了一口萝卜。'], [OLD, '……熟的。']], [['柳三娘', '承让。'], [OLD, '还没评。'], ['柳三娘', '先说着，省得待会儿挤。']]],
    doubao: [[['豆包', '我种的！还没发芽。'], [OLD, '浇水了吗？'], ['豆包', '天天浇！']], [['豆包', '它长个儿了！'], [OLD, '……是比上回大。']], [['豆包', '发芽了！发芽了！'], ['', '老周蹲下去，看了好一会儿。'], [OLD, '……发了。']]],
  };
  /** 轮到她那张台子：看摆了什么。 */
  function hers(r) {
    const { crop, bigs } = r, liked = r.ids.filter((id) => V.WHIMS[r.whim].ids.includes(id)).length;
    if (r.ids.length < 4) return [[OLD, '就这些？'], [HER, '少而精。']];
    if (r.ids.length < V.SIZE) return [[OLD, '还空着几格。'], [HER, '那是留给您放手的。']];
    const ways = [[[HER, '您不夸两句？'], [OLD, '菜不错。']]];
    if (r.ids.some((id) => bigs[id])) ways.push([[OLD, '听说有个大的。没带来？'], [HER, '抬不动。']]);
    if (r.ids.some((id) => crop[id] > 1)) ways.push([[OLD, '有虫眼。'], [HER, '虫都说好。']]);
    if (liked > 4) ways.push([[OLD, '……都是我爱吃的。'], [HER, '碰巧。']]);
    return ways[(r.n + ways.length - 1) % ways.length];
  }
  function verdict(r) {
    const at = r.king === 'her' ? V.MINE : r.rivals.findIndex((q) => q.who === r.king), show = { show: ['flower'], at };
    if (r.rank === 1) return r.wins ? [[OLD, '又是你。花省着点用，就这一朵。', show], [HER, '那我晒晒，下回还您。']] : [['', '老周把一朵大红花，别在她的台子上。', show], [OLD, '菜王。……别得意，菜长的。']];
    return [[OLD, `花归${named(r.king)}。`, show], [[OLD, '你第二。差一口，我吃不下了。'], [HER, '第三！……一共四桌。'], [HER, '倒着数，我是头一名。']][r.rank - 2]];
  }
  L.add({
    facts: { veg: () => A.fairNow }, uses: { vegfair: ['veg'] },
    scenes: {
      vegfair: ({ veg: r }) => {
        const at = (k, list) => list.map(([who, text, more]) => [who, text, Object.assign({ at: k }, more)]);
        return L.kit.on('vegfair', [OLD, OPEN[r.whim], { at: 0 }], ...r.rivals.flatMap((q, i) => at(i, SAY[q.who][q.step])), ...at(V.MINE, hers(r)), ...at(V.MINE, verdict(r)));
      },
    },
  });

  // ---------- 摆台子 ----------
  let tray = [];
  /** 看一眼强的那位，心里有个数：现在就比，还是再去收几样。 */
  function odds(s) {
    const r = V.rate(s, tray);
    if (!r) return '收过的菜才摆得上来。地里熟着的，先去收几样';
    const top = r.rivals.reduce((a, b) => (b.score > a.score ? b : a));
    return r.rank === 1 ? '瞧着，能争头名' : `${named(top.who)}那桌${top.score - r.score > 6 ? '强一大截' : '强一点儿'}。再收几样新的来，五点前都算`;
  }
  P.define('vegfair', {
    title: '菜王赛',
    sub: () => `老周这回要${V.WHIMS[V.on(G.state)].name}`,
    render: () => {
      const s = G.state, { bigs, fair: { crop } } = s.farm, w = V.WHIMS[V.on(s)], n = (fn) => tray.filter(fn).length;
      const sum = [`${tray.length} 样`, ...[[n((id) => w.ids.includes(id)), '合他胃口'], [n((id) => crop[id] > 1), '顶好'], [n((id) => crop[id] === 1), '好'], [n((id) => bigs[id]), '长过大个头']].filter(([k]) => k).map(([k, name]) => `${name} ${k}`)];
      const tag = (id) => (w.ids.includes(id) ? '合胃口' : bigs[id] ? '大个头' : crop[id] ? F.GRADES[crop[id]] : '');
      return `<div class="veg-lay"><div class="veg-tray"><img src="${A.fairPlate(tray.map(item)).toDataURL()}" alt="台子上摆着 ${tray.length} 样菜" draggable="false"><b>${sum.join('　')}</b></div>
        <div class="veg-pick"><div class="note">${U.phrases(odds(s))}</div><div class="grid">${V.list(s).map((id) => `<button class="cell${tray.includes(id) ? '' : ' dim'}" data-a="put" data-id="${id}" aria-pressed="${tray.includes(id)}">${ico(item(id), 'l')}<span>${F.CROPS[id].name}</span><small>${tag(id)}</small></button>`).join('')}</div></div></div>
        <div class="sea-foot"><div class="btns"><button class="act alt" data-a="field">先去地里</button><button class="act go" data-a="go" ${tray.length ? '' : 'disabled'}>就这些，开比</button></div></div>`;
    },
    on: (a, { id }) => {
      const s = G.state;
      if (a === 'put') { if (tray.includes(id)) tray = tray.filter((k) => k !== id); else if (tray.length < V.SIZE) tray.push(id); else return U.toast('九格都满了，先拿下来一样'); P.redraw(); }
      if (a === 'field') { P.close(); F.run(); }
      if (a === 'go') { P.close(); show(s); }
    },
  });
  /** 老周一桌一桌评过来；看完（或者跳过）才算数。 */
  function show(s) {
    const r = V.rate(s, tray), { n, wins, crop } = s.farm.fair;
    if (!r) return;
    Object.assign(A.fairNow, r, { n, wins, crop: Object.assign({}, crop), bigs: s.farm.bigs, tray: r.ids.map(item), at: r.king === 'her' ? V.MINE : r.rivals.findIndex((q) => q.who === r.king) });
    G.Scenes.play('vegfair', () => V.judge(s, r.ids));
  }
  on('veg:open', () => { tray = V.best(G.state); P.open('vegfair'); });
  on('veg:done', (r) => {
    const { x, y } = G.player, [text, color] = [['菜王！', G.PAL.gold], ['第二名', '#fff3d6'], ['第三名', '#fff3d6'], ['倒数头名', '#fff3d6']][r.rank - 1];
    R.float(x, y - 36, text, { color, big: true, dur: 2.2 });
    if (r.rank === 1) R.burst(x, y - 24, 30, ['#e2483a', '#ffd65a', '#5aa84a', '#4f94c8'], 70, 90, 1.2);
  });
  on('farm:seed', (e) => { if (e.how === 'fair') U.toast('摆了台子的，一人一包草莓种子', 'good'); });
  const WON = { lu: '他拿尺量了量，三寸三', sanniang: '她说早就知道', yunjie: '她说这回真是自己种的' };
  on('veg:over', ({ king }) => U.toast(`菜王赛散了，大红花归了${named(king)}。${WON[king]}`));

  // ---------- 告示：早两天就贴上 ----------
  const DAY = ['今天', '明天', '后天'];
  on('home:wake', () => { const s = G.state, n = V.next(s); if (n === 2 || n === 0) U.toast(`${DAY[n]}下午两点菜王赛，老周要${V.WHIMS[V.on(s, s.day + n)].name}`); });
  /** 农事本种子那一页的顶上。 */
  W.notes.push((s) => {
    const n = V.next(s), w = n >= 0 && V.WHIMS[V.on(s, s.day + n)];
    return w ? `<div class="note veg-note"><u>菜王赛</u>${U.phrases(`${DAY[n] || n + ' 天后'}下午两点，地东头。老周要${w.name}。收过的菜一样摆一格，这一回攒了 ${V.list(s).length} 样`)}</div>` : '';
  });
  W.tags.push((s, id) => { const n = V.next(s); return n >= 0 && V.WHIMS[V.on(s, s.day + n)].ids.includes(id) ? '<span class="lv red">老周要</span>' : ''; });

  // ---------- 在场的人 ----------
  const TALK = {                                // [比之前, 比完了]
    lu: ['别碰。对齐了的。', '差一厘。就一厘。'], qin: ['它今天吃饱了来的。……应该。', '它说它没吃饱。'], doubao: ['我的最重！', '下回它就长大了！'], sanniang: ['让让，别挡着我的葱。', '评得不公。下回还来。'],
    yunjie: ['土都是我自己抹……洗的。', '下回我起早点去挑。……去种。'], laozhou: ['我不挑。看着办。', '别问。撑着呢。'], dama: ['这九样，打包怎么卖？', '评完了，能拿了吧？'], pang: ['能吃吗？', '嗝。'], granny: ['哪家的虫眼多，我买哪家。', '都挺好。就是都没熟透。'],
  };
  const LOOKERS = [['dama', 45.9, 5.5, 'up'], ['granny', 51, 7.3, 'left'], ['pang', 49.4, 5.4, 'up']];
  /** 老周在桌子跟前转：走几步，站一站，再走。 */
  const PATH = [[46.9, 6, 3], [50.5, 6, 3], [50.7, 9.4, 0], [49, 9.4, 3], [50.7, 9.4, 0], [50.5, 6, 0]];
  function stroll(a, t) {
    const legs = PATH.map(([x, y, stay], i) => { const [u, v] = PATH[(i + 1) % PATH.length]; return { x, y, u, v, stay, go: Math.hypot(u - x, v - y) / 1.6 }; }), all = legs.reduce((n, l) => n + l.stay + l.go, 0);
    let k = t % all, l = legs[0];
    for (l of legs) { if (k < l.stay + l.go) break; k -= l.stay + l.go; }
    const p = Math.max(0, (k - l.stay) / l.go), dx = l.u - l.x, dy = l.v - l.y;
    return Object.assign(a, { x: (l.x + dx * p) * TILE, y: (l.y + dy * p) * TILE, moving: p > 0, anim: t, dir: p <= 0 ? 'up' : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up' });
  }
  let day = 0, folk = [];
  /** 今天在场的：摆摊的站在自己桌子后头，几位看热闹的，老周。 */
  function people(s) {
    const n = s.farm.fair.n - (V.over(s) ? 1 : 0), key = s.day * 100 + n;
    if (day === key) return folk;
    day = key;
    const make = (who, x, y, dir, look, small) => ({ who, look, small, a: Object.assign(G.Actor.create('day', x * TILE, y * TILE), { dir }) });
    folk = V.rivals(s, n).map((r, i) => make(r.who, V.STANDS[i].x + 1, V.STANDS[i].y - 0.9, 'down', typeof CAST[r.who].look === 'number' ? S.look(CAST[r.who].look) : CAST[r.who].look, CAST[r.who].small));
    for (const [who, x, y, dir] of LOOKERS) { const q = G.Pickers.WHO && G.Pickers.WHO[who]; if (q) folk.push(make(who, x, y, dir, q.look, q.small)); }
    folk.push(make('laozhou', ...PATH[0].slice(0, 2), 'up', S.OLD_ZHOU));
    return folk;
  }
  const seen = (s) => Math.min(1, Math.max(0, Math.min(s.clock - COME, GONE - s.clock) / FADE));
  R.actors.push((queue) => {
    const s = G.state;
    if (live(s)) for (const q of people(s)) { if (q.who === 'laozhou') stroll(q.a, R.time); if (!q.small) queue(q.a, q.look, { alpha: seen(s) }); }
  });
  R.things.push((add, env) => {
    const s = env.state;
    if (G.Town.at || !V.on(s)) return;
    add(4 * TILE - 16, A.fairFlags(Math.floor(env.time * 2) & 1), 45 * TILE + 2, 4 * TILE - 45);
    if (live(s)) for (const q of people(s)) if (q.small) add(q.a.y, G.DaysArt.look({ name: q.who === 'pang' ? '胖小子' : named(q.who), look: q.look, small: true }).sprite[q.a.dir][0], q.a.x - 8, Math.round(q.a.y) - 22, seen(s));
  });
  R.overlays.push(() => { if (V.busy(G.state) && !G.Town.at) R.remind((V.STANDS[V.MINE].x + 1) * TILE, V.STANDS[V.MINE].y * TILE - 26, 'basket', true); });
  /** 桌上摆着什么：对手的两点前就摆好了；她的比完才有。 */
  A.fairSpread = (s, id) => {
    const over = V.over(s), r = V.rivals(s, s.farm.fair.n - (over ? 1 : 0))[id];
    return { list: r ? (s.clock > COME ? A.fairTray(r.who, r.step) : null) : over && s.daily.farm.fair.length ? s.daily.farm.fair.map(item) : null, king: over && s.farm.fair.king === (r ? r.who : 'her') };
  };
  G.Sim.extras.unshift({
    pick(x, y) {
      const s = G.state, q = live(s) && people(s).find((p) => G.Actor.hit(p.a, x, y));
      if (!q) return false;
      R.float(q.a.x, q.a.y - (q.small ? 28 : 33), TALK[q.who][V.over(s) ? 1 : 0], { color: '#fff3d6', dur: 2.2 });
      G.Audio.play('say', 0.6);
      return true;
    },
  });

  // ---------- 横幅、大按钮 ----------
  const table = () => { const o = G.map.objects.find((q) => q.kind === 'farm_stand' && q.id === V.MINE); if (o) G.Sim.visit(o); };
  const { data, tap } = U.strips.farm;          // 跟摘菜的客人合用一条：比赛那天他们不来
  U.strips.farm = {
    data(s) {
      const n = V.next(s), got = Math.min(V.SIZE, V.list(s).length), strip = (text) => ({ icon: 'basket', text, n: `${got}/${V.SIZE}`, frac: got / V.SIZE });
      return V.busy(s) ? strip('菜王赛，五点散场') : n >= 0 && n < 3 && W.here() ? strip(`${DAY[n]}菜王赛，要${V.WHIMS[V.on(s, s.day + n)].name}`) : data(s);
    },
    tap() { const s = G.state; if (V.busy(s)) table(); else if (V.next(s) >= 0 && V.next(s) < 3 && !G.Pickers.list.length) P.open('farm', { tab: 'seed' }); else tap(); },
  };
  U.asks.soon.unshift((s) => (V.busy(s) && !G.Town.at ? { act: 'vegfair', label: '菜王赛开始了 · 去摆台', go: table } : null));
})(globalThis.G = globalThis.G || {});
