// 相册：在哪儿留过影、那天两人穿什么、摆的什么姿势。看的时候照着重画，不存图。不依赖 DOM。
// state.album = {
//   pics { 格子 -> { day 哪天, at 几点, sky 天气, theme 过节挑的哪一样, her [衣裳, 头饰], him [衣裳, 帽子, 手里] | null 他还没回来, pose 姿势, frame 相框, line 第几句题字 } },
//   frames { 相框 -> 1 }, got { 几张的礼 -> 哪天 }
// }
(function (G) {
  'use strict';

  const A = (G.Album = {});
  const slot = (group, name) => ({ group, name }), fest = (name, themes) => ({ group: 'fest', name, themes });
  /**
   * 二十八格：group 是 out 外头 | fest 过节 | home 家里。
   * out 的 town 是在哪一处、sight 是对着那处的哪一景（见各镇 out.sights）；fest 的 themes 是那天能挑的三样 { 代号: 做什么 }，格子是「fest_」加节的代号。
   */
  G.ALBUM = {
    sand_spring: Object.assign(slot('out', '月牙泉边'), { town: 'sand', sight: 'moon' }), sand_crest: Object.assign(slot('out', '沙丘顶上'), { town: 'sand', sight: 'crest' }),
    snow_lake: Object.assign(slot('out', '冻住的湖'), { town: 'snow', sight: 'lake' }), snow_aurora: Object.assign(slot('out', '夜里的光'), { town: 'snow', sight: 'aurora' }),
    maple_bridge: Object.assign(slot('out', '桥心'), { town: 'maple', sight: 'mparch' }), maple_eight: Object.assign(slot('out', '第八盏'), { town: 'maple', sight: 'mpeight' }),
    grove_sea: Object.assign(slot('out', '竹海里头'), { town: 'grove', sight: 'sea' }), grove_panda: Object.assign(slot('out', '跟熊猫'), { town: 'grove', sight: 'nap' }),
    capital_gate: Object.assign(slot('out', '城门洞'), { town: 'capital', sight: 'gate' }), capital_lamps: Object.assign(slot('out', '城墙上的灯'), { town: 'capital', sight: 'lamps' }),
    fest_solstice: fest('冬至', { lamb: '喝一碗羊肉汤', nine: '描一枝九九梅花', stove: '围着炉子烤橘子' }), fest_eve: fest('除夕', { couplet: '贴春联', feast: '两个人的年夜饭', vigil: '守岁' }),
    fest_newyear: fest('新年', { snow: '堆雪人', coin: '塞压岁钱', lion: '看舞狮' }), fest_lantern: fest('元宵', { walk: '提着灯走桥', tangyuan: '分一碗汤圆', rabbit: '扎一只兔子灯' }),
    fest_qingming: fest('清明', { willow: '折柳插门', picnic: '踏青去', swing: '荡秋千' }), fest_dragon: fest('端午', { zongzi: '包粽子', thread: '系五彩绳', herb: '门口挂艾草' }),
    fest_seven: fest('七夕', { star: '看星星', needle: '月下穿针', grape: '葡萄架下偷听' }), fest_moon: fest('中秋', { roof: '爬上屋顶赏月', cake: '分一块月饼', osmanthus: '摘桂花' }),
    reunion: slot('home', '回来那晚'), door: slot('home', '小馆门口'), tree: slot('home', '村口老树底下'), pier: slot('home', '栈桥上'), field: slot('home', '菜地里'),
    room: slot('home', '小屋窗前'), bath: slot('home', '汤泉边'), boat: slot('home', '小灯号船头'), school: slot('home', '学堂门口'), red: slot('home', '大红的一张'),
  };
  /** 相框、底纸：{ name, from }。plain 是素边，谁都有。 */
  G.FRAMES = { plain: { name: '素边' } };

  A.blank = () => ({ pics: {}, frames: {}, got: {} });
  /** 读档时收拾坏的。 */
  A.clean = () => {};
  /** 这一格这会儿为什么照不了；照得了是空串。 */
  A.why = () => '画像先生还没来';
  /** 照下来，收进那一格（原来那张盖掉），发 album:take { slot, first 头一回照 }。o 是 { theme, pose, frame, line }，其余的照眼下的记。 */
  A.take = (s, id, o) => {
    const first = !s.album.pics[id];
    s.album.pics[id] = Object.assign({ day: s.day, at: s.clock, sky: s.daily.weather, theme: '', her: [s.bazaar.wear, s.wear.hat], him: G.Zhou.home(s) ? G.Zhou.on(s) : null, pose: 'side', frame: 'plain', line: 0 }, o);
    G.bus.emit('album:take', { slot: id, first });
  };
  /** 送一样相框；已经有了返回 false。 */
  A.give = (s, frame) => {
    if (!G.FRAMES[frame] || s.album.frames[frame]) return false;
    s.album.frames[frame] = 1;
    G.bus.emit('album:frame', { frame });
    return true;
  };
})(globalThis.G = globalThis.G || {});
