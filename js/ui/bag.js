// 背包：鱼篓、配菜、身上穿的；签和锦囊、鱼册、熟客几页。抽锦囊也在这儿，抽签在 ui/terms.js。
(function (G) {
  'use strict';

  const P = G.Panels, { ico, esc } = G.UI, { cell } = P;

  // ---------- 背包 ----------
  const line = (icon, name, desc, right) => `<div class="row">${ico(icon, 'l')}<div><div class="name">${esc(name)}</div><div class="desc">${esc(desc)}</div></div><span class="acts">${right || ''}</span></div>`;
  const WHERE = { river_shallow: '浅河', river_deep: '深河', beach: '沙滩', sea_shallow: '近海', sea_deep: '深海', sea_far: '远海' };

  /** 这种鱼在哪儿。 */
  const home = (id) => { const d = G.FISH[id], t = G.TOWNS[d.town]; return G.Events.only(id) ? G.RunUI.home(id) : t ? `${t.name}的${t.water}${d.zones.includes('pool') ? '' : '深处'}` : d.zones.map((z) => WHERE[z]).join('、') || G.SeaLore.WHERE[id]; };
  const STAPLE = { veg: 1, rice: 1, spice: 1 };              // 常年要用的配菜，手上没有也列着
  // 今天的东西从哪来（state.daily.log 的来源）
  const FROM = { hand: ['basket', '自己抓'], fisher: ['spear', '渔夫'], trap: ['trap', '鱼笼'], wheel: ['wheel', '水车'], crew: ['trawler', '渔船'], net: ['net', '起网机'], laborer: ['axe', '杂工'], lumber: ['lumber', '伐木风车'], quarry: ['quarry', '采石吊架'], garden: ['veg', '菜园'], farm: ['farm', '自家地里'], wild: ['leaf', '路边捡'], bazaar: ['market', '大集买的'], sea: ['sloop', '出海'] };
  /** 今天进账：谁带回来多少，一样一条，长短照件数。 */
  function sources(s) {
    const log = s.daily.log, ids = Object.keys(FROM).filter((k) => log[k]).sort((a, b) => log[b] - log[a]);
    if (!ids.length) return '';
    return `<div class="sec">今天的东西从哪来</div><div class="from">${ids.map((k) => `<span>${ico(FROM[k][0], 's')}${FROM[k][1]}</span><div class="bar"><i style="width:${Math.max(4, Math.round((100 * log[k]) / log[ids[0]]))}%"></i></div><b>${log[k]}</b>`).join('')}</div>`;
  }
  /** 鱼篓怎么还能更大：头一座没到顶的仓库。 */
  function roomier(s) {
    const id = G.STORE_IDS.find((q) => s.buildings[q] < G.BUILDINGS[q].max), name = id && G.buildingName(id);
    return id ? `，${s.buildings[id] ? `${name}升级` : `盖${name}`}能装更多` : '';
  }
  /** 满了让大集收走多的：开着没有，今天腾了几回。大集开了张才有。 */
  function clearing(s) {
    const d = s.daily.clear;
    if (!G.Bazaar.level(s)) return '';
    return line('coin', '满了让大集收走多的', d.times ? `今天腾了 ${d.times} 回，收走 ${d.n} 条，+${d.coins} 金币` : '哪种堆得最多先收哪种。鱼宴、货船、订桌要的，外头带回来的，都不动', P.seg('sell', [[1, '收'], [0, '不收']], s.auto.sell ? 1 : 0));
  }
  const BAG_TABS = {
    bag: ['背包', (s) => {
      const fish = Object.keys(G.ITEMS).filter((id) => G.ITEMS[id].kind === 'fish' && (s.inv[id] || 0) > 0);
      const tool = G.tool(s), pack = G.Town.haul(), mine = Object.keys(pack), sea = G.Town.at === 'sea';
      let h = G.UI.album && G.Album.open(s) ? line('album', `相册 ${G.Album.count(s)}/${G.Album.IDS.length}`, '在哪儿画过像，一张张都收着', '<button class="act alt" data-a="open" data-id="album">翻开</button>') : '';      // 晚到的，到了才列
      h += !G.Town.at ? '' : `<div class="sec">${sea ? '船上的 <small>返航' : '背在身上的 <small>回村'}就放进鱼篓</small></div>${mine.length ? `<div class="grid">${mine.map((id) => cell(id, pack[id])).join('')}</div>` : `<div class="note">${sea ? '还空着。追上鱼群、捞起漂箱，都收在这儿。' : '还空着手。水里能叉鱼，市集上能买料。'}</div>`}`;
      h += `<div class="sec">${G.Town.at ? '家里的' : ''}鱼篓 <small>${G.fishCount(s)}/${G.fishCap(s)}${roomier(s)}</small></div>`;
      h += fish.length ? `<div class="grid">${fish.map((id) => cell(id, s.inv[id])).join('')}</div>` : '<div class="note">空空的。走到水边，点圈里的鱼就能抓。</div>';
      h += clearing(s);
      if (G.Crew.hands(s).length && G.fishCount(s) > G.fishCap(s) * 0.7) h += line('trawler', '堆得有点多', '叫渔船拉到外头去卖，比收货摊贵三成', '<button class="act alt" data-a="open" data-id="crew">去派船</button>');
      h += sources(s);
      h += '<div class="sec">配菜 <small>货郎那里买，菜园长蔬菜，时令料在村里捡</small></div><div class="grid">';
      for (const id of Object.keys(G.ITEMS)) if (G.ITEMS[id].kind === 'side' && (STAPLE[id] || s.inv[id] > 0)) h += cell(id, s.inv[id] || 0, (s.inv[id] || 0) > 0 ? '' : 'dim');
      h += '</div>';
      const ready = G.DISH_ORDER.filter((id) => (s.dishes[id] || 0) > 0);
      h += '<div class="sec">出餐台上的菜</div>';
      h += ready.length ? `<div class="grid">${ready.map((id) => cell(id, s.dishes[id], s.fine[id] ? 'fine' : '')).join('')}</div>` : '<div class="note">空着。客人点了菜，去灶台现做。</div>';
      h += '<div class="sec">渔具</div>' + line(tool.hand ? 'hand' : 'spear', tool.name, `够得着 ${tool.range} 格${tool.hand ? '，只抓得住小鱼小虾和蟹贝。建渔具台就有鱼叉' : tool.pierce > 1 ? '，一叉能中两条' : ''}`);
      if (!G.Wear.why(s)) {
        const suit = G.CLOTHES[s.bazaar.wear], hat = G.HATS[s.wear.hat];
        h += '<div class="sec">身上穿的</div>' + line(suit ? 'suit_' + s.bazaar.wear : 'dress', (suit ? suit.name : '平常那身') + (hat ? `，戴${hat.name}` : ''), G.Wear.fit(s) || '穿戴应景，小费多一成', '<button class="act alt" data-a="open" data-id="wear">换一身</button>');
      }
      h += '<div class="sec">街灯颜色</div><div class="filters">';
      for (const [id, name] of Object.entries({ gold: '暖黄', red: '朱红', jade: '青玉' })) h += `<button data-a="lantern" data-id="${id}" class="${s.lantern === id ? 'selected' : ''}">${name}</button>`;
      return h + '</div>';
    }],
    perks: ['锦囊', (s) => {
      const live = G.Cards.live(s), mine = Object.keys(s.perks), next = G.Perks.next(s);
      let h = `<div class="sec">签 <small>见过 ${G.Cards.album(s).filter((q) => q.seen).length}/${Object.keys(G.CARDS).length} 种</small></div>`;
      h += live.map((q) => line(G.CARDS[q.id].icon, G.CARDS[q.id].name, `${G.CARDS[q.id].desc}。${q.text}`)).join('') || '<div class="note">眼下没有管着用的签。</div>';
      h += `<button class="act wide${s.lots ? '' : ' alt'}" data-a="open" data-id="cards">${s.lots ? `手里有 ${s.lots} 支签 · 抽一支` : '签从哪来'}</button>`;
      h += `<div class="sec">锦囊 <small>${next ? `再接待 ${next} 位，抽下一个` : ''}</small></div>`;
      if (G.Perks.pending(s)) h += `<button class="act wide" data-a="open" data-id="perk">抽锦囊（${G.Perks.pending(s)} 次）</button>`;
      h += mine.length ? mine.map((id) => line(G.PERKS[id].icon, G.PERKS[id].name, G.PERKS[id].desc)).join('') : '<div class="note">还没有。接待第一位客人就能抽，三张里选一张，永久有效。</div>';
      return h;
    }],
    fish: ['鱼册', (s) => {
      const ids = Object.keys(G.FISH).filter((id) => !G.Town.unheard(s, G.FISH[id])), met = ids.filter((id) => s.stats.caught[id]);
      let h = `<div class="note">抓到过 ${met.length}/${ids.length} 种。闪着光的是大个头，抓住了要拉一会儿，一条顶三条。</div><div class="fishbook">`;
      for (const id of ids) {
        const d = G.FISH[id], n = s.stats.caught[id] || 0, only = G.Events.only(id);
        const lines = only ? [home(id)] : [home(id), d.to < 24 || d.from > 6 ? `${d.from}–${d.to} 点` : '全天'];
        if (n) lines.push(`最大 ${s.records[id] || d.cm} 厘米`, `抓过 ${n} 条`);
        else lines.push(only ? (G.Events.rare(s) ? '老周替你盯着' : '水车转起来才有') : d.town === 'sea' ? '开船去捞' : d.tier ? `渔具 ${d.tier} 级` : '徒手能抓');
        h += `<div class="fishcard${n ? '' : ' unmet'}">${ico(id, 'xl')}<b>${n ? esc(d.name) : '？？？'}</b>${lines.map((t) => `<span>${t}</span>`).join('')}</div>`;
      }
      return h + '</div>' + G.RunUI.lore(s);
    }],
    friends: ['熟客', (s) => {
      let h = '<div class="note">他们隔三差五会来。吃高兴了，打烊后会跟你讲点心事，再留样东西。</div>';
      for (const g of G.REGULARS) {
        const at = s.story[g.name] || 0, wait = G.Evening.nextIn(s, g), n = s.regulars[g.name] || 0;
        h += `<div class="person"><div class="who"><img class="face" src="${P.face({ look: g.seed })}" alt="" draggable="false">
          <div><div class="name">${esc(g.name)} <span class="lv${n ? '' : ' off'}">来过 ${n} 次</span></div>
          <div class="desc">${wait ? `再来 ${wait} 次，就会讲讲「${esc(g.chapters[at].title)}」` : '心事都讲给你听了'}</div></div></div>`;
        for (const ch of g.chapters.slice(0, at)) h += `<div class="tale"><b>${esc(ch.title)}</b>${P.said(ch.lines)}</div>`;
        h += '</div>';
      }
      const cats = G.Cats.all(s);
      h += `<div class="person"><div class="who"><img class="face cat" src="${G.Extras.cat('front').toDataURL()}" alt="" draggable="false">
        <div><div class="name">${cats.length ? '猫一家' : '馋猫'} <span class="lv${cats.length ? '' : ' off'}">${cats.length ? `${cats.length} 只` : `喂过 ${s.cat.fed} 次`}</span></div>
        <div class="desc">${cats.length ? cats.map((c) => esc(c.name)).join('、') : `常来偷吃。喂够 ${G.Events.CAT_TAME} 次，它就跟你回家`}</div></div>${cats.length ? '<button class="act" data-a="open" data-id="cats">去看看</button>' : ''}</div></div>`;
      return h;
    }],
  };

  P.define('bag', {
    title: (arg) => BAG_TABS[P.cur.tab || (arg && arg.tab) || 'bag'][0],
    render: (arg) => {
      P.cur.tab = P.cur.tab || (arg && arg.tab) || 'bag';
      return `<div class="filters top-tabs">${Object.keys(BAG_TABS).map((k) => `<button data-a="tab" data-id="${k}" class="${k === P.cur.tab ? 'selected' : ''}">${BAG_TABS[k][0]}</button>`).join('')}</div>${BAG_TABS[P.cur.tab][1](G.state)}`;
    },
    on: (a, d) => {
      if (a === 'open') { P.open(d.id); return; }
      if (a === 'lantern') G.state.lantern = d.id;
      if (a === 'sell') G.state.auto.sell = d.v === '1';
      if (a === 'tab') { P.cur.tab = d.id; P.cur.body.scrollTop = 0; }
      P.redraw();
    },
  });

  // ---------- 抽锦囊：三张里选一张 ----------
  P.define('perk', {
    title: '锦囊',
    sub: () => { const n = G.Perks.pending(G.state); return n > 1 ? `能抽 ${n} 次` : ''; },
    dialog: true,
    cls: 'pick-sheet',
    onOpen: () => G.Audio.play('deal'),
    render: () => {
      const s = G.state, mine = Object.keys(s.perks);
      return `<div class="note center">三张里选一张，永久有效。</div>${P.picks(G.Perks.offer(s), G.PERKS)}
        ${mine.length ? `<div class="mine">已有${mine.map((id) => ico(G.PERKS[id].icon)).join('')}</div>` : ''}`;
    },
    on: (a, d) => {
      if (a !== 'pick' || P.tooSoon() || !G.Perks.choose(G.state, d.id)) return;
      if (G.Perks.pending(G.state)) { P.cur.at = performance.now(); P.redraw(); } else P.close();
      G.UI.refresh();
    },
  });
})(globalThis.G = globalThis.G || {});
