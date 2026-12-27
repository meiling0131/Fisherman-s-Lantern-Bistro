// 「一亩三分地」的界面：人在地里时底下那排种子、农事本、挖出旧东西放大看、大按钮上的话、冒出来的提示。
// 规则在 village/farm.js，话在 story/farmlore.js，画在 art/farm.js。
(function (G) {
  'use strict';

  const M = (G.FarmUI = {});
  const U = G.UI, P = G.Panels, F = G.Farm, A = G.FarmArt, W = G.FarmLore, { ico, esc } = U, TILE = G.TILE;
  const IN = 8, OUT = 20;                      // 离地边这么近就算到了地里；走出去这么远才算离开（像素）
  const MANY = 5;                              // 熟了这么多格，才叫人去收

  const nth = (n) => '零一二三四五六七八'[n];
  const SEASONS = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
  /** 这样菜哪几季种得下：「春夏」。 */
  const when = (id) => Object.keys(SEASONS).filter((k) => F.CROPS[id].when.includes(k)).map((k) => SEASONS[k]).join('');
  /** 过了季的，最近要等到哪一季：「秋天」。list 是它哪几季有。 */
  const wait = (s, list) => { const all = Object.keys(SEASONS), at = all.indexOf(G.Year.season(s)); return SEASONS[[1, 2, 3].map((k) => all[(at + k) % 4]).find((k) => list.includes(k))] + '天'; };
  /** 种子在哪儿能得着。 */
  const where = (id) => { const { from, where: by } = F.CROPS[id]; return by || (from === 'boat' ? '收鱼的货船上，一天卖一包' : from > 0 ? `第${nth(from)}垄，压在石头底下` : '她留下的罐子里'); };

  // ---------- 种子栏 ----------
  let hud = null, bar = null, reel = null, note = null;
  let here = false, drawn = '', t = 0;

  function inField(s) {
    const p = G.player;
    return F.open(s) && !G.Town.at && !G.Home.inside && p.floor !== 2 && F.gap(p.x, p.y) < (here ? OUT : IN);
  }
  /** 从左往右：照旧、搭着种（会种三样以上才有）、当季会种的、先不种、过了季的（有暖棚才拿得动）。 */
  function seeds(s) {
    const mine = F.ORDER.filter((id) => s.farm.known[id]), ok = (id) => F.inSeason(s, id), lucky = F.lucky(s), roof = F.roofed(s) > 0;
    const one = (id, icon, name, small, cls) => `<button class="seed ${cls || ''}${s.farm.pick === id ? ' on' : ''}" data-id="${id}" aria-pressed="${s.farm.pick === id}">${ico(icon, 'l')}<b>${name}</b><small>${small}</small>${id && id === lucky ? '<u>宜</u>' : ''}</button>`;
    const crop = (id, small, cls) => one(id, F.CROPS[id].item, F.CROPS[id].name, small, cls);
    return one('same', 'same', '照旧', '原来种啥') + (mine.filter(ok).length > 2 ? one('lack', 'lack', '搭着种', '缺啥种啥') : '') + mine.filter(ok).map((id) => crop(id, `${F.CROPS[id].grow} 小时`)).join('') + one('', 'nosow', '先不种', '空着')
      + mine.filter((id) => !ok(id)).map((id) => crop(id, roof ? '棚里种' : when(id) + '种', roof ? 'roof' : 'off')).join('');
  }
  function pick(id) {
    const s = G.state, c = F.CROPS[id];
    G.Audio.play('tap');
    if (c && !F.inSeason(s, id)) {
      if (!F.roofed(s)) return U.toast(`${c.name}要到${wait(s, c.when)}才种得下。搭了暖棚，过了季也能种`);
      U.toast(`${c.name}过了季，只种得进暖棚底下`);
    }
    s.farm.pick = id;
    M.sync();
  }
  /** 对一遍种子栏。 */
  M.sync = () => {
    const s = G.state, now = inField(s);
    if (now !== here) { here = now; bar.hidden = !now; hud.classList.toggle('field', now); }
    if (!now) return;
    const html = seeds(s), can = F.WORKS && Object.keys(F.WORKS).some((id) => !F.why(s, id));
    note.classList.toggle('hot', can);
    if (html === drawn) return;
    const first = !drawn, left = reel.scrollLeft;
    drawn = html;
    reel.innerHTML = html;
    reel.scrollLeft = left;
    if (first) { const on = reel.querySelector('.on'); if (on && on.offsetLeft > reel.clientWidth) reel.scrollLeft = on.offsetLeft - 60; }
  };
  /** 人是不是在地里。 */
  M.here = () => here;

  // ---------- 农事本 ----------
  const pics = {};
  /** 画布换成图片地址，记着。 */
  const pic = (key, make) => pics[key] || (pics[key] = make().toDataURL());
  /** 晚到的画来了再记。 */
  const late = (name, ...arg) => (A[name] ? A[name](...arg) : G.Px.make(16, 16));
  /** 从宽的里头截一段当插图。 */
  const cut = (c, w, h) => { const k = G.Px.make(w, h); k.getContext('2d').drawImage(c, 0, 0); return k; };
  const TREES = ['persimmon', 'pear', 'plum', 'toon'];
  const PICTURE = {
    tool: () => A.relic('hoe', true), coop: (n) => A.coop(n, 0), canal: () => cut(A.canal(0, 2), 48, 20), graft: (n) => A.fruit(TREES[(n - 1) % TREES.length], 'summer', true), mill: (n) => (n > 2 ? late('windmill', 1) : A.mill(n, 0, true)),
    compost: (n) => late('compost', n, 0), bees: (n) => late('hive', n), dry: (n) => late('racks', n, 'chili'),
    shed: () => { const c = G.Px.make(32, 96), g = c.getContext('2d'); for (const k of ['back', 'front']) g.drawImage(A.shed(k, 0), 0, 96 - A.shed(k, 0).height); return c; },
  };

  M.notes = []; M.tags = [];                    // 晚到的文件添的：顶上的告示 fn(s)，菜名后头的标签 fn(s, id)
  /** 种子那一页：一样一行，没得着的写在哪儿找。 */
  function seedPage(s) {
    const lucky = F.lucky(s), dishes = (id) => G.RECIPE_ORDER.filter((r) => G.RECIPES[r].needs[F.CROPS[id].item] && G.Cooking.learnt(s, r));
    const rule = `成色看四样：${F.CARES.join('、')}。占两样是「好」，三样往上「顶好」。客人吃着鲜，多给钱。`;
    return M.notes.map((fn) => fn(s)).join('') + `<div class="note">${U.phrases(rule)}</div>` + F.ORDER.filter((id) => F.told(s, id)).map((id) => {
      const c = F.CROPS[id], n = W.NOTES[id] || { text: c.note }, got = s.farm.got[id] || 0;
      if (!s.farm.known[id]) return `<div class="row crop none" data-id="${id}">${ico('ask', 'xl')}<div><div class="name">还没找着</div><div class="desc">${U.phrases(where(id))}</div></div><span></span></div>`;
      const ok = F.inSeason(s, id), use = dishes(id), on = s.farm.pick === id, can = ok || F.roofed(s) > 0;
      const best = s.farm.best[id] ? `<span class="lv best">收过${F.GRADES[s.farm.best[id]]}的</span>` : '';
      const tag = id === lucky ? '<span class="lv red">今天宜种</span>' : ok ? '' : `<span class="lv off">${when(id)}才种</span>`;
      return `<div class="row crop" data-id="${id}">${ico(c.item, 'xl')}<div><div class="name">${c.name} ${tag}${M.tags.map((fn) => fn(s, id)).join('')}${best}</div>
        <p class="hand${n.mine ? ' mine' : ''}">${U.phrases(n.text)}</p>
        <div class="desc">${U.phrases(`${c.grow} 小时熟，一格 ${c.n} 份${c.again ? `，割了隔 ${c.again} 小时再长` : ''}${got ? `。收过 ${got} 格` : ''}`)}</div>
        ${use.length ? `<div class="needs">${use.map((r) => `<span class="need">${ico(r, 's')}${esc(G.RECIPES[r].name)}</span>`).join('')}</div>` : ''}</div>
        <div class="acts"><button class="act${on ? '' : ' go'}" data-a="pick" data-id="${id}" ${on || !can ? 'disabled' : ''}>${on ? '拿着呢' : '种这个'}</button></div></div>`;
    }).join('');
  }
  /** 能停着的：石磨做什么、晒场晒不晒。 */
  const SWITCH = (s, id) => (!F.lv(s, id) ? [] : id === 'mill' ? F.MILLS.filter((m) => F.lv(s, 'mill') >= m[2]).map(([from, to]) => [to, `${G.ITEMS[from].name}做${G.ITEMS[to].name}`]) : id === 'dry' ? [['dry', `多出 ${F.SPARE} 份的菜，拿去晒`]] : []);
  /** 添置那一页：到头了的排在后头。 */
  function workPage(s) {
    const top = (id) => (F.next(s, id) ? 0 : 1);
    return P.wallet() + `<div class="note">${U.phrases('今天定下，明早装好。一回装一样。')}</div>` + Object.keys(F.WORKS).sort((a, b) => top(a) - top(b)).map((id) => {
      const w = F.WORKS[id], lv = F.lv(s, id), next = F.next(s, id), why = F.why(s, id), base = w.start || 0, now = lv > base ? w.levels[lv - base - 1].text : '';
      const mill = SWITCH(s, id).map(([to, name]) => `<div class="gearline"><span>${name}</span>${P.seg('mill', [[to + ':1', '做'], [to + ':0', '停']], `${to}:${s.farm.off[to] ? 0 : 1}`)}</div>`).join('');
      return `<div class="row build work" data-id="${id}"><img class="pic" src="${pic(id + (next ? lv + 1 : lv) + (A.racks ? '' : '-'), () => PICTURE[id](Math.max(1, lv - base + (next ? 1 : 0))))}" alt="" draggable="false">
        <div><div class="name">${w.name} <span class="lv${lv > base ? '' : ' off'}">${lv > base ? lv - base + ' 级' : '还没有'}</span></div>
        ${now ? `<div class="desc">现在：${now}</div>` : ''}${next ? `<div class="desc next">${now ? '再添' : '添了'}：${next.text}</div><div class="needs">${P.costHtml(next)}</div>` : ''}${mill}</div>
        <div class="acts">${next ? `<button class="act${why ? '' : ' go'}" data-a="build" data-id="${id}" ${why ? 'disabled' : ''}>${why || '添上'}</button>` : '<span class="maxed">到头了</span>'}</div></div>`;
    }).join('');
  }
  /** 旧东西放大看的样子。 */
  const old = (id) => `<img src="${pic('relic:' + id + (A.RELIC[id] ? '' : '-'), () => A.relic(id, true))}" alt="" draggable="false">`;
  /** 旧东西那一页：没挖着的只说在第几垄；没拿到绳子，后三样不提。 */
  function oldPage(s) {
    const bed = (id) => F.bed([...Array(F.N).keys()].find((i) => F.under(i) === id)) + 1;
    return `<div class="relics">${(s.farm.rope ? Object.keys(F.RELICS) : F.HERS).map((id) => (s.farm.found[id]
      ? `<div class="relic">${old(id)}<div><b>${F.RELICS[id]}</b>${W.FOUND[id].map((q) => `<p>${U.phrases(q)}</p>`).join('')}</div></div>`
      : `<div class="relic none">${ico('ask', 'xl')}<div><b>还埋着一样</b><p>第${nth(bed(id))}垄底下</p></div></div>`)).join('')}</div>`;
  }
  const PAGES = { seed: ['种子', seedPage], work: ['添置', workPage], old: ['旧东西', oldPage] };
  P.define('farm', {
    title: '农事本',
    sub: () => { const s = G.state, n = F.short(s); return `收过 ${s.farm.total} 格${n ? `，再收 ${n} 格开第${nth(F.beds(s) + 1)}垄` : s.farm.rope ? '' : '。再往东，得问老周'}`; },
    render: (arg) => {
      const s = G.state, hot = Object.keys(F.WORKS).some((id) => !F.why(s, id));
      P.cur.tab = P.cur.tab || (arg && PAGES[arg.tab] ? arg.tab : 'seed');
      return `<div class="filters top-tabs">${Object.keys(PAGES).map((k) => `<button data-a="tab" data-id="${k}" class="${k === P.cur.tab ? 'selected' : ''}">${PAGES[k][0]}${k === 'work' && hot ? '<i class="hot"></i>' : ''}</button>`).join('')}</div>${PAGES[P.cur.tab][1](s)}`;
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'tab') { P.cur.tab = d.id; P.cur.body.scrollTop = 0; }
      if (a === 'pick') s.farm.pick = d.id;
      if (a === 'build' && F.build(s, d.id)) U.refresh();
      if (a === 'mill') { const [to, on] = d.v.split(':'); if (+on) delete s.farm.off[to]; else s.farm.off[to] = 1; }
      P.redraw();
      M.sync();
    },
  });
  // 挖出一样旧东西：停下来看看
  P.define('relic', {
    title: '地里挖出来的', dialog: true,
    render: ({ id }) => `<div class="dug">${old(id)}${W.FOUND[id].map((q) => `<p>${U.phrases(q)}</p>`).join('')}
      <small>${F.buried(G.state) ? `地里还埋着 ${F.buried(G.state)} 样` : '地里埋着的，都挖出来了'}</small></div><div class="btns"><button class="act go" data-a="ok">收好</button></div>`,
    on: () => P.close(),
  });

  // 不用种、也是自家出的：鸡舍、石磨、嫁接的树
  const FROM = { egg: 'coop', tofu: 'mill', wine: 'mill', persimmon: 'graft', pear: 'graft', plum: 'graft', toon: 'graft' };
  /** 这样料自家这会儿就有：地里熟着，树上结着，鸡舍里放着。 */
  M.has = (s, it) => F.ripe(s, it) > 0 || (F.open(s) && F.picks(s).some((q) => q.item === it));
  /** 去地里弄得着：这会儿就有，或者种得下去；在长着的不算，催也没用。 */
  M.can = (s, it) => M.has(s, it) || (F.open(s) && F.lead(s, it, 0).st === 'sow' && F.ORDER.some((id) => F.CROPS[id].item === it && s.farm.known[id] && (F.inSeason(s, id) || F.roofed(s))));
  /** 不用种的那几样：这会儿有就过去拿；一时没有，说清楚哪天有；还没添置的，翻到那一页。 */
  function made(s, it, name) {
    const work = FROM[it], ready = F.picks(s).find((q) => q.item === it), tree = F.fruits(s).find((q) => q.item === it);
    if (!F.lv(s, work) || (work === 'graft' && !tree)) { P.open('farm', { tab: 'work' }); return U.toast(`${name}要先添置${F.WORKS[work].name}`); }
    U.toast(ready ? (tree ? `树上的${name}熟了，去摘` : `鸡舍里有${name}，去拿`) : work === 'mill' ? `${name}明早才有：夜里拿手上的${G.ITEMS[F.MILLS.find((m) => m[1] === it)[0]].name}做`
      : tree && !tree.when.includes(G.Year.season(s)) ? `${name}要到${wait(s, tree.when)}才结` : `${name}今天${tree ? '摘' : '拿'}过了，明天还有`);
    if (ready) G.Sim.walk(ready.x, ready.y, null, 0, true);
  }
  /** 货郎那儿没有的料：地里熟着就去收，种得出就带去地里；没有种子的说去哪儿找。 */
  M.seek = (it) => {
    const s = G.state, id = F.ORDER.find((k) => F.CROPS[k].item === it && F.told(s, k)), name = P.itemName(it);
    P.close();
    if (!F.open(s) || (!id && !FROM[it])) return U.toast(G.ITEMS[it].farm ? `${name}要自己种才有` : `${name}这几天没处买，过些日子货郎会带来`);
    if (!id) return made(s, it, name);
    if (!s.farm.known[id]) return U.toast(`${name}种子在${where(id)}`);
    const to = F.lead(s, it, Infinity);
    if (to.st === 'sow' && !F.inSeason(s, id) && !F.roofed(s)) return U.toast(`${name}要到${wait(s, F.CROPS[id].when)}才种得下`);
    U.toast({ reap: `地里的${name}熟了，去收`, grow: `${name}种着了，还没熟，去看看`, sow: `${name}的种子拿好了，走过空地就种上` }[to.st]);
    to.go();
  };

  // ---------- 大按钮上的话 ----------
  const say = (act, label, go) => ({ act, label, go });
  U.asks.here.push((s) => {
    if (F.beast && F.beast.st !== 'flee') return say('prowl', '地里有动静 · 去看看', F.chase);
    if (G.Birds.chasing()) return say('birds', '正赶着麻雀 · 歇手', G.Birds.stop);
    if (G.Birds.list.some((b) => b.st !== 'off') && !G.Birds.minded(s)) return say('birds', '麻雀在啄菜 · 去赶', G.Birds.chase);
    if (F.running()) return say('farm', here ? '正干着 · 歇手' : '往地里去 · 不去了', F.stop);
    const deal = here && barter(s);
    if (deal) return deal;
    const n = here && F.left(s);
    return n ? say('farm', `还有 ${n} 格活 · 一趟干完`, F.run) : null;
  });
  /** 田头有人等着换东西：够就带过去；不够、地里熟着的补得上，先收够再过去。 */
  function barter(s) {
    const g = G.Swap.guest, o = s.farm.swap;
    if (!g || g.st !== 'wait' || !o || !G.Swap.able(s)) return null;
    return say('swap', G.Swap.lack(s) ? `${g.name}要 ${o.n} 份${P.itemName(o.want)} · 去地里收` : `${g.name}在田头 · 拿${P.itemName(o.want)}换${P.itemName(o.give)}`, () => G.Swap.fetch(s));
  }
  /** 地刚归她、一格还没动过：领到头一格跟前，草一踩就割，木牌也在那儿。 */
  function fresh(s) {
    if (!F.open(s) || G.Sim.hosting() || !s.farm.land.every((n) => n > 0)) return null;
    return say('farm', '那块荒地归你了 · 去看看', () => { const c = F.at(0); G.Sim.walk((c.x + 0.5) * TILE, (c.y + 0.5) * TILE, null, 0, true); });
  }
  U.asks.soon.push(barter);
  U.asks.later.push((s) => { const n = F.open(s) ? F.ripe(s) : 0; return n >= MANY ? say('farm', `地里熟了 ${n} 格 · 去收`, F.run) : null; });
  U.asks.last.push((s) => { const n = F.open(s) ? F.left(s) : 0; return n ? say('farm', `地里还有 ${n} 格活 · 去干`, F.run) : null; });

  // ---------- 提示 ----------
  const RAN = { rabbit: '兔子跑了', hedgehog: '刺猬跑了', badger: '獾跑了' };
  function listen() {
    const on = G.Town.hear, tell = (evt, fn) => on(evt, (e) => { const text = fn(e); if (text) U.toast(text, 'good'); });
    tell('farm:open', () => '走进地里，草一踩就割。空着的地，走过去就种上了');
    tell('farm:bed', (e) => `又能开一垄了：第${nth(e.n)}垄`);
    tell('farm:seed', (e) => (e.how === 'dig' ? F.CROPS[e.id].got || `石头底下压着一包种子：${F.CROPS[e.id].name}` : e.how === 'boat' ? `会种${F.CROPS[e.id].name}了` : ''));
    tell('farm:dish', (e) => (e.id === F.FEAST ? `收过 ${F.FEAST_AT} 格了，想出一道大锅菜：${G.RECIPES[e.id].name}` : `头一回收到${F.CROPS[e.crop].name}，想出一道菜：${G.RECIPES[e.id].name}`));
    tell('farm:shoo', (e) => (e.seed ? `${RAN[e.kind]}，落下一包种子：${F.CROPS[e.seed].name}` : `${RAN[e.kind]}，落下几样菜`));
    tell('farm:big', (e) => `大${F.CROPS[e.id].name}拔出来了，今天来看热闹的客人多一成半${e.gift ? `。${G.FURNITURE[e.gift].name}放进小屋的柜子里了` : ''}`);
    tell('home:wake', () => { const s = G.state, id = s.daily.farm.built, w = F.WORKS[id]; return id && `${w.name}装好了：${w.levels[F.lv(s, id) - (w.start || 0) - 1].text}`; });
    tell('home:wake', () => { const list = G.state.daily.farm.sprout || []; return list.length && `灶台边的${list.map((id) => F.CROPS[id].name).join('和')}发了芽，会种了`; });
    tell('home:wake', () => { const d = G.state.daily.farm.dried; return d && `晒场晒了 ${d.n} 份${P.itemName(d.item)}，货郎收走了，给 ${d.coins} 金币`; });
    const goods = (id, n) => ` ${n} 份${P.itemName(id)}`;
    on('swap:come', (e) => U.toast(`${e.name}到田头来了，想用${goods(e.give, e.m)}换${goods(e.want, e.n)}`, 'good'));
    on('swap:ask', (e) => U.toast(`${e.name}要${goods(e.want, e.n)}，还差 ${e.lack} 份`));
    on('birds:come', () => { const n = G.Birds.hand(G.state); U.toast(`一群麻雀落到地里了${n ? `，${n.res.name}去赶` : ''}`, n ? '' : 'warn'); });
    on('birds:shoo', (e) => U.toast(`${e.resident.name}赶走 ${e.n} 只麻雀，捡回 ${e.got} 份米`, 'good'));
    on('farm:prowl', () => U.toast('地里有动静，去看看', 'warn'));
    on('farm:relic', (e) => P.open('relic', e));
    for (const evt of ['farm:seed', 'farm:bed']) on(evt, () => M.sync());
  }

  M.init = (root) => {
    hud = root;
    bar = U.node(`<div class="seeds" hidden><div class="reel"></div><button class="seed-note" aria-label="农事本">${ico('farm', 'l')}<span>农事本</span></button></div>`);
    [reel, note] = bar.children;
    hud.querySelector('.bottom').before(bar);
    reel.addEventListener('click', (e) => { const b = e.target.closest('.seed'); if (b) pick(b.dataset.id); });
    note.addEventListener('click', () => { G.Audio.play('tap'); P.open('farm'); });
    U.asks.soon.push(fresh);                   // 这会儿才添，排在赶时间的新鲜事后头
    here = false; drawn = '';
    listen();
  };
  M.update = (dt) => { if ((t += dt) >= 0.15 && !G.Town.muted) { t = 0; M.sync(); } };
})(globalThis.G = globalThis.G || {});
