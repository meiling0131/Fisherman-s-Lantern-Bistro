// 衣橱：衣裳（G.CLOTHES，存在 state.bazaar.clothes / wear）和头饰（G.HATS），今天穿得应不应景。不依赖 DOM。
// 绣娘阿锦上门裁衣，在小屋的衣橱里挑；布庄的在大集买，写在 places/bazaar.js；还有几身是人家送的，不卖。
// state.wear = { own: { 头饰 -> 1 }, hat 头上戴的, seen 开过衣橱没有 }
(function (G) {
  'use strict';

  const W = (G.Wear = {});
  const TIP = 1.1;                       // 穿得应景，小费几倍

  // ---------- 有哪些 ----------
  // from：jin 阿锦裁的 | mart 大集布庄的 | gift 人家送的 | prize 彩头铺换的，见 places/prize.js。look 盖在平常那身上，各样写法见 art/sprites.js。
  Object.assign(G.CLOTHES, {
    coarse: { name: '粗布短打', from: 'jin', tags: ['autumn'], coins: 150, desc: '结实，沾了鱼鳞一拍就掉', look: { shirtColor: '#c99f62', pantsColor: '#6f5140', cut: '', apron: false, sleeve: 'bare', sash: '#c8553d', hatColor: '#c8553d' } },
    stripe: { name: '条纹短衫', from: 'jin', tags: ['summer', 'sea'], coins: 220, desc: '一道一道，像退潮的沙滩', look: { shirtColor: '#fdf8ec', pantsColor: '#3f5f8c', cut: '', apron: false, sleeve: 'bare', hatColor: '#4f8fb8', print: { kind: 'bands', ink: '#4f8fc8', on: 'top' } } },
    dots: { name: '圆点襦裙', from: 'jin', tags: ['spring'], coins: 280, desc: '一共一百零三个点，她数过', look: { shirtColor: '#fff3d6', pantsColor: '#e2503c', apron: false, sash: '#f6c64a', hatColor: '#e2503c', print: { kind: 'dots', ink: '#fff3d6', on: 'skirt' } } },
    willow: { name: '柳叶裙', from: 'jin', tags: ['spring'], coins: 600, desc: '风一吹，像河边那棵柳树', look: { shirtColor: '#f2f7d2', pantsColor: '#93c96c', cut: 'gown', apron: false, trim: '#5a9a4e', sash: '#5a9a4e', hatColor: '#7fbf5c', print: { kind: 'leaf', ink: '#4f8c4a', on: 'skirt' } } },
    straw: { name: '蓑衣', from: 'jin', tags: ['rain'], coins: 800, desc: '棕毛编的，雨珠子滚着走', look: { shirtColor: '#7f97a4', pantsColor: '#566a78', cut: '', apron: false, cape: 'straw', capeColor: '#cfa75c', hatColor: '#cfa75c' } },
    plaid: { name: '格子夹袄', from: 'jin', tags: ['autumn'], coins: 950, desc: '一格一格，像秋天的田', look: { shirtColor: '#d8623a', pantsColor: '#5f4a3c', cut: 'coat', apron: false, fur: '#5f4a3c', hatColor: '#f0c060', print: { kind: 'check', ink: '#f3cd74', on: 'top' } } },
    lotus: { name: '荷花衫', from: 'jin', tags: ['summer'], coins: 1200, desc: '上身是花，下身是叶', look: { shirtColor: '#f7a3ba', pantsColor: '#5cb07c', cut: 'gown', apron: false, sleeve: 'bare', sash: '#ffd9e2', hatColor: '#5cb07c', print: { kind: 'petal', ink: '#f7a3ba', on: 'skirt' } } },
    maple: { name: '枫叶裙', from: 'jin', tags: ['autumn'], coins: 1500, desc: '捡了一秋的叶子，照着染的', look: { shirtColor: '#b8452c', pantsColor: '#f0a43c', cut: 'gown', apron: false, sash: '#7a2a22', hatColor: '#f0a43c', print: { kind: 'maple', ink: '#c8381e', on: 'skirt' } } },
    plum: { name: '梅花棉袍', from: 'jin', tags: ['winter'], coins: 2000, desc: '下着雪，身上开着花', look: { shirtColor: '#e6ecf5', pantsColor: '#cfd9e8', shade: '#b9c6da', cut: 'robe', apron: false, trim: '#c8304a', sash: '#c8304a', hatColor: '#c8304a', print: { kind: 'plum', ink: '#d8364e', on: 'all' } } },
    cloak: { name: '红斗篷', from: 'jin', tags: ['snow'], coins: 2400, desc: '雪再大，老远也看得见你', look: { shirtColor: '#f4ead2', pantsColor: '#8a5a6a', apron: false, cape: 'cloak', capeColor: '#d8322c', fur: '#fffaf0', hatColor: '#d8322c' } },
    lantern: { name: '灯笼裙', from: 'jin', tags: ['fest', 'joy'], coins: 3000, desc: '走起路来，一鼓一鼓的', look: { shirtColor: '#fff3d6', pantsColor: '#ee5a2c', cut: 'puff', apron: false, sash: '#c8321f', trim: '#ffc83a', hatColor: '#ffc83a', print: { kind: 'bars', ink: '#ffb04a', on: 'skirt' } } },
    moon: { name: '月白广袖', from: 'jin', tags: ['fest'], coins: 4500, desc: '袖子里兜得住半个月亮', look: { shirtColor: '#f3f6fd', shade: '#c9d6ef', pantsColor: '#a9c3e6', cut: 'fairy', apron: false, trim: '#8fa8d8', sash: '#f3d27a', hatColor: '#f3d27a', print: { kind: 'stars', ink: '#fff3b0', on: 'skirt' } } },
    brocade: { name: '织锦大衣裳', from: 'jin', tags: ['joy', 'fest'], coins: 6000, desc: '金线织了两个月，别跑', look: { shirtColor: '#7f4496', pantsColor: '#5f3080', cut: 'fairy', apron: false, trim: '#ffd04a', sash: '#e2483a', hatColor: '#ffd04a', print: { kind: 'gold', ink: '#ffd04a', on: 'all' } } },

    padded: { name: '阿锦的棉袄', from: 'gift', tags: ['winter', 'snow'], coins: 0, desc: '里子上绣着小字：别冻着', hint: '小雪那天，有人会送来', look: { shirtColor: '#f0b444', pantsColor: '#8c5a7a', cut: 'coat', apron: false, fur: '#fff8e8', hatColor: '#e2483a', print: { kind: 'flower', ink: '#e0483a', leaf: '#4f8c4a', on: 'top' } } },
    newyear: { name: '过年的红袄', from: 'gift', tags: ['joy', 'fest', 'winter'], coins: 0, desc: '里子上绣着小字：岁岁平安', hint: '过年总得有身新的', look: { shirtColor: '#d8322c', pantsColor: '#4a2f3a', cut: 'coat', apron: false, fur: '#fff8e8', trim: '#ffd04a', hatColor: '#ffd04a', print: { kind: 'fu', ink: '#ffd04a', on: 'top' } } },
    sundress: { name: '晒过太阳的蓝裙', from: 'gift', tags: ['summer'], coins: 0, desc: '闻一闻，是太阳的味道', hint: '小暑，家家晒衣裳', look: { shirtColor: '#8ccdf2', pantsColor: '#5aa8dc', cut: 'gown', apron: false, sleeve: 'bare', sash: '#ffd04a', hatColor: '#ffd04a', print: { kind: 'dots', ink: '#f2faff', on: 'skirt' } } },
    captain: { name: '船老大短褂', from: 'gift', tags: ['sea'], coins: 0, desc: '铜扣子是老船上拆下来的', hint: '出了海，才穿得着', look: { shirtColor: '#2f4f86', pantsColor: '#f4ead2', cut: '', apron: false, sleeve: '#fdf8ec', sash: '#d8402e', hatColor: '#d8402e', print: { kind: 'buttons', ink: '#ffd04a', on: 'top' } } },

    pz_jade: { name: '玉兔裙', from: 'prize', tags: ['autumn', 'fest'], coins: 2200, desc: '裙边绣着小兔子，头上也竖着两只耳朵', look: { shirtColor: '#fbfdf6', shade: '#cfe4d6', pantsColor: '#7cc6a4', cut: 'gown', apron: false, cape: 'bun', capeColor: '#fffaf4', trim: '#ffc9d4', sash: '#ffb0c0', pin: 'pz_ears', hatColor: '#ffb6c4', print: { kind: 'bunny', ink: '#ffffff', on: 'skirt' } } },
    pz_spring: { name: '燕尾春衫', from: 'prize', tags: ['spring'], coins: 2200, desc: '后头两片衣角，跑起来像要飞', look: { shirtColor: '#4a6aa8', shade: '#34508a', pantsColor: '#ffe3ea', cut: 'gown', apron: false, cape: 'tails', capeColor: '#3a5590', trim: '#fff6e4', sash: '#f07f94', hatColor: '#f07f94', print: { kind: 'swallow', ink: '#4a6aa8', on: 'skirt' } } },
  });

  G.HATS = {
    fishbone: { name: '鱼骨簪', tags: ['sea'], coins: 60, desc: '吃剩的，洗干净了' },
    bow: { name: '蝴蝶结', tags: ['joy'], coins: 90, desc: '多打一个结，就成了蝴蝶' },
    wreath: { name: '柳条环', tags: ['spring'], coins: 120, desc: '河边折的，一盏茶编好' },
    douli: { name: '小斗笠', tags: ['rain'], coins: 140, desc: '孩子戴的那种，刚刚好' },
    leaf: { name: '枫叶簪', tags: ['autumn'], coins: 160, desc: '最红的那片，挑了一下午' },
    guihua: { name: '桂花簪', tags: ['autumn'], coins: 180, desc: '走到哪儿，香到哪儿' },
    heye: { name: '荷叶帽', tags: ['rain', 'summer'], coins: 200, desc: '随手摘一片，就是伞' },
    shell: { name: '贝壳发夹', tags: ['sea', 'summer'], coins: 240, desc: '贴着听，有海的声音' },
    jade: { name: '玉簪', tags: ['summer'], coins: 320, desc: '贴着头皮，凉丝丝的' },
    taohua: { name: '桃花簪', tags: ['spring'], coins: 360, desc: '蜜蜂跟了她一路' },
    meihua: { name: '梅花簪', tags: ['winter', 'snow'], coins: 400, desc: '三朵，雪落上去更红' },
    lamps: { name: '小灯笼', tags: ['fest', 'joy'], coins: 600, desc: '一边一个，走路会晃' },
    tiger: { name: '虎头帽', tags: ['winter', 'joy'], coins: 900, desc: '嗷呜。客人说不吓人' },
    bunny: { name: '兔耳帽', tags: ['snow', 'fest'], coins: 1000, desc: '站着不动，像个雪堆' },
    catears: { name: '猫耳朵', tags: [], coins: 1200, need: 'cat', desc: '戴上它，猫会跟着你走' },
    buyao: { name: '金步摇', tags: ['fest', 'joy'], coins: 3800, desc: '走一步，摇一下' },
    phoenix: { name: '凤冠', tags: ['joy'], coins: 12000, need: 'home', desc: '沉。抬头的时候要慢' },
    pz_earmuff: { name: '毛绒耳罩', from: 'prize', tags: ['winter', 'snow'], coins: 1800, desc: '捂上耳朵，只听得见自己笑' },
    pz_dragonfly: { name: '蜻蜓簪', from: 'prize', tags: ['summer'], coins: 1700, desc: '停在头上不走，赶也不走' },
  };

  // ---------- 今天什么应景 ----------

  /** 标签：name 印在衣裳上的字，when 那句话里怎么说。 */
  W.TAGS = {
    joy: { name: '喜庆', when: '喜庆日子' }, fest: { name: '过节', when: '过节' }, exam: { name: '赶考', when: '赶考的日子' }, feast: { name: '鱼宴', when: '办鱼宴' },
    snow: { name: '雪天', when: '下雪天' }, rain: { name: '雨天', when: '下雨天' }, sea: { name: '出海', when: '出海的好天' },
    spring: { name: '春', when: '春天' }, summer: { name: '夏', when: '夏天' }, autumn: { name: '秋', when: '秋天' }, winter: { name: '冬', when: '冬天' },
  };
  const JOY = ['eve', 'newyear', 'lantern', 'list', 'dragon', 'seven', 'moon'], EXAM = ['exam', 'list'];
  const SKY = { 小雨: 'rain', 飘雪: 'snow' };
  /** 今天有哪些标签：要紧的在前头。 */
  W.today = (s) => {
    const f = G.Year.fest(s), sky = SKY[G.Year.sky(s)] || '', season = G.Year.season(s), id = f ? f.id : '';
    return [
      JOY.includes(id) && 'joy', G.FESTS[id] && 'fest', EXAM.includes(id) && 'exam', G.Feast.phase(s) === 'day' && 'feast',
      sky, s.buildings.dock > 0 && !sky && 'sea', season,
    ].filter(Boolean);
  };

  /** 身上这身自己带着帽子（草帽、厨师帽这些）：头饰先让一让。 */
  W.covered = (s) => { const c = G.CLOTHES[s.bazaar.wear]; return !!(c && c.look.hat); };
  /** 看得见的那几样：衣裳，没被帽子盖住的头饰。 */
  const showing = (s) => [G.CLOTHES[s.bazaar.wear], !W.covered(s) && G.HATS[s.wear.hat]].filter(Boolean);
  /** 身上哪一样、因为哪个标签对上了今天；没有返回 null。 */
  function match(s) {
    const on = showing(s);
    for (const tag of W.today(s)) { const it = on.find((q) => q.tags.includes(tag)); if (it) return { tag, it }; }
    return null;
  }
  /** 今天穿的应不应景：应景返回一句话，不应景是空串。 */
  W.fit = (s) => {
    const m = match(s), f = G.Year.fest(s);
    if (!m) return '';
    const when = f && (m.tag === 'fest' || m.tag === 'joy') ? f.name : W.TAGS[m.tag].when;
    return `${when}${m.it.look ? '穿' : '戴'}${m.it.name}，正应景`;
  };
  /** 小费几倍：应景多一成，不应景照旧。 */
  W.tip = (s) => (match(s) ? TIP : 1);
  /** 身上有没有带这个标签的（新鲜事里「换一身喜庆的」用）；不写标签就是今天应不应景。 */
  W.wears = (s, tag) => (tag ? showing(s).some((it) => it.tags.includes(tag)) : !!match(s));

  /** 手里的东西今天怎么搭最应景：{ dress, hat }，已经对的不动，贵的先拿；一样都对不上返回 null。 */
  W.best = (s) => {
    const tags = W.today(s), on = (id) => !!thing(id) && thing(id).tags.some((t) => tags.includes(t));
    const pick = (now, own) => (on(now) ? now : Object.keys(own).filter((id) => own[id] && on(id)).sort((a, b) => thing(b).coins - thing(a).coins)[0] || now);
    const out = { dress: pick(s.bazaar.wear, s.bazaar.clothes), hat: pick(s.wear.hat, s.wear.own) };
    if (!on(out.dress) && on(out.hat) && W.covered({ bazaar: { wear: out.dress } })) out.dress = '';      // 帽子会盖住头饰，换回平常那身
    return on(out.dress) || on(out.hat) ? out : null;
  };
  /** 照 best 说的换上；没有合适的返回 false。 */
  W.dressUp = (s) => {
    const b = W.best(s);
    if (!b) return false;
    if (b.dress !== s.bazaar.wear) W.put(s, b.dress);
    if (b.hat !== s.wear.hat) W.put(s, b.hat);
    return true;
  };

  // 客人瞧见了说的话，每句不过 18 个字
  W.PRAISE = {
    joy: ['真喜庆，我也沾沾光', '瞧着就有好事', '红火！再来一碗'],
    fest: ['过节就得这么打扮', '你一穿上，节就来了', '今天数你最像过节'],
    exam: ['先生好……哦，老板娘', '穿成这样，你也去考呀'],
    feast: ['掌勺的来了，坐好坐好', '一看这身，就知道好吃'],
    snow: ['雪地里老远就看见你了', '雪人见了，都想借去穿', '踩着雪来，值了'],
    rain: ['下雨天穿这个，周到', '雨见了你都绕着走', '借我也躲一躲'],
    sea: ['船老大，带我出海吧', '一看这身，就会开船', '有海风的味道'],
    spring: ['春天让你穿在身上了', '蝴蝶都要认错人了', '像刚从河边长出来的'],
    summer: ['看着就凉快', '看你一眼，汗都收了', '比凉茶还管用'],
    autumn: ['和外头的树一个颜色', '秋天数你最好看', '这颜色，看着就饿了'],
    winter: ['看着就暖和', '裹成这样，还跑得动呀', '冬天就该这么穿'],
  };
  /** 布庄后来上的那几身，单有人说：{ 编号: { jin 阿锦说的, guests 客人说的 } }，写在晚到的 story/clothlore.js。 */
  W.SAID = {};
  const said = (s) => W.SAID[s.bazaar.wear] || { jin: '', guests: [] };
  W.jin = (s) => said(s).jin;
  /** 客人说哪一句，dice 是 0–1：身上那身单有的话，应景的再添几句；都没有是空串。 */
  W.praise = (s, dice) => { const m = match(s), all = said(s).guests.concat(m ? W.PRAISE[m.tag] : []); return all[Math.floor(dice * all.length)] || ''; };

  // ---------- 买、送、换 ----------

  const thing = (id) => G.HATS[id] || G.CLOTHES[id];
  const box = (s, id) => (G.HATS[id] ? s.wear.own : s.bazaar.clothes);
  W.has = (s, id) => !!box(s, id)[id];
  /** 这一处来的（jin | mart | gift）一共有几身。 */
  W.count = (s, from) => Object.keys(s.bazaar.clothes).filter((id) => s.bazaar.clothes[id] && G.CLOTHES[id] && G.CLOTHES[id].from === from).length;

  /** 衣橱还没到日子：返回一句话。手里已经有衣裳、头饰的，照样换得了。 */
  W.why = (s) => (Object.keys(s.bazaar.clothes).length || Object.keys(s.wear.own).length ? '' : G.Gate.why(s, 'wardrobe'));
  /** 这一样现在为什么买不了；买得了是空串。 */
  W.whyNot = (s, id) => {
    const need = thing(id).need;
    return !need ? '' : need === 'cat' ? (s.cat.home ? '' : '等家里有了猫') : need === 'home' ? (s.tale.home > 0 ? '' : '等他回来') : G.Town.unseen(s, need);
  };

  /** 跟阿锦买一身（一样），买了就换上：ok | have 有了 | mart 布庄才有 | gift 不卖 | prize 拿彩头换 | lock 还不到时候 | poor。 */
  W.buy = (s, id) => {
    const it = thing(id);
    if (W.has(s, id)) return 'have';
    if (it.from && it.from !== 'jin') return it.from;
    if (G.Gate.why(s, 'wardrobe') || W.whyNot(s, id)) return 'lock';
    if (s.coins < it.coins) return 'poor';
    s.coins -= it.coins;
    box(s, id)[id] = 1;
    G.bus.emit('wear:buy', { id });
    if (G.HATS[id]) s.wear.hat = '';
    W.put(s, id);
    return 'ok';
  };

  /** 送一身衣裳或一样头饰；已经有了返回 false。 */
  W.give = (s, id) => {
    if (!thing(id) || W.has(s, id)) return false;
    box(s, id)[id] = 1;
    G.bus.emit('wear:got', { id });
    return true;
  };

  /** 换上；空串是平常那身。头饰戴着再点一下是摘掉。没有的返回 false。 */
  W.put = (s, id) => {
    if (!G.HATS[id]) return G.Bazaar.wear(s, id);
    if (!W.has(s, id)) return false;
    s.wear.hat = s.wear.hat === id ? '' : id;
    G.bus.emit('wear:hat', { id: s.wear.hat });
    return true;
  };
})(globalThis.G = globalThis.G || {});
