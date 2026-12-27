// 阿舟：他穿什么、手里拿什么，给他置办的学里的东西和学里的名声，每天的食盒，今天放不放假、白天他在哪儿。不依赖 DOM。
// state.zhou = {
//   own { 衣裳、帽子、手里拿的 -> 1 }, wear 身上那身, hat 头上的, hold 手里的（空串是他平常那样）,
//   sent { 他没回来时寄去的 -> 哪天寄的 }, read { 哪样的回话读过了 -> 1 },
//   kit { 学里的东西 -> 哪天置办的 }, told { 哪样用上了，他说过了 -> 1 }, fame 学里的名声, rank 名声带来的事来过几档,
//   box 食盒里带去的、还没说吃得怎么样, ate [最近几天带的，最近的在后], auto 天天照着多的装, seen 翻过他的衣橱：1 他没回来的时候，2 回来以后, hint 大按钮哪天提过一回 }
// state.daily.zhou = { lunch 今天带的那样, said 傍晚他怎么说的, heard 她听见了, kids 中午来了几位小客人, gone 早上出过门了, gift 今早的束脩 { 料 -> 几份 } }
(function (G) {
  'use strict';

  const Z = (G.Zhou = {});
  const TILE = G.TILE, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  /** 他的衣裳、帽子、手里拿的：{ name, kind robe | hat | hold, from jin | mart | gift | prize, tags, coins, need, pair 跟她哪身成对, desc, look }。写法同 G.CLOTHES。 */
  G.HIS = {};
  /** 带去学里的东西：{ name, coins, wood, stone, fame 名声涨多少, desc }。 */
  G.KIT = {};

  const add = (kind, from, id, name, coins, tags, desc, look, more) => G.join(G.HIS, { [id]: Object.assign({ name, kind, from, coins, tags: tags.split(' '), desc, look: look || {} }, more) });
  const robe = (...a) => add('robe', ...a), hat = (from, id, name, coins, tags, desc) => add('hat', from, id, name, coins, tags, desc), hold = (from, id, name, coins, tags, desc) => add('hold', from, id, name, coins, tags, desc);
  const NAVY = '#2f4f86', CREAM = '#fdf8ec', GOLD = '#ffcf4d';
  // 跟她成对的那几身，颜色、花样都照着她那身配；头上戴的别用绿的
  robe('jin', 'zhu', '竹青直裰', 1500, 'spring', '竹子一样直，走路带风', { shirtColor: '#8fbf6a', pantsColor: '#7aa958', sash: '#d8c27a', trim: '#4f7a4a', hatColor: '#4a4258', print: { kind: 'bamboo', ink: '#4f7a4a', on: 'skirt' } }, { pair: 'bamboo' });
  robe('jin', 'xiabu', '夏布凉衫', 1200, 'summer', '轻得像没穿，透风', { shirtColor: '#8fd0a4', pantsColor: '#6fbf8c', sleeve: 'bare', sash: '#f7a3ba', trim: '#ffd9e2', hatColor: '#7a5a5e', print: { kind: 'petal', ink: '#ffd9e2', on: 'skirt' } }, { pair: 'lotus' });
  robe('jin', 'feng', '枫色长衫', 1500, 'autumn', '往树底下一站，找不着人', { shirtColor: '#f0a43c', pantsColor: '#d8842c', sash: '#7a2a22', trim: '#b8452c', hatColor: '#7a2a22', print: { kind: 'maple', ink: '#c8381e', on: 'skirt' } }, { pair: 'maple' });
  robe('jin', 'zang', '藏蓝棉袍', 2000, 'winter', '絮了新棉花，雪天也坐得住', { shirtColor: '#34457a', pantsColor: '#2a3866', sash: '#c8304a', trim: '#e6ecf5', hatColor: '#c8304a', print: { kind: 'flower', ink: '#f0f4fb', on: 'skirt' } }, { pair: 'plum' });
  robe('jin', 'duanda', '渔家短打', 900, 'sea', '老周年轻时就这么穿', { shirtColor: NAVY, pantsColor: '#f4ead2', cut: '', sleeve: CREAM, sash: '#d8402e', hat: 'band', hatColor: '#d8402e', print: { kind: 'buttons', ink: '#ffd04a', on: 'top' } }, { pair: 'captain' });
  robe('jin', 'suo', '蓑衣', 800, 'rain', '一身稻草，雨进不来', { shirtColor: '#7f97a4', pantsColor: '#566a78', cut: '', cape: 'straw', capeColor: '#cfa75c', hat: 'straw', hatColor: '#d8b45c' }, { pair: 'straw' });
  robe('jin', 'yuebai', '月白襕衫', 4500, 'fest', '月亮底下，最亮的就是他', { shirtColor: '#f3f6fd', pantsColor: '#dfe8f7', shade: '#c9d6ef', sash: '#f3d27a', trim: '#8fa8d8', hatColor: '#5f78b0', print: { kind: 'stars', ink: '#a9c3e6', on: 'skirt' } }, { pair: 'moon' });
  robe('jin', 'hongao', '过年的红袄', 2600, 'joy fest winter', '胸口一个福，正着贴的', { shirtColor: '#d8322c', pantsColor: '#4a2f3a', cut: 'coat', fur: '#fff8e8', trim: '#ffd04a', hat: 'cap', hatColor: '#4a2f3a', print: { kind: 'fu', ink: '#ffd04a', on: 'top' } }, { pair: 'newyear' });
  robe('mart', 'jinpao', '织锦袍', 6000, 'joy fest', '走一步，亮三下', { shirtColor: '#7f4496', pantsColor: '#5f3080', sash: '#e2483a', trim: '#ffd04a', hatColor: '#4a2660', print: { kind: 'gold', ink: '#ffd04a', on: 'all' } }, { pair: 'brocade' });
  robe('mart', 'hufu', '大漠胡服', 14000, 'autumn fest', '月牙镇的织娘缝的，上马利索', { shirtColor: '#b8493c', pantsColor: '#8f342e', cut: 'coat', trim: '#ffe08a', sash: '#4aa3a0', hat: 'turban', hatColor: '#f0b04a' }, { pair: 'desert', need: 'sand' });
  robe('mart', 'dachang', '雪岭大氅', 14000, 'snow winter', '云顶镇的皮子，披上像座山', { shirtColor: '#7a4e36', pantsColor: '#5f3a28', cape: 'cloak', capeColor: '#b98a5f', fur: '#f4efe6', hat: 'fur', hatColor: '#f4efe6' }, { pair: 'fur', need: 'snow' });
  robe('mart', 'xipao', '大红喜袍', 30000, 'joy', '跟红嫁衣，是一匹料子', { shirtColor: '#d8322c', pantsColor: '#c02a28', sash: GOLD, trim: GOLD, hat: '', pin: 'zhou_xi', print: { kind: 'zhou_xi', ink: GOLD, on: 'all' } }, { pair: 'bride', need: 'home' });
  // 布庄后来上的十身：哪天有货跟她那身一起，见 places/bazaar.js 的「上新」；suit 是整身的画，晚到（art/cloth.js）
  const late = (id, name, coins, tags, desc, look, pair, need) => robe('mart', id, name, coins, tags, desc, Object.assign({ suit: id, hat: '', pin: 'c_' + id }, look), need ? { pair, need } : { pair });
  late('taqing', '踏青衫', 5200, 'spring', '一枝桃花斜着长，长到肩膀上去了', { shirtColor: '#fbf6e6', pantsColor: '#cfe3a8', sash: '#c98a5a', print: { kind: 'petal', ink: '#f58aa8', on: 'skirt' } }, 'huachao');
  late('tingchao', '听潮衫', 6000, 'summer sea', '腰上挂只海螺，闷了就拿起来听听', { shirtColor: '#f4fbff', pantsColor: '#3f95c4', sleeve: 'bare', sash: '#ffe3a0', print: { kind: 'petal', ink: '#f4fbff', on: 'skirt' } }, 'langhua');
  late('saoye', '扫叶衫', 7200, 'autumn', '说是去扫叶子，踩了一下午', { shirtColor: '#8a5a3e', pantsColor: '#744a34', trim: '#ffcf3a', sash: '#ffcf3a', print: { kind: 'maple', ink: '#ffcf3a', on: 'skirt' } }, 'yinxing');
  late('hechang', '白鹤氅', 9000, 'winter snow', '两只袖子一张，真像要飞走', { shirtColor: '#fbfcff', pantsColor: '#e4e8f2', cape: 'cloak', capeColor: '#eef1f8', fur: '#fbfcff' }, 'xunmei');
  late('yuhuo', '渔火衫', 9000, 'autumn fest', '下摆绣着几点灯，天越黑越亮', { shirtColor: '#34407c', pantsColor: '#27517c', trim: '#d8402a', sash: '#d8402a', print: { kind: 'hem', ink: '#ffc84a', on: 'skirt' } }, 'jiangfeng', 'maple');
  late('mozhu', '墨竹长衫', 11000, 'spring exam', '竹子是画上去的，印章是他自己刻的', { shirtColor: '#fbf8ee', pantsColor: '#efe9da', sash: '#4a4a56', print: { kind: 'bamboo', ink: '#4a4a56', on: 'all' } }, 'gungun', 'grove');
  late('gushou', '鼓手短褂', 13000, 'joy fest', '腰上一面小鼓，走路自己会响', { shirtColor: '#2f9a98', pantsColor: '#f2dcae', cut: '', sleeve: 'bare', sash: '#f0704a', trim: '#ffd24a' }, 'feitian', 'sand');
  late('zhuanshan', '转山袍', 16000, 'fest winter', '热了就褪下一只袖子，山里人都这样', { shirtColor: '#3a3f72', pantsColor: '#2f3362', cut: 'coat', fur: '#fff8ec', trim: '#ffd24a', sash: '#e2483a' }, 'xueshan', 'snow');
  late('feiyu', '飞鱼袍', 18000, 'joy fest', '胸口一条鱼，长了翅膀的那种', { shirtColor: '#c8322c', pantsColor: '#a82824', trim: '#ffcf4d', sash: '#3a2a3a', print: { kind: 'hem', ink: '#ffcf4d', on: 'skirt' } }, 'mamian', 'capital');
  late('xingdou', '星斗披风', 60000, 'joy fest', '背后七颗星，连起来是把勺', { shirtColor: '#e8ecff', pantsColor: '#c4cdf4', cape: 'cloak', capeColor: '#2c3480', fur: '#ffe08a' }, 'tianyi');
  robe('gift', 'jinshi', '唱名那天的袍子', 0, 'exam', '叠得整整齐齐，在包袱最底下', { shirtColor: '#3f7f8f', pantsColor: '#2f6676', sash: '#d8c27a', trim: '#e6f0ee', hat: '', pin: 'zhou_jin' }, { pair: 'scholar' });
  robe('gift', 'shenyi', '先生的深衣', 0, 'exam', '学里送的，黑边压得笔直', { shirtColor: '#f1ece0', pantsColor: '#e4dccb', sash: '#3a3a4a', trim: '#3a3a4a', shade: '#cfc6b4', hat: '', pin: 'zhou_fu' });
  hat('jin', 'caomao', '草帽', 80, 'summer sea', '大太阳底下，自带一块阴凉');
  hat('jin', 'douliu', '斗笠', 160, 'rain autumn', '竹编的，压低了没人认得');
  hat('jin', 'lunjin', '纶巾', 600, 'exam', '戴上它，像是有主意的人');
  hat('jin', 'dongpo', '东坡巾', 1200, 'exam fest', '又高又方。戴着想吃肉');
  hat('jin', 'zhanmao', '毡帽', 1800, 'snow winter', '两边放下来，捂得住耳朵');
  hat('jin', 'futou', '簪绒花的幞头', 4200, 'joy fest', '乌纱软脚，边上一朵红绒花');
  hat('prize', 'flowerhat', '簪花方巾', 0, 'autumn fest', '桂花簪在帽边，一路都香');
  hold('jin', 'tanghulu', '糖葫芦', 60, 'winter fest', '红亮亮一串，拿着就高兴');
  hold('jin', 'shujuan', '一卷书', 150, 'exam', '走到哪儿，看到哪儿');
  hold('jin', 'yugan', '鱼竿', 320, 'sea', '老周削的竿，不催你');
  hold('jin', 'youzhi', '油纸伞', 600, 'rain snow', '桐油刷了三遍，下雨自己会撑开');
  hold('jin', 'zheshan', '折扇', 900, 'summer', '扇面还空着，等他想好写什么');
  hold('jin', 'denglong', '灯笼', 1600, 'fest', '天黑了，脚底下一圈亮');
  hold('prize', 'rabbitlamp', '兔子灯', 0, 'fest winter', '红眼睛，肚子里点着蜡');
  hold('prize', 'kite', '纸鸢', 0, 'spring', '一只大燕子，背在背上');
  hold('prize', 'lotusleaf', '荷叶伞', 0, 'summer rain', '池塘里现摘的，遮得住半个人');

  const kit = (id, name, coins, fame, desc, more) => G.join(G.KIT, { [id]: Object.assign({ name, coins, fame, desc }, more) });
  kit('bi', '湖笔一套', 1200, 6, '桌上立起笔架，孩子们一人一支');
  kit('mo', '徽墨', 2400, 6, '字写得黑亮。铁蛋嘴上也黑了一块');
  kit('zhi', '宣纸十刀', 4000, 8, '不在沙盘里划了，写好的挂一墙');
  kit('yan', '端砚', 7000, 8, '换张正经书桌，当中摆一方好砚');
  kit('shuxiang', '竹书箱', 10000, 8, '他早上背着去，傍晚背着回');
  kit('shihe', '食盒', 13000, 10, '每天早上装一样菜，孩子也多来一个');
  kit('tideng', '提灯', 16000, 8, '学里门口添盏灯，傍晚他提着走回来');
  kit('shu', '一箱新书', 22000, 14, '立起一架子京城的新书，孩子又多一个');
  kit('dengzi', '二十张小凳', 28000, 14, '不坐地上了，孩子多来六个', { wood: 600 });
  kit('zhong', '上课的铜钟', 36000, 14, '檐下一口钟，当当两声就开讲');
  kit('wuding', '修学堂的屋顶', 60000, 24, '再不漏雨，墙也刷白了，孩子多来两个', { wood: 1200, stone: 900 });
  /** 学里的名声：攒到 at 就来一件事（见 Z.due）。gift 是送来的东西：food 吃的 | decor 家具 | his 他的衣裳。 */
  Z.RANKS = [{ at: 12, name: '坐满了' }, { at: 34, name: '传开了', gift: ['food', { veg: 6, egg: 4 }] }, { at: 64, name: '写得好', gift: ['decor', 'zhouwords'] }, { at: 96, name: '请得动', gift: ['his', 'shenyi'] }, { at: 130, name: '桃李满门', gift: ['decor', 'zhouplaque'] }];
  G.Decor.add('wall', 'wall', 'zhouwords', '「吃饱再学」', 2, 1, 20, 0, 7, '学生一人一个字，凑的', { use: 'look', label: '看看', say: ['「饱」字最大，是豆包写的', '「学」字描了三遍，纸都透了', '阿舟说裱歪了。她说，字也歪，正好'] });
  G.Decor.add('wall', 'wall', 'zhouplaque', '「桃李」匾', 3, 1, 20, 0, 10, '学生抬来的，走三步歇两步', { use: 'look', label: '看看', say: ['书是他教的，饭是我管的', '擦了擦，两个字照得见人', '「李」那头低一点，豆包抬的'] });

  Z.blank = () => ({ own: {}, wear: '', hat: '', hold: '', kit: {}, fame: 0, sent: {}, read: {}, told: {}, rank: 0, box: '', ate: [], auto: 0, seen: 0, hint: 0 });
  /** 只管一天的，早上换新的。 */
  Z.daily = () => ({ lunch: '', said: '', heard: 0, kids: 0, gone: 0, gift: null });
  /** 读档时收拾坏的：认不得的东西不要，数目不对的归零。他已经回来的老存档，唱名那天的袍子补上。 */
  Z.clean = (s) => {
    const z = s.zhou, keep = (o, table, ok) => { const out = {}; if (o && typeof o === 'object') for (const id of Object.keys(o)) if (has(table, id) && ok(o[id])) out[id] = o[id]; return out; };
    const day = (n) => Number.isFinite(n) && n > 0, num = (n) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
    z.own = keep(z.own, G.HIS, Boolean); z.sent = keep(z.sent, G.HIS, day); z.read = keep(z.read, G.HIS, Boolean);
    z.kit = keep(z.kit, G.KIT, day); z.told = keep(z.told, G.KIT, Boolean);
    z.fame = num(z.fame); z.rank = Math.min(Z.RANKS.length, num(z.rank)); z.auto = z.auto ? 1 : 0; z.seen = num(z.seen); z.hint = num(z.hint);
    z.ate = Array.isArray(z.ate) ? z.ate.filter((id) => has(G.RECIPES, id)).slice(-3) : [];
    if (!has(G.RECIPES, z.box)) z.box = '';
    for (const [slot, kind] of [['wear', 'robe'], ['hat', 'hat'], ['hold', 'hold']]) if (!has(G.HIS, z[slot]) || G.HIS[z[slot]].kind !== kind || !z.own[z[slot]]) z[slot] = '';
    s.daily.zhou = Object.assign(Z.daily(), s.daily.zhou);
    if (Z.home(s)) z.own.jinshi = 1;
  };

  /** 他回来了没有。 */
  Z.home = (s) => s.tale.home > 0;
  /** 今天学里放不放假：上两天歇一天，过节也放。他回来的第二天正好歇着。 */
  Z.off = (s) => Z.home(s) && s.day > s.tale.home && ((s.day - s.tale.home) % 3 === 1 || !!G.FESTS[(G.Year.fest(s) || {}).id]);
  /** 眼下这身：[衣裳, 帽子, 手里]。相片里他的穿戴就存这三个。 */
  Z.on = (s) => [s.zhou.wear, s.zhou.hat, s.zhou.hold];
  Z.has = (s, id) => !!s.zhou.own[id];
  /** 送他一样；已经有了返回 false。 */
  Z.give = (s, id) => {
    if (!G.HIS[id] || Z.has(s, id)) return false;
    s.zhou.own[id] = 1;
    G.bus.emit('zhou:got', { id });
    return true;
  };

  // ---------- 买、换、寄 ----------

  const SLOT = { robe: 'wear', hat: 'hat', hold: 'hold' };
  /** 单子上这一类有哪些。他还没回来，就不提那两身要等考完、教了书才有的。 */
  Z.list = (s, kind) => Object.keys(G.HIS).filter((id) => G.HIS[id].kind === kind && (Z.home(s) || G.HIS[id].from !== 'gift'));
  /** 他的衣橱还没到日子：跟她的一起开；他人在，或者手里已经有他的东西，照样开得了。 */
  Z.why = (s) => (Z.home(s) || Object.keys(s.zhou.own).length ? '' : G.Wear.why(s));
  /** 她这身，他有哪身配着；没有是空串。 */
  Z.mate = (id) => Object.keys(G.HIS).find((q) => G.HIS[q].pair === id) || '';
  /** 这一样现在为什么做不了；做得了是空串。布庄后来上的，跟她那身一起到货。 */
  Z.whyNot = (s, id) => { const { need, pair } = G.HIS[id]; return pair && G.CLOTHES[pair].rack ? G.Bazaar.whyNot(s, pair) : !need ? '' : need === 'home' ? (Z.home(s) ? '' : '等他回来再裁') : G.Town.unseen(s, need); };
  /** 买一样，at 是在哪儿买（jin 阿锦上门 | mart 布庄）：ok | have 有了 | jin、mart 那头才有 | gift、prize 不卖 | lock 还不到时候 | poor。他人在，买了就换上。 */
  Z.buy = (s, id, at) => {
    const it = has(G.HIS, id) && G.HIS[id];
    if (!it) return 'gift';
    if (Z.has(s, id)) return 'have';
    if (it.from !== (at || 'jin')) return it.from;
    if (Z.why(s) || Z.whyNot(s, id)) return 'lock';
    if (s.coins < it.coins) return 'poor';
    s.coins -= it.coins;
    s.zhou.own[id] = 1;
    G.bus.emit('zhou:buy', { id });
    if (Z.home(s)) set(s, id);
    return 'ok';
  };
  function set(s, id) { s.zhou[SLOT[G.HIS[id].kind]] = id; G.bus.emit('zhou:wear', { id }); }
  /** 给他换上；空串是平常那身。帽子、手里拿的再点一下是放下。没有的、他人不在跟前，返回 false。 */
  Z.put = (s, id) => {
    if (!Z.home(s) || (id && !Z.has(s, id))) return false;
    const slot = id ? SLOT[G.HIS[id].kind] : 'wear';
    if (id && slot !== 'wear' && s.zhou[slot] === id) { s.zhou[slot] = ''; G.bus.emit('zhou:wear', { id: '', off: id }); return true; }
    if (id) set(s, id); else { s.zhou.wear = ''; G.bus.emit('zhou:wear', { id: '' }); }
    return true;
  };
  /** 他还没回来：托驿站捎一样去，他到了就穿上。ok | none 还没做 | sent 捎过了 | home 他人就在这儿。 */
  Z.send = (s, id) => {
    if (Z.home(s)) return 'home';
    if (!Z.has(s, id)) return 'none';
    if (s.zhou.sent[id]) return 'sent';
    s.zhou.sent[id] = s.day;
    s.zhou[SLOT[G.HIS[id].kind]] = id;
    G.bus.emit('zhou:send', { id });
    return 'ok';
  };
  /** 今早桌上他的回话：{ id 哪一样, lines }，一样一封，先寄的先回；没有是 null。 */
  Z.mail = (s) => {
    if (Z.home(s)) return null;
    const id = Object.keys(s.zhou.sent).filter((q) => s.zhou.sent[q] < s.day && !s.zhou.read[q] && G.ZhouLore.REPLY[q]).sort((a, b) => s.zhou.sent[a] - s.zhou.sent[b])[0];
    return id ? { id, lines: G.ZhouLore.REPLY[id] } : null;
  };
  Z.read = (s, id) => { s.zhou.read[id] = 1; G.bus.emit('zhou:read', { id }); };

  // ---------- 应景、成对 ----------

  const PAIR = 1.05;                             // 成对，晚市小费多几成
  const wearing = (s) => Z.on(s).filter((id) => G.HIS[id]);
  const HOW = { robe: '穿', hat: '戴', hold: '拿' };
  /** 他今天穿的应不应景，日子照她那张算：应景返回一句话，不应景是空串。 */
  Z.fit = (s) => {
    if (!Z.home(s)) return '';
    const on = wearing(s), f = G.Year.fest(s);
    for (const tag of G.Wear.today(s)) {
      const id = on.find((q) => G.HIS[q].tags.includes(tag));
      if (id) return `${f && (tag === 'fest' || tag === 'joy') ? f.name : G.Wear.TAGS[tag].when}${HOW[G.HIS[id].kind]}${G.HIS[id].name}，正应景`;
    }
    return '';
  };
  /** 两人穿的是不是一对：是就返回他那身，不是返回空串。 */
  Z.pair = (s) => { const it = Z.home(s) && G.HIS[s.zhou.wear]; return it && it.pair && it.pair === s.bazaar.wear ? s.zhou.wear : ''; };
  /** 小费几倍：晚市两人都在门口、穿成对的，多半成。 */
  Z.tip = (s) => (s.clock >= OUT && !G.Town.at && G.Tale.zhou && Z.pair(s) ? PAIR : 1);
  /** 手里的东西今天怎么给他搭：{ robe, hat, hold }。跟她成对的排头里，再是应景的，贵的先拿；没什么可换的返回 null。 */
  Z.best = (s) => {
    const tags = G.Wear.today(s), fits = (id) => !!id && G.HIS[id].tags.some((t) => tags.includes(t));
    const mine = (kind) => Object.keys(G.HIS).filter((id) => G.HIS[id].kind === kind && Z.has(s, id));
    const pick = (kind, now) => (fits(now) ? now : mine(kind).filter(fits).sort((a, b) => G.HIS[b].coins - G.HIS[a].coins)[0] || now);
    const two = mine('robe').find((id) => G.HIS[id].pair === s.bazaar.wear), [r, h, o] = Z.on(s);
    const out = { robe: two || pick('robe', r), hat: pick('hat', h), hold: pick('hold', o) };
    return two || fits(out.robe) || fits(out.hat) || fits(out.hold) ? out : null;
  };
  /** 照 best 说的换上；没有合适的返回 false。 */
  Z.dressUp = (s) => {
    const b = Z.home(s) && Z.best(s);
    if (!b) return false;
    for (const kind of Object.keys(SLOT)) if (b[kind] && b[kind] !== s.zhou[SLOT[kind]]) set(s, b[kind]);
    return true;
  };

  // ---------- 学里 ----------

  /** 给学里置办一样：ok | have | away 他还没回来 | poor 钱或料不够。 */
  Z.kitBuy = (s, id) => {
    const k = G.KIT[id], wood = k.wood || 0, stone = k.stone || 0;
    if (!Z.home(s)) return 'away';
    if (s.zhou.kit[id]) return 'have';
    if (s.coins < k.coins || s.wood < wood || s.stone < stone) return 'poor';
    s.coins -= k.coins; s.wood -= wood; s.stone -= stone;
    s.zhou.kit[id] = s.day;
    G.bus.emit('zhou:kit', { id });
    Z.gain(s, k.fame);
    return 'ok';
  };
  /** 名声够第几档了（0–5）。那一档的事来过没有，看 s.zhou.rank。 */
  Z.rank = (s) => Z.RANKS.filter((r) => s.zhou.fame >= r.at).length;
  Z.gain = (s, n) => { s.zhou.fame += n; };
  /** 他这会儿在村里：还没出门去学里、歇课、傍晚回来了；跟着她出门的不算。 */
  Z.here = (s) => Z.home(s) && !G.Town.mate && !G.Town.at && (Z.off(s) || s.clock < GO || !!G.Tale.zhou);
  /** 名声够了、该来的那件事是第几档（1–5），没有是 0。里头都有他的话，他人在才来；什么时候得空放，归界面管。 */
  Z.due = (s) => (s.zhou.rank < Z.rank(s) && Z.here(s) ? s.zhou.rank + 1 : 0);
  /** 那件事来过了：有礼的收下。 */
  Z.award = (s) => {
    const [kind, what] = Z.RANKS[s.zhou.rank++].gift || [];
    if (kind === 'food') for (const id of Object.keys(what)) G.addItem(s, id, what[id], true); else if (kind) (kind === 'decor' ? G.Decor.give : Z.give)(s, what);
    G.bus.emit('zhou:rank', { n: s.zhou.rank });
  };

  // ---------- 食盒 ----------

  const LUNCH = 11.4;                            // 几点以后就赶不上学里那顿了
  const MOOD = { good: 2, same: 1, again: 0 };   // 换着花样 | 跟昨天一样 | 连着三天一样：名声涨多少
  /** 这会儿为什么装不了；装得了是空串。 */
  Z.whyPack = (s) => (!Z.home(s) || !s.zhou.kit.shihe ? '还没有食盒' : Z.off(s) ? '今天歇课，不用带饭' : s.daily.zhou.lunch ? `今天带的是${G.RECIPES[s.daily.zhou.lunch].name}`
    : s.clock >= LUNCH ? '这会儿学里已经开饭了' : G.Town.at ? '人在外头，回村再装' : Object.keys(s.dishes).some((id) => s.dishes[id] > 0) ? '' : '出餐台上还空着，等菜出锅');
  /** 从出餐台上装一份走。 */
  Z.pack = (s, id) => {
    if (Z.whyPack(s) || !(s.dishes[id] > 0)) return false;
    const n = --s.dishes[id];
    for (const pile of [s.fine, s.daily.premium]) if (pile[id] > n) pile[id] = n;
    s.daily.zhou.lunch = s.zhou.box = id;
    G.bus.emit('zhou:pack', { id });
    return true;
  };
  /** 出餐台上最多的那样；都少于 least 份是空串。 */
  const most = (s, least) => Object.keys(s.dishes).filter((id) => s.dishes[id] >= least && G.RECIPES[id]).sort((a, b) => s.dishes[b] - s.dishes[a])[0] || '';
  /** 天天照着多的装：只剩一份的不动，先紧着客人。 */
  Z.autoPack = (s) => { if (s.zhou.auto && !s.daily.zhou.lunch && !Z.whyPack(s)) { const id = most(s, 2); if (id) Z.pack(s, id); } };
  /** 这一顿吃得怎么样：good | same 跟昨天一样 | again 连着三天。记下来，名声涨 n。 */
  function eaten(s) {
    const id = s.zhou.box, [b, a] = s.zhou.ate.slice(-2).reverse(), mood = a === id && b === id ? 'again' : b === id ? 'same' : 'good';
    s.zhou.box = '';
    s.zhou.ate = s.zhou.ate.concat(id).slice(-3);
    s.zhou.fame += MOOD[mood];
    return mood;
  }
  /** 傍晚他回来了：说说今天那顿谁吃了、好不好吃。一天一回；她在跟前当场就说，不在跟前，等她来搭话（见 Z.say）。 */
  Z.back = (s) => {
    const d = s.daily.zhou;
    if (d.said || Z.off(s) || !s.zhou.kit.shihe) return;
    const id = s.zhou.box, mood = id ? eaten(s) : 'none';
    d.said = G.ZhouLore.lunch(s, id, mood, G.hash2(s.day, 41));
    G.bus.emit('zhou:fed', { id, mood, text: d.said });
    const a = G.Tale.zhou && G.Tale.zhou.actor;
    if (a && near(a, EAR)) { d.heard = 1; G.bus.emit('tale:chat', { text: d.said, x: a.x, y: a.y }); }
  };

  // ---------- 名声带来的事 ----------

  const EVERY = 4, FEES = [{ veg: 6, egg: 4 }, { rice: 6, tofu: 4 }, { radish: 6, scallion: 4 }, { egg: 6, mushroom: 3 }];      // 束脩：隔几天送一回，轮着送什么
  /** 今早该不该有人送束脩来：送什么；没有是 null。 */
  Z.gifts = (s) => { const n = s.day - s.tale.home; return Z.home(s) && s.zhou.rank >= 2 && n > 0 && n % EVERY === 0 ? FEES[(n / EVERY) % FEES.length] : null; };
  /** 翻到第二天早上：只改数据，不报信（存档要拿副本翻一遍）。排在支线前头，束脩跟着 daily.side 一起收进来。 */
  Z.morning = (s) => {
    if (s.zhou.box) eaten(s);                    // 昨天没等到他回来就睡了，那顿照算
    const g = Z.gifts(s);
    if (g) { s.daily.zhou.gift = g; for (const id of Object.keys(g)) s.daily.side[id] = (s.daily.side[id] || 0) + g[id]; }
  };

  const NOON = [11.5, 13.2], GAP = 2, KIDS = [0, 2, 3, 3, 4, 4];      // 歇课那天几点来吃饭；隔几秒进来一位；第几档来几位
  let gap = 0;
  /** 歇课那天中午，几个孩子来吃饭：有空桌、出餐台上有现成的才来，点的就是最多的那样。 */
  Z.kids = (dt, s) => {
    const d = s.daily.zhou;
    if (d.kids >= KIDS[s.zhou.rank] || s.clock < NOON[0] || s.clock > NOON[1] || !Z.off(s) || !G.Hours.admit(s) || (gap -= dt) > 0) return;
    gap = GAP;
    const ask = most(s, 3), busy = G.customers.filter((c) => c.state !== 'leave').length;
    if (!ask || busy >= G.tableCount(s) - 1) return;
    const c = G.Restaurant.spawn('traveler', { easy: true, ask, seed: 1 + Math.floor(G.hash2(s.day, 60 + d.kids) * 99999), from: G.map.spots.spawn[0] });
    if (!c) return;
    c.pupil = ++d.kids;
    G.bus.emit('zhou:kid', { customer: c, n: d.kids });
  };

  // ---------- 白天他在哪儿 ----------
  // 放假：八点起在村里慢慢走，几处轮着待；上学的日子：早上从家门口走到村口。傍晚走回来点灯归 story/tale.js。
  // 他人就是 G.Tale.zhou = { actor, way: off | go（没写是傍晚那趟）, where 正待在哪儿, at 下一处是第几处, stay 还待几秒, hold 见着她停一停 }

  const UP = 8, GO = 9, LATE = 10.5, OUT = 17.4;
  Z.GO = GO;
  const NEAR = 30, REACH = 22, EAR = 110, PAUSE = 2.4, COOL = 7, AGAIN = 9;      // 她走到多近他停下来；动作键够得着多近；说话听得见多远；停几秒；停过多久再停；刚说完话几秒里再点就是换衣裳（像素、秒）
  const STOPS = [
    ['door', (m) => [m.restaurant.door[0].x + 3, m.restaurant.door[0].y + 3]], ['pier', (m) => (m.spots.fisherPier ? [24, 33] : [16, 23])],
    ['off', (m) => [m.spots.home.x + 1, m.spots.home.y + 1]], ['tree', () => [52, 23]], ['off', () => [40, 22]],
  ];
  /** 今天的新鲜事里有他，还没办完：他在那头，别处不再出来一个，也约不走。 */
  Z.busy = (s) => {
    const e = G.Days.today(s), v = s.daily.event, F = G.Days.feast(s), task = (e && e.task) || {};
    if (F && F.who.some((q) => q.key === 'azhou')) return true;
    if (!e || v.st === 'done' || v.st === 'late' || s.clock > (e.until || G.DAY_END)) return false;
    return [e.who, e.with].concat((task.list || [task]).map((t) => t.who)).some((w) => [].concat(w || []).includes('azhou'));
  };
  const near = (a, r) => !!G.player && !G.Town.at && !G.Home.inside && G.dist(G.player.x, G.player.y, a.x, a.y) < r;
  const appear = (at, way) => { const a = G.Actor.create('resident', at.x * TILE + 8, at.y * TILE + 8); G.Tale.zhou = { actor: a, way, where: way, at: 0, stay: 2, hold: 0, cool: 0 }; return G.Tale.zhou; };
  /** 她走近了：停一停，脸朝着她，好说话。返回真是正停着。 */
  function pause(z, dt) {
    if (z.hold > 0) { z.hold -= dt; z.actor.moving = false; if (z.hold <= 0) z.cool = COOL; return true; }
    if (z.cool > 0) { z.cool -= dt; return false; }
    if (!near(z.actor, NEAR)) return false;
    z.hold = PAUSE;
    G.Actor.face(z.actor, G.player.x, G.player.y);
    return true;
  }
  function stroll(z, dt, s) {
    const a = z.actor, m = G.map;
    if (a.path) { if (!pause(z, dt)) G.Actor.update(a, m, dt); return; }
    G.Actor.update(a, m, dt);
    if (near(a, NEAR)) G.Actor.face(a, G.player.x, G.player.y); else a.dir = 'down';
    if ((z.stay -= dt) > 0) return;
    const [where, at] = STOPS[z.at % STOPS.length], [x, y] = at(m), to = G.Map.nearestWalkable(m, x, y, 4);
    z.where = where; z.at++;
    z.stay = 9 + G.hash2(s.day * 9 + z.at, 5) * 9;
    if (to) G.Actor.goTo(a, m, to.x, to.y);
  }
  function daytime(dt, s) {
    const T = G.Tale, d = s.daily.zhou;
    let z = T.zhou;
    if (z && !z.way) z = T.zhou = null;            // 昨晚门口那个，天亮了不算数
    if (G.Town.mate || G.Bath.mate || Z.busy(s)) { if (z && z.way) T.zhou = null; return; }
    if (Z.off(s)) {
      if (s.clock < UP) return;
      stroll(z || appear(G.map.spots.home, 'off'), dt, s);
      return;
    }
    if (d.gone || s.day === s.tale.home || s.clock < GO) return;
    if (!z) {
      if (s.clock > LATE) { d.gone = 1; return; }
      const to = G.map.spots.spawn[0];
      z = appear(G.map.spots.home, 'go');
      if (!G.Actor.goTo(z.actor, G.map, to.x, to.y)) { T.zhou = null; d.gone = 1; return; }
    }
    if (pause(z, dt)) return;
    if (G.Actor.update(z.actor, G.map, dt) !== 'moving') { T.zhou = null; d.gone = 1; }
  }

  const BULKY = ['kite', 'yugan'];               // 背着书箱就腾不出地方的
  /** 他在村里这会儿身上带着什么：[衣裳, 帽子, 手里, 背的拎的…]，照这个给 G.Sprites.him。上学背书箱、装了饭提食盒，傍晚提灯；两只手占满了，手里那样先收着；下雨有伞就撑。 */
  Z.carry = (s) => {
    const z = G.Tale.zhou, { wear, hat, hold, kit } = s.zhou, go = !!z && z.way === 'go', back = !!z && !z.way && !!z.actor.path, bag = [];
    const shelter = G.Year.sky(s) !== '小雨' || wear === 'suo' ? '' : hold && G.HIS[hold].tags.includes('rain') ? hold : Z.has(s, 'youzhi') ? 'youzhi' : '';
    if ((go || back) && kit.shuxiang) bag.push('shuxiang');
    if (back && kit.tideng) bag.push('tideng');
    if ((go || back) && kit.shihe && s.daily.zhou.lunch && !(shelter && bag.includes('tideng'))) bag.push('shihe');
    const full = bag.includes('tideng') && bag.includes('shihe') || bag.includes('shuxiang') && BULKY.includes(hold);
    return [wear, hat, shelter || (full ? '' : hold), ...bag];
  };

  // ---------- 跟他说话 ----------

  let spoke = 0, turn = 0, saw = '';             // 刚说完话还剩几秒；说到第几句了；哪天看见她穿了哪身
  /** 他的衣橱装好了没有：那张面板是开了局才下载的，到了自己改成 true。 */
  Z.panel = false;
  /** 她穿着布庄的新样子，他头一眼瞧见说的；这身今天说过了，是空串。 */
  Z.see = (s) => { const now = s.day + s.bazaar.wear, see = saw !== now && G.ZhouLore.SEE[s.bazaar.wear]; if (see) saw = now; return see || ''; };
  /** 他这会儿说哪一句：先说她身上的新样子，再是今天那顿饭、新置办的用上了，再是随口的。 */
  Z.say = (s) => {
    const z = G.Tale.zhou, d = s.daily.zhou, eve = s.clock >= OUT, fresh = eve && Z.unsaid(s), see = Z.see(s);
    if (see) return see;
    if (d.said && !d.heard) { d.heard = 1; return d.said; }
    if (fresh) { s.zhou.told[fresh] = 1; return G.ZhouLore.KIT[fresh]; }
    return G.ZhouLore.chat(s, eve || !z || !z.way ? 'lamp' : z.where, turn++);
  };
  /** 哪一样带去学里用上了，他还没说过；没有是空串。买的当天他不在学里，第二个上学的日子才说得上。 */
  Z.unsaid = (s) => (Z.off(s) ? '' : Object.keys(s.zhou.kit).find((id) => s.zhou.kit[id] < s.day && !s.zhou.told[id]) || '');
  /** 刚跟他说过话：这会儿再点他，就是要给他换衣裳。since 是说完至少过了几秒。 */
  Z.warm = (since) => spoke > 0 && spoke <= AGAIN - (since || 0);
  /** 点了他一下：刚说过话的，打开他的衣橱（面板装好了才开），返回 true；不然就该他说句话，返回 false。 */
  Z.again = () => {
    const open = spoke > 0 && Z.panel;
    spoke = open ? 0 : AGAIN;
    if (open) G.bus.emit('ui:open', { panel: 'zhou' });
    return open;
  };
  /** 在村里跟他打照面。 */
  Z.greet = (s) => {
    const a = G.Tale.zhou.actor;
    if (Z.again()) return;
    if (near(a, 60)) G.Actor.face(a, G.player.x, G.player.y);
    G.bus.emit('tale:chat', { text: Z.say(s), x: a.x, y: a.y });
  };
  const mod = {
    near(p) {
      const z = G.Tale.zhou, a = z && z.actor;
      return a && !G.Bath.mate && G.dist(p.x, p.y, a.x, a.y) < REACH ? { kind: 'zhou', label: spoke > 0 && Z.panel ? '给他换身衣裳' : '跟阿舟说句话', target: a } : null;
    },
    act() { if (G.Tale.zhou) Z.greet(G.state); },
  };

  /** 每天早上、读档时重新开始。 */
  Z.init = () => { spoke = gap = 0; if (!G.Sim.extras.includes(mod)) G.Sim.extras.push(mod); };
  Z.update = (dt, s) => {
    if (!Z.home(s)) return;
    spoke = Math.max(0, spoke - dt);
    if (!Z.has(s, 'jinshi')) Z.give(s, 'jinshi');
    if (s.clock < OUT) { daytime(dt, s); Z.autoPack(s); Z.kids(dt, s); } else if (G.Tale.zhou && !G.Tale.zhou.actor.path) Z.back(s);
  };
})(globalThis.G = globalThis.G || {});
