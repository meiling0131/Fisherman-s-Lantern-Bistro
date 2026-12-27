// 小屋的家具：有几件、摆在哪儿、屋里有多温馨。不依赖 DOM。
// state.home = { own: { 家具 -> 手里几件（摆出去的也算）}, put: [{ id, x, y, r 朝哪边, room, off 熄了 }], fix: { 原来的摆设 -> [x, y, r, room] 挪到哪儿 | 0 收起来了 },
//   gate: [一道道月洞门开在第几行], wall 墙纸, floor 地板, top 温馨度到过第几档, view 眼下看着哪一面（见 places/spin.js）}
// 坐标永远按朝北那一面记，不管眼下看着哪面；落地的、铺着的按半格挪。r：0 正（朝着人）、1 朝左、2 背过去、3 朝右；4 是正面左右对翻。正着的不记。
// 挂墙上的，r 是挂在哪面墙：0 北、1 东、2 南、3 西。x 沿着墙从哪儿起（北墙南墙是第几列，东墙西墙是第几行），半格一挪；y 高低，0 上排、1 下排，四分之一一档；
// 东墙、西墙一间有一面，room 记哪一间，正屋的不记。
// 隔墙（家具表里写了 part 的）落地，按整格砌，no 是它的编号。挂在它上头的，room 写「d 加编号」，r 是 0 正面、1 背面，x 从正面看的左头数第几格起：墙怎么挪、怎么转，挂的都不用改。
// state.daily.decor = { bought 今天买的 -> 几件（当天能退）, call 今早来串门的, gave 他放下的是什么, lot 今早给过签没有, got 今天从哪几件里拿过东西 }
(function (G) {
  'use strict';

  const D = (G.Decor = {});

  // ---------- 家具表 ----------
  // on：floor 落地 | rug 铺在地上，能踩 | wall 挂墙 | paper 墙纸 | board 地板。w、h 占几格，tall 比占的格子高出多少像素；挂墙上的是画出来有多高。
  // price 0 是只送不卖。cosy 温馨度。lamp 灯照多远（像素），点着才亮。
  // turn 转得出几个样子：4 正、左、背、右；2 横着、竖着（两头一个样）；5 比四个多一个左右对翻的正面。不写就转不了：圆的、四面一样的。aside 正着放的时候是从侧边画的，头朝右。
  // 整间屋能转着看，前后左右不一样的、长短不一样的都得写 turn，四面也都得有画。
  // cot 小屋几级才买得到。part 是隔墙，most 最多买几件。daily 每天头一回碰，给 [什么, 几份]，那时候说 given。
  // use 碰一下怎样：sit 坐（how：rock 摇、swing 荡、lie 靠）| flip 点着、熄掉 | move 动一阵 | tune 出声 | open 开面板 | rest 躺下歇着 | look 看看
  // say 轮着说的话，可以是函数 (s, o) => 一句话。
  const F = (G.FURNITURE = {});
  /** 查一样东西：家具，或者原来的摆设（G.FIXTURES，见 places/home.js）。 */
  const def = (D.def = (id) => F[id] || G.FIXTURES[id]);
  G.FURN_TABS = [['home', '家常'], ['play', '好玩的'], ['glow', '灯火花草'], ['yard', '院子'], ['rug', '铺的'], ['wall', '墙上'], ['paper', '墙纸'], ['board', '地板']];
  const add = (tab, on, id, name, w, h, tall, price, cosy, text, more) => G.join(F, { [id]: Object.assign({ name, tab, on, w, h, tall, price, cosy, text }, more) });
  D.add = add;                                 // 厢房、院子里的写在 places/furnmore.js，各镇送的写在各镇自己的文件里
  const floor = (tab, ...a) => add(tab, 'floor', ...a);
  const have = (s, it) => s.inv[it] || 0;
  const FLOWER = { winter: '腊梅', spring: '桃花', summer: '荷花', autumn: '桂花' };      // 大瓷瓶里插什么，跟着季节
  D.flower = (s) => FLOWER[G.Year.season(s)] || '桂花';

  // 家常
  floor('home', 'stool', '竹凳', 1, 1, 2, 60, 1, '矮矮一只，坐上去吱一声', { use: 'sit', label: '坐坐', say: ['坐下才觉出，今天走了多少路', '竹凳吱了一声，没散架'] });
  floor('home', 'ricejar', '米缸', 1, 1, 8, 90, 1, '掀开盖子先闻到米香', { use: 'move', label: '看看米', say: [(s) => (have(s, 'rice') ? `缸里还有 ${have(s, 'rice')} 份米` : '米缸见底了，该找货郎了')] });
  floor('home', 'vat', '酱缸', 1, 1, 8, 100, 1, '戴着竹斗笠，慢慢晒', { use: 'move', label: '搅搅酱', say: ['搅了三圈，酱香冒上来了', '再晒两天就成了。昨天也是这么说的'] });
  floor('home', 'teatable', '矮几', 2, 1, 4, 120, 2, '一壶茶，两只杯子', { turn: 4, use: 'move', label: '倒杯茶', say: [(s) => (s.tale.home ? '两只杯子都倒满了' : '给对面那只杯子也倒了一点'), '茶还烫，先捧着暖手'] });
  floor('home', 'bench', '长条凳', 2, 1, 2, 160, 2, '坐得下两个人，得一起起身', { turn: 2, use: 'sit', label: '坐坐', say: ['坐在这一头，另一头翘了翘', '长凳上还空着一半位子'] });
  floor('home', 'mill', '石磨', 2, 1, 8, 300, 3, '推起来轰隆隆的', { turn: 4, use: 'move', label: '推磨', say: ['推了一圈，胳膊比磨盘先停', '磨出小半碗豆面'] });
  floor('home', 'vanity', '妆台', 2, 1, 22, 650, 4, '镜子前头挑一样戴上', { turn: 4, use: 'open', label: '照镜子', open: { panel: 'wear', tab: 'hat' } });
  floor('home', 'stovelet', '小灶台', 2, 1, 16, 700, 4, '自己屋里也能炖口热的', { turn: 4, use: 'flip', label: '生火', lamp: 46, say: ['咕嘟咕嘟，炖上了', '火压下去了，锅还热着'] });
  floor('home', 'bookcase', '书架', 2, 1, 30, 800, 4, '看过的故事都收在这儿', { turn: 4, use: 'open', label: '翻旧事', open: { panel: 'stories' } });
  floor('home', 'screen', '屏风', 3, 1, 24, 1000, 5, '四扇，画着一江春水', { turn: 4, use: 'look', label: '看看', say: ['屏风后头藏得下一个人，也藏得下没叠的衣裳', '画上的船，今天好像往前走了一点'] });
  floor('home', 'daybed', '竹躺椅', 2, 1, 8, 1500, 5, '躺下歇到开门，谁也不催', { turn: 4, aside: 1, use: 'rest', label: '躺一躺', say: ['竹子凉丝丝的，差点睡着', '翻个身，竹椅也跟着翻了个身'] });
  floor('home', 'couch', '贵妃榻', 3, 1, 12, 4200, 8, '软垫绣着缠枝花', { turn: 5, use: 'sit', how: 'lie', label: '靠一靠', say: ['靠上去就不想起来了', '贵妃有没有这么累，不知道'] });
  floor('home', 'curio', '博古架', 2, 1, 32, 5200, 9, '高高低低，全是小玩意儿', { turn: 4, use: 'look', label: '看看', say: ['挪了挪那只小瓶，还是原来那样好看', '有一格空着，留给下回看中的'] });
  // 好玩的
  floor('play', 'rocker', '摇椅', 1, 1, 14, 600, 3, '晃一晃，一天就过去了', { turn: 4, use: 'sit', how: 'rock', label: '摇一摇', say: ['摇一下，听见河水响一下', '再摇三下就起来。真的'] });
  floor('play', 'swing', '秋千', 2, 1, 34, 3600, 7, '屋里荡秋千，脚别踢着灯', { turn: 4, use: 'sit', how: 'swing', label: '荡一荡', say: ['荡到最高，看见了柜子顶上的灰', '脚尖差一点就够着房梁'] });
  floor('play', 'guqin', '琴桌', 2, 1, 6, 2200, 6, '一张老琴，七根弦', { turn: 4, use: 'tune', label: '弹一段', say: ['弹错一个音，好在没人听见', '弦还颤着，隔壁叫了声好'] });
  floor('play', 'chess', '棋桌', 1, 1, 6, 1800, 5, '黑子先走，自己跟自己下', { use: 'move', label: '下一子', say: ['黑子落在角上', '白子不肯让', '黑子围了半边', '白子钻了出去', '数了数，和棋。跟自己下总是和棋'] });
  floor('play', 'loom', '织机', 2, 1, 24, 2600, 6, '咔嗒咔嗒，布就长了', { turn: 4, use: 'move', label: '织几梭', say: ['咔嗒咔嗒，布长了一寸', '线断了一根，接上，看不出来', '又长了一寸，该换蓝线了'] });
  floor('play', 'cattree', '猫爬架', 1, 1, 30, 900, 4, '三层，最高那层归猫', { turn: 4, use: 'look', label: '看看', say: [(s) => (s.cat.home ? '最高那层一圈猫毛，它常来' : '先占个位子，猫总会来的')] });
  floor('play', 'cage', '鸟笼', 1, 1, 26, 420, 2, '里头一只黄雀，爱学人说话', { use: 'tune', label: '逗逗鸟', say: ['它叫了两声，像在说客官里面请', '吹声口哨，它歪着头想了想'] });
  floor('play', 'tank', '鱼缸', 2, 1, 14, 1200, 5, '大集上捞的金鱼住这儿', { turn: 2, use: 'move', label: '喂喂鱼', say: [(s) => (Object.keys(s.bazaar.fish).length ? '撒一把食，全挤过来了' : '缸里是两条小河鱼。大集上能捞金鱼'), '有一条只看，不吃'] });
  floor('play', 'globe', '浑天仪', 2, 1, 20, 7500, 10, '拨一下，满天星跟着转', { turn: 2, use: 'move', label: '拨一拨', say: [(s) => { const n = nextFest(s); return n ? `拨到了：再过 ${n.left} 天是${n.name}` : '铜环转了一圈，停在今天'; }] });
  // 灯火花草
  floor('glow', 'orchid', '兰花', 1, 1, 12, 150, 2, '不声不响开了三朵', { use: 'look', label: '浇点水', say: ['浇了一点水，不敢多', '凑近了才闻得到'] });
  floor('glow', 'brazier', '火盆', 1, 1, 4, 240, 2, '红红一盆炭，围着就暖', { use: 'flip', label: '拨拨炭', lamp: 54, say: ['炭红起来了，埋个红薯正好', '拿灰盖上，明天接着用'] });
  floor('glow', 'bamboo_pot', '一盆竹子', 1, 1, 26, 260, 2, '摆在窗下，影子好看', { use: 'look', label: '看看', say: ['风一过沙沙响，像外头在下雨', '又冒了一根笋，舍不得吃'] });
  floor('glow', 'bonsai', '松盆景', 1, 1, 14, 380, 3, '一棵小松树，比你还老', { use: 'look', label: '剪一剪', say: ['剪了一根枝，又觉得不该剪', '歪得正好，不动它了'] });
  floor('glow', 'censer', '香炉', 1, 1, 14, 1100, 4, '一缕烟，慢慢往上走', { use: 'flip', label: '点炷香', say: ['松香味，屋里一下子静了', '香灭了，味道还在'] });
  floor('glow', 'lantern', '宫灯', 1, 1, 24, 1600, 5, '六面都画着花，暖黄的光', { use: 'flip', label: '点灯', lamp: 64, say: ['灯一亮，墙上开了六朵花', '熄了灯，先不睡'] });
  floor('glow', 'vase', '大瓷瓶', 1, 1, 26, 2800, 6, '插什么花，跟着季节换', { use: 'look', label: '看看花', say: [(s) => `插的是${D.flower(s)}，开得正好`, '青花瓶，半人高，走过去都轻着脚'] });
  floor('glow', 'runlamp', '走马灯', 1, 1, 26, 3000, 7, '点着了，马自己会跑', { use: 'flip', label: '点灯', lamp: 70, say: ['马跑起来了，一圈又一圈', '灯熄了，马停在半路'] });
  floor('glow', 'pond', '假山鱼池', 2, 2, 16, 9000, 12, '水从石头缝里流下来', { turn: 4, use: 'move', label: '喂喂鱼', say: ['鲤鱼一翻身，溅了一袖子水', '水声不大，正好打瞌睡'] });
  // 铺的
  add('rug', 'rug', 'mat', '草席', 2, 2, 0, 80, 1, '自家稻草编的，还有点扎', { turn: 2 });
  add('rug', 'rug', 'bluerug', '蓝印花毯', 3, 2, 0, 900, 4, '蓝底白花，踩上去软', { turn: 2 });
  add('rug', 'rug', 'peonyrug', '牡丹大毯', 4, 3, 0, 4800, 9, '一大朵牡丹，铺开半间屋', { turn: 2 });
  // 墙上
  /** 除夕那天自己写的是哪一副，见 story/daylore.js；没写成是空串。 */
  const verse = (s) => { const q = G.DayLore.COUPLETS[s.days.pick.couplet]; return q ? `${q.up}，${q.down.join('')}` : ''; };
  const wall = (...a) => add('wall', 'wall', ...a);
  wall('chili', '辣椒串', 1, 1, 29, 60, 1, '晒得通红，看着就暖', { use: 'look', label: '看看', say: ['干透了，一碰哗啦响', '少了两只，不知道下了哪锅汤'] });
  wall('hat', '斗笠', 1, 1, 22, 70, 1, '下雨天戴过，晾着', { use: 'look', label: '看看', say: ['戴上照了照，又挂回去', '边上还沾着一片柳叶'] });
  wall('nianhua', '年画', 1, 1, 26, 100, 1, '胖娃娃抱着大鲤鱼', { use: 'look', label: '看看', say: ['胖娃娃年年都这么笑', '那条鲤鱼少说也有八斤'] });
  wall('fan', '大折扇', 2, 1, 22, 300, 3, '打开来，是一江秋水', { use: 'look', label: '看看', say: ['扇面上一江水，一点帆', '太大了，扇不动，只好挂着'] });
  wall('scroll', '字画', 1, 1, 34, 480, 3, '笔是好笔，字也还行', { use: 'look', label: '看看', say: ['上头写着：山月小，人火大', '落款的印章，盖倒了'] });
  wall('tapestry', '挂毯', 2, 1, 33, 1900, 6, '西边来的，骆驼走在月亮下', { use: 'look', label: '看看', say: ['摸着厚墩墩的，挡风', '数了数，一共三峰骆驼'] });
  const part = (id, name, w, price, cosy, text) => add('wall', 'floor', id, name, w, 1, 36, price, cosy, text, { turn: 2, part: true, most: 6, dry: '隔墙砌在屋里才站得稳', use: 'look', label: '敲敲墙', say: ['敲一敲，笃笃的，实心木头', '两面都空着多可惜，挂点什么吧'] });
  part('part3', '隔墙', 3, 1200, 2, '砌在屋子当中，两面都能挂');
  part('part5', '长隔墙', 5, 2400, 3, '隔出一间，墙上又多两大片');
  // 墙纸、地板：买一回，随时换
  const paper = (id, name, price, cosy, text) => add('paper', 'paper', id, name, 0, 0, 0, price, cosy, text);
  paper('w_bamboo', '竹青', 300, 2, '淡淡的绿，画着几竿竹');
  paper('w_peach', '桃花', 900, 3, '粉粉的一墙，春天不走');
  paper('w_cloud', '天青云纹', 2000, 5, '像在云里头过日子');
  paper('w_lotus', '荷塘', 3800, 6, '一池荷叶，藏着两只鹭');
  paper('w_gold', '洒金', 6500, 8, '灯一照，满墙都在闪');
  const board = (id, name, price, cosy, text) => add('board', 'board', id, name, 0, 0, 0, price, cosy, text);
  board('f_ship', '旧船板', 260, 2, '在水上走过三十年');
  board('f_brick', '青砖', 700, 3, '夏天光脚踩，凉到心里');
  board('f_mat', '竹席地', 1500, 4, '一格一格，编得密密的');
  board('f_tile', '花砖', 3200, 6, '四块拼一朵花');
  board('f_lacquer', '红漆木', 6000, 8, '亮得照得见灯');
  // 只送不卖
  floor('home', 'term_screen', '节气屏风', 3, 1, 24, 0, 10, '二十四格，一格一个节气', { turn: 4, use: 'look', label: '看看', say: [(s) => (G.Year.term(s) ? `画到${G.Year.term(s)}这一格，正是今天` : '二十四格，一格是半个月'), '一年的日子，折起来就这么宽'] });
  floor('glow', 'firefly_jar', '萤火瓶', 1, 1, 8, 0, 6, '一闪一闪，夏天在里头', { use: 'move', label: '看看', lamp: 40, say: ['晃一晃，亮了一下，又亮了一下', '瓶口没封，它们自己不走'] });
  floor('play', 'snowman', '小雪人', 1, 1, 10, 0, 5, '进了屋也不化，问它也不说', { turn: 4, use: 'look', label: '碰碰它', say: ['胡萝卜鼻子凉凉的', '它好像比昨天胖了一点'] });
  floor('play', 'ship_model', '小灯号船模', 1, 1, 14, 0, 8, '船头那盏灯真的会亮', { turn: 4, aside: 1, use: 'flip', label: '点船灯', lamp: 34, say: ['船头亮了一豆大的光', '靠岸了，熄灯'] });
  floor('home', 'wine_jar', '一坛酒', 1, 1, 8, 0, 5, '泥封还没开，等人齐', { use: 'look', label: '闻闻', say: ['隔着泥封也闻得到一点', '红纸上写着日子，还早'] });
  floor('home', 'radish_pillow', '萝卜抱枕', 1, 1, 10, 0, 5, '抱着睡，梦里在拔它', { turn: 4, use: 'sit', how: 'lie', label: '抱一抱', say: ['软的。那天可没这么好说话', '叶子戳着下巴，有点痒'] });
  floor('home', 'napa_cushion', '白菜坐垫', 1, 1, 4, 0, 4, '一层一层，坐下去全是叶子', { use: 'sit', label: '坐坐', say: ['坐下去，叶子慢慢合上来', '不能吃，猫试过了'] });
  floor('play', 'melon_stool', '西瓜凳', 1, 1, 6, 0, 5, '切开半个，红瓤朝上', { use: 'sit', label: '坐坐', say: ['坐着凉快，夏天坐到秋天', '数了数籽，每回数都不一样'] });
  floor('home', 'taro_stool', '芋头墩子', 1, 1, 6, 0, 4, '圆墩墩一个，坐不倒', { use: 'sit', label: '坐坐', say: ['晃了三晃，没倒', '毛茸茸的，扎裤子'] });
  floor('glow', 'pumpkin_lamp', '南瓜灯', 1, 1, 12, 0, 7, '掏空了点上灯，一屋子黄', { turn: 4, use: 'flip', label: '点灯', lamp: 58, say: ['灯一亮，它就笑了', '灯灭了，它还在笑'] });
  floor('play', 'wood_horse', '小木马', 1, 1, 14, 0, 8, '三条腿，瘸的那条垫了块木片', { turn: 4, aside: 1, use: 'sit', how: 'rock', label: '摇一摇', say: [(s) => (s.tale.home ? '阿舟说：它原来跑得可快了' : '太小了，坐不下。摸了摸它的耳朵'), '垫着的那块木片，磨得很光'] });
  wall('kid_drawing', '豆包的画', 1, 1, 20, 0, 6, '有姐姐，有鱼，猫最大', { use: 'look', label: '看看', say: ['画上写着：姐姐，鱼，猫。猫最大', '太阳画了两个，说是一个不够暖'] });
  wall('couplet', '春联', 2, 1, 33, 0, 6, '墨是自己磨的', { use: 'look', label: '看看', say: [(s) => verse(s) || '墨早干了，看着还像刚写的', '福字贴倒了，是故意的'] });
  wall('village_photo', '全村合影', 2, 1, 27, 0, 12, '一个不少，都在上头', { use: 'look', label: '看看', say: ['全村都在，有一个在眨眼', '第二排那个，踮着脚'] });
  wall('old_kite', '旧风筝', 2, 1, 32, 0, 6, '线断过，自己又回来了', { use: 'look', label: '看看', say: ['尾巴短了一截，还认得回家的路', '竹骨上刻着一个小小的名字'] });
  wall('sea_chart', '海图', 2, 1, 27, 0, 8, '去过的地方，都点了一盏灯', { use: 'look', label: '看看', say: ['空白的那一角，还没去过', '手指头划过去，三天的水路'] });

  /** 凑成一套，多出来的温馨度。 */
  G.FURN_SETS = [
    { id: 'kitchen', name: '灶前灶后', ids: ['ricejar', 'vat', 'stovelet', 'chili'], cosy: 3 },
    { id: 'dress', name: '梳妆打扮', ids: ['vanity', 'screen', 'censer'], cosy: 4 },
    { id: 'light', name: '满屋灯火', ids: ['brazier', 'lantern', 'runlamp'], cosy: 4 },
    { id: 'rest', name: '怎么歇都行', ids: ['rocker', 'swing', 'daybed', 'couch'], cosy: 5 },
    { id: 'garden', name: '院子搬进屋', ids: ['orchid', 'bamboo_pot', 'bonsai', 'pond'], cosy: 6 },
    { id: 'scholar', name: '琴棋书画', ids: ['guqin', 'chess', 'bookcase', 'scroll'], cosy: 6 },
  ];

  /** 下一个节还有几天：{ name, left }；今天就是，或者故事还没开始，返回 null。 */
  function nextFest(s) {
    for (let k = 1; k <= G.Year.DAYS; k++) { const f = G.Year.fest(s, s.day + k); if (f) return { name: f.name, left: k }; }
    return null;
  }

  // ---------- 第几天起 ----------

  /** 还不能扩建、不能买家具：返回一句话；能了返回空串。哪天放开记在 village/gates.js，早先的存档不拦。 */
  D.wait = (s) => {
    const n = G.Gate.day('cottage') - (G.Year.nth(s) || s.day);
    return !G.Gate.why(s, 'cottage') ? '' : n > 1 ? `再过 ${n} 天，木匠忙完就能上门` : '明天木匠就能上门了';
  };

  /** 这一件还买不得：返回一句话；买得了返回空串。 */
  D.hold = (s, id) => D.wait(s) || ((F[id].cot || 0) > s.buildings.cottage ? '小院盖好了，再来挑这些' : F[id].most && owned(s, id) >= F[id].most ? `${F[id].name}砌了${'零一二三四五六'[F[id].most]}道，够多了` : '');
  /** 家具册有哪几页：院子那页，接了厢房才翻得到。 */
  D.tabs = (s) => G.FURN_TABS.filter(([id]) => id !== 'yard' || s.buildings.cottage >= 4);

  // ---------- 手里几件 ----------

  const owned = (s, id) => Math.max(0, Math.floor(+s.home.own[id]) || 0);
  /** 摆着几件（墙纸、地板：用着就是 1）。 */
  D.placed = (s, id) => (s.home.wall === id || s.home.floor === id ? 1 : s.home.put.reduce((n, q) => n + (q.id === id ? 1 : 0), 0));
  /** 手里还有几件没摆。原来的摆设：收着的、没地方摆的是 1。 */
  D.left = (s, id) => (G.FIXTURES[id] ? (plan(s).spare.includes(id) ? 1 : 0) : Math.max(0, owned(s, id) - D.placed(s, id)));
  D.owns = (s, id) => owned(s, id) > 0;
  /** 一共摆着几件（墙纸、地板不算）。 */
  D.count = (s) => s.home.put.length;
  /** 这样东西摆出来了没有。 */
  D.has = (s, id) => D.placed(s, id) > 0;
  /** 手里没摆的家具，按家具册的次序。 */
  D.bag = (s) => Object.keys(F).filter((id) => D.left(s, id) > 0);
  /** 屋里能布置了没有：能买家具了，或者手里有别人送的。 */
  D.ready = (s) => !D.wait(s) || D.count(s) > 0 || D.bag(s).length > 0;
  /**
   * 家具册的一页，便宜的在前：[{ id, price 0 是送的, left 手里几件, placed 摆着几件（墙纸、地板：用着是 1）, short 还差多少金币, wait 还没到能买的日子 }]。
   * tab 见 G.FURN_TABS，'mine' 是手里没摆的，收着的原来那些摆设在前。送的到了手才列出来。墙纸、地板的头一格 id 是空串：原来那样。
   */
  D.shelf = (s, tab) => {
    const mine = tab === 'mine';
    const row = (id) => {
      const price = F[id].price, paid = !F[id].w && D.owns(s, id);      // 墙纸、地板买一回就够
      return { id, price: paid ? 0 : price, left: D.left(s, id), placed: D.placed(s, id), short: mine || paid ? 0 : Math.max(0, price - s.coins), wait: !mine && !paid && !!D.hold(s, id) };
    };
    const ids = mine ? D.bag(s).filter((id) => F[id].w) : Object.keys(F).filter((id) => F[id].tab === tab && (F[id].price || D.owns(s, id))).sort((a, b) => (F[b].part ? 1 : 0) - (F[a].part ? 1 : 0) || F[a].price - F[b].price);
    const free = (id, left, placed) => ({ id, price: 0, left, placed, short: 0, wait: false }), plain = tab === 'paper' ? s.home.wall : tab === 'board' ? s.home.floor : null;
    return (mine ? plan(s).spare.map((k) => free(k, 1, 0)) : plain === null ? [] : [free('', 0, plain ? 0 : 1)]).concat(ids.map(row));
  };

  /** 送一件家具。 */
  D.give = (s, id, n) => {
    const k = n || 1;
    s.home.own[id] = (s.home.own[id] || 0) + k;
    G.bus.emit('decor:got', { id, n: k });
  };
  /** 买一件，放进手里。买不了返回 false。 */
  D.buy = (s, id) => {
    const f = F[id];
    if (!f || !f.price || D.hold(s, id) || s.coins < f.price || (!f.w && D.owns(s, id))) return false;      // 墙纸、地板买一回就够
    s.coins -= f.price;
    s.home.own[id] = owned(s, id) + 1;
    s.daily.decor.bought[id] = (s.daily.decor.bought[id] || 0) + 1;
    G.bus.emit('decor:buy', { id, cost: f.price });
    return true;
  };
  /** 今天买的，原价退。得先收回手里。 */
  D.canRefund = (s, id) => !!s.daily.decor.bought[id] && D.left(s, id) > 0;
  D.refund = (s, id) => {
    if (!D.canRefund(s, id)) return false;
    s.daily.decor.bought[id]--;
    s.home.own[id] = owned(s, id) - 1;
    G.addCoins(s, F[id].price, false);
    G.bus.emit('decor:refund', { id, cost: F[id].price });
    return true;
  };

  // ---------- 朝哪边 ----------

  /** 转得出几个样子，1 是转不了。 */
  D.turns = (id) => (def(id) && def(id).turn) || 1;
  /** 挂墙上的、挂梁上的。 */
  const pinned = (D.pinned = (id) => { const f = def(id); return !!f && (f.on === 'wall' || f.on === 'beam'); });
  /** 认得的朝向才算数，写坏了的、转不出来的都是正着放。4 谁都认：从前只会左右对翻，那时候翻过的。挂着的是哪面墙。 */
  const facing = (id, r) => (Number.isInteger(r) && r > 0 && (pinned(id) ? r < 4 : r < D.turns(id) || (r === 4 && D.turns(id) === 4)) ? r : 0);
  /** 朝着 r 占几格宽、几格高：侧着的宽高对换，挂着的不换。凡是要知道占多大的，都从这儿拿。 */
  const dims = (D.dims = (id, r) => { const f = def(id); return r % 2 && !pinned(id) ? [f.h, f.w] : [f.w, f.h]; });
  /** 摆着的这件现在朝哪边。i 是 put 里第几个，或者原来的摆设叫什么。 */
  const turned = (D.turned = (s, i) => (G.FIXTURES[i] ? (s.home.fix[i] || [])[2] : (s.home.put[i] || {}).r) || 0);
  /** 说的是不是一道隔墙：room 写成 d1、d2…… */
  const inner = (key) => typeof key === 'string' && key[0] === 'd';
  /** 叫这个名字的隔墙占着哪一块：{ x, y, w, h, r }（朝北那张上的）；没有是 undefined。 */
  const slab = (D.slab = (s, key) => { const q = inner(key) && s.home.put.find((t) => t.no && 'd' + t.no === key), [w, h] = q ? dims(q.id, q.r || 0) : []; return q && { x: q.x, y: q.y, w, h, r: q.r || 0 }; });
  /** 挂着的这件，转到第几面才看得见。q 是 { r, room }，写法同存档。 */
  D.faces = (s, q) => { const b = slab(s, q.room); return b ? ((q.r || 0) * 2 + b.r) % 4 : q.r || 0; };
  /** 同上，说的是摆着的第几个、叫什么的那件。 */
  D.sees = (s, i) => { const v = s.home.fix[i]; return D.faces(s, G.FIXTURES[i] ? (v ? { r: v[2], room: v[3] } : {}) : s.home.put[i] || {}); };
  /** 它的正面冲着哪边，人坐上去脸就朝哪边。o 是屋里的一件。 */
  D.face = (o) => (def(o.id || o.kind).aside ? ['right', 'down', 'left', 'up'] : ['down', 'left', 'up', 'right', 'down'])[o.r || 0];
  // 从前能左右对翻的四件，那时候都记成 1。竹躺椅、小木马是从侧边画的，背过去正好就是对翻；另两样记成 4
  const FLIPPED = { daybed: 2, wood_horse: 2, rocker: 4, couch: 4 };
  /** 只会对翻的时候存的：换成现在的记法，看着和从前一样。 */
  D.recast = (put) => { for (const q of Array.isArray(put) ? put : []) if (q && q.r) { if (FLIPPED[q.id]) q.r = FLIPPED[q.id]; else delete q.r; } };

  // ---------- 摆得下摆不下 ----------

  const meet = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  /** 盖到了哪几格：盖住半格也算一整格。[左, 上, 右, 下)。 */
  const cover = (D.cover = (o) => [Math.floor(o.x), Math.floor(o.y), Math.ceil(o.x + o.w), Math.ceil(o.y + o.h)]);
  /** 站在哪儿够得着：墙上的在它底下（base 是墙根底下那一行，朝北就是第 2 行），落地的四面一圈。 */
  D.around = (o) => {
    const out = [], [x0, y0, x1, y1] = cover(o), row = (y) => { for (let x = x0; x < x1; x++) out.push({ x, y }); };
    if (o.on === 'wall' || o.on === 'beam') { row(o.base || 2); return out; }
    row(y1);
    for (let y = y1 - 1; y >= y0; y--) out.push({ x: x0 - 1, y }, { x: x1, y });
    row(y0 - 1);
    return out;
  };

  const MID = 7;                       // 月洞门两格高，空着的屋子开在第 7、8 行，正当中
  /** 第 x 格在哪一间；墙里、屋外是 undefined。 */
  const room = (p, x) => p.rooms.find((q) => x >= q.x && x < q.x + q.w);
  /** 走得进第 i 间吗。seen 见 flood。 */
  const enters = (p, seen, i) => { const g = p.gates[i - 1], k = g && g.y * p.w + g.x + 1; return !i || !!(seen[k] || seen[k + p.w]); };
  /** 第 i 道月洞门开在哪一行最好：两边都没叫家具挡着、墙上那一截挂的东西最少、离当中最近。{ y, n 门口走得到的有几格, hit 碍着几件挂的 }。 */
  function pick(p, i) {
    const x = p.rooms[i].x - 1, seen = flood(p), { w, h, grid } = p, on = hanging(p, i - 1, 1).concat(hanging(p, i, 3)), off = (y) => Math.abs(y - MID);
    let best = { y: MID, n: 0, hit: 0 };
    for (let y = 3; y < h - 3; y++) {
      const n = [y * w + x, (y + 1) * w + x].reduce((k, c) => k + (seen[c - 1] && !grid[c + 1] ? 1 : 0), 0), hit = on.filter((o) => inway(o, moon(y))).length;
      if (n && (!best.n || hit < best.hit || (hit === best.hit && (n > best.n || (n === best.n && off(y) < off(best.y)))))) best = { y, n, hit };
    }
    return best;
  }
  /** 第 i 间的东墙（r 是 1）、西墙（3）上，挂得低、门洞底下容不得的。 */
  const hanging = (p, i, r) => p.things.concat(p.items).filter((o) => o.on === 'wall' && o.r === r && walled(p, o) === p.rooms[i] && reach(o.id || o.kind, o.y)[1] > LINTEL);
  /** 挂着的在哪一间：北墙、南墙看它在第几列，东墙、西墙看记着的 room；挂在隔墙上的不算哪一间的。 */
  const walled = (p, o) => (inner(o.room) ? null : (o.r || 0) % 2 ? p.rooms.find((q) => q.id === (o.room || 'main')) : room(p, Math.floor(o.x)));
  /** 落地的 o 挨没挨着哪间屋的墙。h 是整张图几格高。 */
  function leans(rooms, h, o) { const q = room({ rooms }, Math.floor(o.x)); return !!q && !q.out && (o.y === 2 || o.y + o.h === h - 1 || o.x === q.x || o.x + o.w === q.x + q.w); }
  /** 要靠着墙放的（暖炉），屋子一接大就不挨墙了：离 at 最近的墙边，靠过去；没有空地方就回老地方。 */
  function hug(s, k, at) { delete s.home.fix[k]; const to = D.spot(s, k, { x: at[0] + 0.5, y: at[1] + 0.5 }); if (to) lay(s, k, to.x, to.y, 0); }
  /** 屋子接大了，头一回进来：把月洞门开在哪儿定下来，往后不变。一处都过不去的先不定，等挪开了再说。墙上新开了门，碍着的、看不见外头了的，取下来收回手里。 */
  D.pierce = (s) => {
    const m = s.home, had = m.gate.length, n = m.put.length;
    for (const [k, v] of Object.entries(m.fix)) if (v && G.FIXTURES[k].back && !leans(G.Home.rooms(s), G.Home.size(s)[1], { x: v[0], y: v[1], w: 1, h: 1 })) hug(s, k, v);
    if (had >= G.Home.rooms(s).length - 1) return;
    for (const g of plan(s).gates.slice(had)) { if (!g.n) break; m.gate.push(g.y); }
    if (m.gate.length === had) return;
    for (const [k, v] of Object.entries(m.fix)) {                // 窗先找个看得见外头的空地方，别去占人家挂着的
      const to = v && G.FIXTURES[k].out && v[2] && judge(plan(s, k), k, ...v) && D.spot(s, k, null, k, 0);
      if (to) lay(s, k, to.x, to.y, 0);
    }
    D.clean(s);
    if (m.put.length < n) G.bus.emit('decor:down', { n: n - m.put.length });
  };

  /**
   * 屋里的格子图。grid 里 0 才走得了：墙是 1，落地的东西一件加 1（半格摆的，两件会盖着同一格）。skip 是正拿在手里的那件（put 里第几个，或者原来的摆设叫什么）。
   * things 是摆着的原来那些，items 是摆着的家具，spare 是收起来的、没地方摆的。
   * rooms 是一间一间（见 G.Home.rooms），gates 是隔着它们的月洞门 { x, y }（两格高，还没定下来的多一个 n）。
   * slabs 是一道道隔墙，写法同 items，拿在手里的也算。open 是这会儿走得到的那几间；kept 是里头门洞已经定下来的，不许再堵上。
   * 后来才添的那几样（小馆升级的、别人送的，挡路的）没挪过就让着家具：地方被占了，或者一摆就堵了路，就先不摆。
   * 拿在手里的那件，原来的地方还给它留着，不叫它们趁机占了。bare：它们一样也不摆，读档时照着看。
   */
  function plan(s, skip, bare) {
    const [w, h] = G.Home.size(s), grid = new Uint8Array(w * h).fill(1), rooms = G.Home.rooms(s), p = { w, h, rows: G.Home.rows(s), rooms, gates: [], open: rooms.slice(0, 1), kept: rooms.slice(0, 1), grid, things: [], items: [], spare: [], have: [], slabs: {} }, later = [], held = [];
    for (const q of rooms) for (let y = 2; y < h - 1; y++) grid.fill(0, y * w + q.x, y * w + q.x + q.w);      // 整张都是墙，一间一间掏出来
    for (const d of G.Home.doors(s)) grid[d.y * w + d.x] = 0;
    const show = (list, o) => { list.push(o); press(p, o, 1); };
    for (const t of G.Home.layout(s)) {
      p.have.push(t.kind);
      const soft = !t.moved && t.on === 'floor' && (t.lv || t.when);
      if (t.kind === skip) { if (!t.off && !soft) held.push(t); } else if (t.off) p.spare.push(t.kind); else if (soft) later.push(t); else show(p.things, t);
    }
    s.home.put.forEach((q, i) => { const f = F[q.id]; if (!f) return; const [w, h] = dims(q.id, q.r), o = { i, id: q.id, on: f.on, x: q.x, y: q.y, w, h, r: q.r || 0 }; if (q.room) o.room = q.room; if (q.no) p.slabs['d' + q.no] = o; if (i === skip) held.push(o); else show(p.items, o); });
    for (let i = 1; i < rooms.length; i++) {
      const y = s.home.gate[i - 1], x = rooms[i].x - 1, g = y ? { x, y } : Object.assign({ x }, pick(p, i));
      p.gates.push(g);
      grid[g.y * w + x] = grid[(g.y + 1) * w + x] = 0;
    }
    if (rooms.length > 1) { const seen = flood(p); p.open = rooms.filter((_, i) => enters(p, seen, i)); p.kept = p.open.filter((q) => q === rooms[0] || s.home.gate[rooms.indexOf(q) - 1]); }
    for (const o of held) press(p, o, 1);
    for (const t of later) {
      const fits = !bare && clear(p, t) && !held.some((o) => o.on === 'floor' && meet(o, t));
      if (fits) show(p.things, t);
      if (fits && !stuck(p)) continue;
      if (fits) { p.things.pop(); press(p, t, -1); }
      p.spare.push(t.kind);
    }
    for (const o of held) press(p, o, -1);
    return p;
  }
  D.plan = plan;
  /** 落地的一件压在格子上（v 是 1）、拿开（-1）。 */
  function press(p, o, v) {
    if (o.on !== 'floor') return;
    const [x0, y0, x1, y1] = cover(o);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) p.grid[y * p.w + x] += v;
  }
  /** 这块地方没跟别的落地的叠着。 */
  const clear = (p, o) => !p.things.some((t) => t.on === 'floor' && meet(t, o)) && !p.items.some((t) => t.on === 'floor' && meet(t, o));
  /** 从门里头走一遍，走得到的格子是 1。门槛不算，一站上去就出门了。 */
  function flood(p) {
    const { w, h, grid } = p, seen = new Uint8Array(w * h), start = (h - 2) * w + 4, q = grid[start] ? [] : [start];
    if (q.length) seen[start] = 1;
    for (let k = 0; k < q.length; k++) for (const d of [1, -1, w, -w]) { const n = q[k] + d; if (n < (h - 1) * w && !grid[n] && !seen[n]) { seen[n] = 1; q.push(n); } }
    return seen;
  }
  D.flood = flood;
  /** 占上 o 这一块，走得到的地方会不会断开：贴着它的那一圈，走得到的格子连成一溜，就断不开，不用重新走一遍。 */
  function splits(p, o, seen) {
    const [x0, y0, x1, y1] = cover(o), ring = [];
    for (let x = x0 - 1; x < x1; x++) ring.push((y0 - 1) * p.w + x);
    for (let y = y0 - 1; y < y1; y++) ring.push(y * p.w + x1);
    for (let x = x1; x > x0 - 1; x--) ring.push(y1 * p.w + x);
    for (let y = y1; y > y0 - 1; y--) ring.push(y * p.w + x0 - 1);
    return ring.reduce((n, k, i) => n + (seen[k] && !seen[ring[(i || ring.length) - 1]] ? 1 : 0), 0) > 1;
  }
  /** 原来的摆设里有哪样走不到了、哪一间进不去了，返回它的名字；都走得到是空串。墙上的不用走到跟前，地上的斜着够得着也行，只有床得从边上下来。o 是刚压上去的那件，was 是压上去以前走得到的格子。 */
  function stuck(p, o, was) {
    const seen = o && !splits(p, o, was) ? was.map((v, k) => (v && !p.grid[k] ? 1 : 0)) : flood(p), ok = (t) => seen[t.y * p.w + t.x];
    const corner = (t) => { const [x0, y0, x1, y1] = cover(t); return t.kind !== 'bed' && [x0 - 1, x1].some((x) => ok({ x, y: y0 - 1 }) || ok({ x, y: y1 })); };
    const bad = p.things.find((t) => t.on === 'floor' && p.kept.includes(room(p, Math.floor(t.x))) && !D.around(t).some(ok) && !corner(t))      // 本来就走不到的那间，不拿它拦着别的
      || p.kept.find((q) => !enters(p, seen, p.rooms.indexOf(q)));
    return bad ? bad.name : '';
  }

  const DOOR = 4, POSTERN = 43;        // 正门、院门开在第几列
  /** 挂着的从多高挂到多高，按排算（0 是上排的顶、2 是下排的底）：画多高就占多高，占一排的最多算一排。 */
  const reach = (id, y) => { const f = def(id), mid = y + f.h / 2, half = Math.min((f.tall || 28) / 2 / G.Home.ROW, f.h / 2); return [mid - half, mid + half]; };
  const LINTEL = 1;                    // 门有一排高：上排照样挂，下排得让开
  /** 门在墙上占从哪儿到哪儿：月洞门开在第 y 行的，大门。 */
  const moon = (y) => [y - 0.5, y + 2.5], GATE = [DOOR - 0.5, DOOR + 1.5], inway = (o, [a, b]) => o.x < b && a < o.x + o.w;
  /** 挂在 r 这面墙上不行的原因。q 是哪一间。 */
  function hangs(p, id, o, q) {
    const f = def(id), i = p.rooms.indexOf(q), inner = o.r === 1 ? p.gates[i] : o.r === 3 ? p.gates[i - 1] : null, [top, foot] = reach(id, o.y);
    if (f.on === 'beam') return o.y ? '这串灯挂在梁上' : '';
    if (o.y < 2 - p.rows || o.y + f.h > 2) return '这件要挂在墙上';
    if (f.out && inner) return f.out;
    if (foot > LINTEL && ((inner && inner.n == null && inway(o, moon(inner.y))) || (o.r === 2 && q === p.rooms[0] && inway(o, GATE)))) return '这儿是门';
    const over = (t) => t.on === 'wall' && (t.r || 0) === o.r && walled(p, t) === q && t.x < o.x + o.w && o.x < t.x + t.w && ((k) => k[0] < foot && top < k[1])(reach(t.id || t.kind, t.y));
    return p.things.some(over) || p.items.some(over) ? '墙上这儿挂着东西了' : '';
  }
  /** 挂在叫 key 的那道隔墙上不行的原因：只有一排高，r 是 0 正面、1 背面。 */
  function mounts(p, id, o, key) {
    const f = def(id), b = p.slabs[key];
    if (f.out) return f.out;
    if (!b) return '那道隔墙不在了';
    if (f.on !== 'wall' || f.h > 1 || o.y !== 1) return '隔墙矮，这么挂挂不住';
    if (o.r > 1 || o.x < 0 || o.x + o.w > Math.max(b.w, b.h)) return '出了这道隔墙';
    const over = (t) => t.room === key && (t.r || 0) === o.r && t.x < o.x + o.w && o.x < t.x + t.w;
    return p.things.some(over) || p.items.some(over) ? '墙上这儿挂着东西了' : '';
  }
  const grid = (v, step) => typeof v === 'number' && Number.isInteger(v / step);
  /** 照着格子图说：朝着 r 摆在这儿不行的原因，摆得下是空串。inn 是挂在哪一间的东墙、西墙上。 */
  function judge(p, id, x, y, r, inn) {
    const f = def(id), up = pinned(id), side = up && r % 2 === 1, whole = f && f.part ? 1 : 0.5;
    if (!f || !f.w) return '这件不是摆的';
    if (f.kind && !p.have.includes(f.kind)) return '还没有这件';
    if (!grid(x, whole) || !grid(y, up ? 0.25 : whole)) return '没对准格子';
    const [w, h] = dims(id, r), o = { x, y, w, h, r, on: f.on, name: f.name, kind: f.kind };
    if (up && inner(inn)) return mounts(p, id, o, inn);
    if (side ? x < 2 || x + w > p.h - 1 : x < 1 || x + w > p.w - 1 || y + h > p.h - 1) return '出了屋子';
    const q = side ? p.rooms.find((t) => t.id === (inn || 'main')) : room(p, Math.floor(x));
    if (!q || (!side && x + w > q.x + q.w)) return '中间隔着一道墙';
    if (up && q.out) return '院子里没有墙挂';
    if (f.dry && q.out) return f.dry;
    if (f.yard && !q.out) return f.yard;
    if (up) return hangs(p, id, o, q);
    if (y < 2) return '这件要摆在地上';
    if (f.on === 'rug') return !f.kind && p.items.some((t) => t.on === 'rug' && meet(t, o)) ? '这儿铺着毯子了' : '';      // 原来那块圆毯垫在别的底下也行
    if (f.back && !leans(p.rooms, p.h, o)) return f.back;
    if (!clear(p, o)) return '这儿有东西了';
    if (p.rooms.some((k) => (k === p.rooms[0] || k.out) && meet(o, { x: k.out ? POSTERN : DOOR, y: p.h - 2, w: 1, h: 1 }))) return '门口得留着';
    if (f.kind && !p.open.includes(q)) return `还走不到${q.name}`;
    const was = p.seen || (p.seen = flood(p));                    // 这张图摆着这些的时候走得到哪儿，一回走遍，后头挨个试地方都用它
    press(p, o, 1);
    if (f.kind) p.things.push(o);                                  // 原来的摆设，自己也得走得到
    const lost = stuck(p, o, was);
    if (f.kind) p.things.pop();
    press(p, o, -1);
    return lost ? `这么摆，就走不到${lost}了` : '';
  }
  /** 正拿着的是哪件：没说的话，原来的摆设就是它自己（只有一样）。 */
  const self = (id, skip) => (skip == null && G.FIXTURES[id] ? id : skip);
  /** 没说朝哪边，就照它现在的。 */
  const way = (s, id, skip, r) => (def(id) ? facing(id, r == null ? turned(s, self(id, skip)) : r) : 0);
  /** 这件朝着 r 摆在 (x, y) 行不行：不行返回一句话，行是空串。skip：正拿着的那件，见 plan；room：挂在哪一间的东墙、西墙上。 */
  D.why = (s, id, x, y, skip, r, room) => judge(plan(s, self(id, skip)), id, x, y, way(s, id, skip, r), room);
  /** 哪儿行，给布置界面画格子、找空地方：[{ x, y, room }]，都是摆得下的左上角，半格一挪。挂着的只看 r 那面墙。 */
  D.spots = (s, id, skip, r) => {
    const p = plan(s, self(id, skip)), out = [], f = def(id), k = way(s, id, skip, r);
    if (!f || !f.w) return out;
    const [w, h] = dims(id, k), up = pinned(id), side = up && k % 2 === 1;
    const sweep = (x0, x1, y0, y1, step, room) => { for (let y = y0; y <= y1; y += step) for (let x = x0; x <= x1; x += 0.5) if (!judge(p, id, x, y, k, room)) out.push(room && room !== 'main' ? { x, y, room } : { x, y }); };
    const [y0, y1] = f.on === 'beam' ? [0, 0] : [2 - p.rows, 2 - h];
    if (side) for (const q of p.rooms) { if (!q.out) sweep(2, p.h - 1 - w, y0, y1, 0.25, q.id); }
    else if (up) sweep(1, p.w - 1 - w, y0, y1, 0.25);
    else sweep(1, p.w - 1 - w, 2, p.h - 1 - h, 0.5);
    return out;
  };
  /** 隔墙上哪儿挂得下：[{ x, y, r, room }]，半格一挪，一道一道从左头数起，整格的在前。v 是只要第 v 面看得见的，不写都要。 */
  D.slots = (s, id, skip, v) => {
    const p = plan(s, self(id, skip)), f = def(id), out = [];
    if (!f || f.on !== 'wall') return out;
    for (const room of Object.keys(p.slabs)) for (const r of [0, 1]) {
      if (v != null && D.faces(s, { r, room }) !== v) continue;
      for (const from of [0, 0.5]) for (let x = from; x + f.w <= Math.max(p.slabs[room].w, p.slabs[room].h); x++) if (!judge(p, id, x, 1, r, room)) out.push({ x, y: 1, r, room });
    }
    return out;
  };
  /** 离 near（默认屋子正中，挂着的先挑下排）最近的空地方；没有返回 null。只说个大概的（没给 near，或者 near.whole）先挑整格上的，好对齐；不然一样近的才整格优先。 */
  D.spot = (s, id, near, skip, r) => {
    const k = way(s, id, skip, r), [w, h] = G.Home.size(s), [fw, fh] = def(id) ? dims(id, k) : [1, 1], at = near || { x: (pinned(id) && k % 2 ? h : w) / 2, y: h / 2, whole: 1 }, half = at.whole ? 2 : 1e-3;
    let best = null, bestD = Infinity;
    for (const q of D.spots(s, id, skip, r)) {
      const d = G.dist(q.x + fw / 2, q.y + fh / 2, at.x, at.y) + (q.x % 1 ? half : 0) + (q.y % 1 ? half : 0) + (at.room && (q.room || 'main') !== at.room ? 99 : 0);
      if (d < bestD - 1e-9) { bestD = d; best = q; }
    }
    return best;
  };
  /** 再转一下朝哪边：转完一圈回到正着的。 */
  const next = (D.twist = (id, r) => (r >= D.turns(id) ? 1 : (r + 1) % D.turns(id)));
  /**
   * 摆在 at { x, y, r } 的这件再转一下，落在哪儿：{ x, y, r }。绕着自己的正中转；转过来放不下，就挪到最近放得下的那格。
   * 屋里没有一处放得下，返回 null。skip 同上。
   */
  D.spin = (s, id, at, skip) => {
    const [w, h] = dims(id, at.r), r = next(id, at.r || 0), [w2, h2] = dims(id, r);
    const x = at.x + Math.trunc((w - w2) / 2), y = at.y + Math.trunc((h - h2) / 2);
    const to = D.why(s, id, x, y, skip, r) ? D.spot(s, id, { x: at.x + w / 2, y: at.y + h / 2 }, skip, r) : { x, y };
    return to && { x: to.x, y: to.y, r };
  };

  // ---------- 摆、挪、转、收 ----------

  /** 屋里变了样：温馨度到了新的一档、凑齐了一套，说一声。before 是变之前凑齐的套数。 */
  function changed(s, before) {
    for (const q of D.sets(s)) if (q.full && !before.includes(q.id)) G.bus.emit('decor:set', { id: q.id, name: q.name, cosy: q.cosy });
    const t = D.tier(s);
    if (t > s.home.tier) { s.home.tier = t; G.bus.emit('decor:tier', { tier: t, need: D.TIERS[t - 1].need, text: D.TIERS[t - 1].text }); }
  }
  const full = (s) => D.sets(s).filter((q) => q.full).map((q) => q.id);

  /** 从手里摆出去。摆不下、手里没有，返回 false。 */
  D.put = (s, id, x, y, r, room) => {
    if (D.left(s, id) < 1 || D.why(s, id, x, y, null, r || 0, room)) return false;
    const before = full(s);
    if (!G.FIXTURES[id]) s.home.put.push(F[id].part ? { id, no: number(s) } : { id });
    lay(s, G.FIXTURES[id] ? id : s.home.put.length - 1, x, y, facing(id, r), room);
    G.bus.emit('decor:put', { id, x, y, n: D.count(s) });
    changed(s, before);
    return true;
  };
  /** 新砌的隔墙编几号：比现有的都大。 */
  const number = (s) => 1 + s.home.put.reduce((n, q) => Math.max(n, q.no || 0), 0);
  /** 记下这件在哪儿、朝哪边。 */
  function lay(s, i, x, y, r, room) {
    const inn = pinned(which(s, i)) && (inner(room) || (r % 2 && room && room !== 'main')) ? room : '';
    if (G.FIXTURES[i]) { s.home.fix[i] = inn ? [x, y, r, inn] : r ? [x, y, r] : [x, y]; return; }
    const q = Object.assign(s.home.put[i], { x, y });
    if (r) q.r = r; else delete q.r;
    if (inn) q.room = inn; else delete q.room;
  }
  /** 第几个、叫什么的那件，是什么；没摆着的是空串。 */
  const which = (s, i) => (G.FIXTURES[i] ? i : (s.home.put[i] || {}).id || '');
  /** 挪个地方，没说朝哪边就照旧。i 是 put 里第几个，或者原来的摆设叫什么。 */
  D.move = (s, i, x, y, r, room) => {
    const id = which(s, i);
    if (!id || D.why(s, id, x, y, i, r, room)) return false;
    lay(s, i, x, y, way(s, id, i, r), room);
    G.bus.emit('decor:move', { id, x, y });
    return true;
  };
  /** 转个向：正、左、背、右一下一下来。转过来放不下就近挪一挪；没有地方就不动，返回 false。 */
  D.turn = (s, i) => {
    const id = which(s, i), at = id && D.turns(id) > 1 && (G.FIXTURES[id] ? plan(s).things.find((t) => t.kind === id) : s.home.put[i]), to = at && D.spin(s, id, at, i);
    if (!to) return false;
    lay(s, i, to.x, to.y, to.r);
    G.bus.emit('decor:turn', { id, x: to.x, y: to.y, r: to.r });
    return true;
  };
  /** 收回手里。i 同上；原来的摆设里只能挪的那几样收不了。 */
  D.take = (s, i) => {
    const fix = G.FIXTURES[i], q = fix ? plan(s).things.find((t) => t.kind === i && !t.keep) && { id: i } : s.home.put[i];
    if (!q) return false;
    if (fix) s.home.fix[i] = 0; else s.home.put.splice(i, 1);
    G.bus.emit('decor:take', { id: q.id, n: D.count(s) });
    if (q.no) bare(s, 'd' + q.no);
    return true;
  };
  /** 隔墙没了：挂在上头的都收回手里，说一声几件。 */
  function bare(s, key) {
    const m = s.home, n = m.put.length, put = m.put.filter((q) => q.room !== key), fix = Object.keys(m.fix).filter((k) => m.fix[k] && m.fix[k][3] === key);
    m.put.splice(0, n, ...put);
    for (const k of fix) m.fix[k] = 0;
    if (n - put.length + fix.length) G.bus.emit('decor:down', { n: n - put.length + fix.length, why: 'part' });
  }
  /** 换墙纸、换地板。空串是原来那样。 */
  D.paint = (s, on, id) => {
    const slot = on === 'paper' ? 'wall' : 'floor';
    if (id && (!F[id] || F[id].on !== on || !D.owns(s, id))) return false;
    const before = full(s);
    s.home[slot] = id || '';
    G.bus.emit('decor:paint', { id: id || '', on });
    changed(s, before);
    return true;
  };

  /** 读档时理一遍：不认识的、摆在墙里的、叠在一起的、堵了路的，收回手里；原来的摆设回老地方。 */
  D.clean = (s) => {
    const m = s.home, own = {}, fix = {}, off = {}, why = (id, x, y, skip, r, room) => judge(plan(s, skip, true), id, x, y, r, room);
    m.view = [1, 2, 3].includes(m.view) ? m.view : 0;
    for (const [k, v] of Object.entries(m.fix)) if (G.FIXTURES[k] && (v === 0 ? !G.FIXTURES[k].keep : Array.isArray(v) && v.length > 1 && v.length < 5)) fix[k] = v && inner(v[3]) ? [v[0], v[1], facing(k, v[2]), v[3]] : v && !facing(k, v[2]) ? v.slice(0, 2) : v;
    for (const [id, n] of Object.entries(m.own && typeof m.own === 'object' ? m.own : {})) if (Math.floor(+n) > 0) own[id] = Math.floor(+n);
    const list = (Array.isArray(m.put) ? m.put : []).filter((q) => q && typeof q === 'object' && F[q.id]), isPart = (q) => !!F[q.id].part;
    m.own = own; m.put = []; m.fix = fix;
    m.gate = Array.isArray(m.gate) && m.gate.every((y) => Number.isInteger(y) && y > 2 && y < 13) ? m.gate.slice(0, G.Home.rooms(s).length - 1) : [];
    const nos = new Set(), nth = new Map(), keep = (q, k) => { nth.set(k, list.indexOf(q)); m.put.push(k); };
    for (const q of list.filter(isPart)) {                          // 隔墙先砌好，挂在上头的才有地方挂
      const r = facing(q.id, q.r);
      if (why(q.id, q.x, q.y, null, r)) continue;
      let no = Number.isInteger(q.no) && q.no > 0 && q.no < 1e6 ? q.no : 1;
      while (nos.has(no)) no++;
      nos.add(no);
      keep(q, Object.assign({ id: q.id, no, x: q.x, y: q.y }, r ? { r } : null));
    }
    for (const k of Object.keys(fix).reverse()) if (fix[k] && why(k, fix[k][0], fix[k][1], k, fix[k][2] || 0, fix[k][3])) { if (G.FIXTURES[k].back) off[k] = fix[k]; delete fix[k]; }      // 都照记下的摆好了，再一样样看
    for (const q of list) {
      const r = facing(q.id, q.r);
      if (isPart(q) || why(q.id, q.x, q.y, null, r, q.room)) continue;
      const k = { id: q.id, x: q.x, y: q.y };
      if (r) k.r = r;
      if (q.room && pinned(q.id) && (r % 2 || inner(q.room))) k.room = q.room;
      if (q.off && F[q.id].use === 'flip') k.off = 1;
      if (G.ALBUM[q.pic]) k.pic = q.pic;      // 相框里挂的是哪一格相片，见 places/album.js
      keep(q, k);
    }
    m.put.sort((a, b) => nth.get(a) - nth.get(b));                 // 先后还照原来的
    for (const [k, at] of Object.entries(off)) hug(s, k, at);
    for (const k of m.put) own[k.id] = Math.max(own[k.id] || 0, D.placed(s, k.id));
    if (!(F[m.wall] && F[m.wall].on === 'paper' && own[m.wall])) m.wall = '';
    if (!(F[m.floor] && F[m.floor].on === 'board' && own[m.floor])) m.floor = '';
    m.top = G.clamp(Math.floor(+m.top) || 0, 0, WAS.length);
    m.tier = Math.max(G.clamp(Math.floor(+m.tier) || 0, 0, D.TIERS.length), D.tier(s));      // 从前摆到的，不重新报一遍
  };

  // ---------- 温馨度 ----------

  /** 每一档的好处，一档两样。 */
  D.TIERS = [
    { need: 25, text: '睡得足管到下午两点；三天有一位来串门' },
    { need: 70, text: '睡得足走路快三成；五天多一支签' },
    { need: 150, text: '客人小费多半成；隔天就有人来串门' },
    { need: 280, text: '睡得足管到天黑；点过渔火还留三成' },
    { need: 420, text: '客人小费多一成；来串门的带双份' },
    { need: 600, text: '三天就有一支签；客人更肯等' },
  ];
  // 从前分七档，各要几点；home.top 记着更新以前到过第几档。里头有三样后来要的点数高了：到手的不收回，照从前的点数算
  const WAS = [10, 25, 45, 70, 100, 150, 280], OLD = { 1: '睡得足管到下午两点', 3: '睡得足走路快三成', 5: '客人小费多半成' };
  /** 各套凑了几件：[{ id, name, ids, cosy, n, full }]。 */
  D.sets = (s) => {
    const tabs = D.tabs(s).map(([id]) => id);      // 家具册里还翻不到的那几套，先不列
    return G.FURN_SETS.filter((q) => q.ids.every((id) => tabs.includes(F[id].tab))).map((q) => { const n = q.ids.filter((id) => D.has(s, id)).length; return Object.assign({}, q, { n, full: n === q.ids.length }); });
  };
  /** 屋里有多温馨：一样摆两件，第二件算一半，再多就不算了。 */
  D.cosy = (s) => {
    const n = {};
    let sum = 0;
    for (const { id } of s.home.put) {
      const f = F[id];
      if (!f) continue;
      n[id] = (n[id] || 0) + 1;
      sum += n[id] === 1 ? f.cosy : n[id] === 2 ? Math.floor(f.cosy / 2) : 0;
    }
    for (const id of [s.home.wall, s.home.floor]) if (F[id]) sum += F[id].cosy;
    for (const q of G.FURN_SETS) if (q.ids.every((id) => n[id])) sum += q.cosy;
    return sum;
  };
  /** 到了第几档（0–6）。 */
  D.tier = (s) => { const c = D.cosy(s); return D.TIERS.filter((t) => c >= t.need).length; };
  /** 下一档：{ need, left 还差多少, text }；到头了返回 null。 */
  D.next = (s) => { const c = D.cosy(s), t = D.TIERS.find((q) => c < q.need); return t ? { need: t.need, left: t.need - c, text: t.text } : null; };
  const at = (s, n) => D.tier(s) >= n, old = (s, k) => s.home.top >= k && D.cosy(s) >= WAS[k - 1];
  /** 从前拿到手、照如今的档还不该有的那几样，一样一句。 */
  D.kept = (s) => Object.keys(OLD).filter((k) => old(s, k) && !at(s, (+k + 1) / 2)).map((k) => OLD[k]);

  /** 睡得足：走路快几成、管到几点。 */
  D.rest = (s) => {
    const base = G.Home.REST, n = D.tier(s), more = s.daily.bath.warm ? G.Bath.MORE : 0;      // 昨晚泡透了：不更快，多管两个钟头
    return { boost: n >= 2 || old(s, 3) ? 1.3 : base.boost, until: (n >= 4 ? 18 : n || old(s, 1) ? 14 : base.until) + more };
  };
  const TILL = { 12: '中午', 14: '下午两点', 16: '下午四点', 18: '天黑', 20: '夜里八点' };
  /** 睡得足的那句话，给早上的飘字和睡觉面板用。 */
  D.restText = (s) => { const r = D.rest(s); return `${TILL[r.until]}前走路快${r.boost > 1.25 ? '三' : '两'}成`; };
  D.TIP = 0.05;                        // 小费多半成，再往上是一成，至少多 1 金币
  D.tip = (s, tip) => { const k = at(s, 5) ? 2 : at(s, 3) || old(s, 5) ? 1 : 0; return tip > 0 && k ? tip + Math.max(1, Math.round(tip * D.TIP * k)) : tip; };
  /** 点过渔火，灯笼里还留多少。 */
  D.ember = (s) => (at(s, 4) ? 30 : 0);
  /** 客人的耐心多几倍。 */
  D.patience = (s) => (at(s, 6) ? 1.1 : 1);

  // ---------- 早上：来串门的、多一支签 ----------

  // need：来过店里几回才算熟。gift：带什么、几份。鱼篓装不下的时候，换成 other，说 swap。
  const FOLK = [
    { id: 'father', name: () => G.Story.FATHER, seed: 131, gift: ['shrimp', 4], bye: '后河刚捞的虾，还在蹦', other: ['veg', 4], swap: '你那鱼篓满得，虾都挤不进去。给把青菜' },
    { id: 'xiaoman', name: () => '行商小满', seed: 524, need: 1, gift: ['spice', 5], bye: '多带了一包香料，压得肩膀疼' },
    { id: 'yunjie', name: () => '食客云姐', seed: 879, need: 1, gift: ['veg', 6], bye: '集上的菜水灵，顺手多买了一把' },
  ];
  // 看见屋里的家具说一句
  const REMARK = {
    rocker: '这摇椅借我摇三下，就三下', swing: '这么大个人了，屋里还架秋千。让我试试', tank: '你家的鱼，比我还胖', guqin: '弹一段？算了，刚吃饱',
    chess: '这盘棋，黑子快输了', bookcase: '这么多书，都看过？', screen: '屏风后头……没藏人吧？', loom: '这布结实，做围裙正好', cage: '它刚才是不是叫我名字了？',
    pond: '屋里还有座山。你真行', runlamp: '这马跑一早上了，不累吗？', vase: '我把手背着，你放心', couch: '坐一下行吗？躺一下行吗？',
    globe: '这个圈套圈的，能算哪天下雨不？', stovelet: '在屋里也开火？那我中午再来', daybed: '你忙你的，我躺一会儿', brazier: '火盆里是不是埋了红薯？',
    kang: '炕热着呢？那我不走了', treasure: '九个格子，够摆一辈子', eight_table: '坐得下八个人，我去喊他们？', desk: '字写得真……认真', puppet: '再演一遍！这回让他赢',
    hammock: '我躺上去，它不会翻吧？', arbor: '葡萄熟了，喊我一声', henhouse: '它是不是不喜欢我？', pinwheel: '让我吹一口，就一口', stone_table: '石凳凉，我先垫个手', string_lights: '晚上点起来，准好看',
    cattree: '这架子我爬得上去吗？', wine_jar: '这坛酒，什么时候开？', kid_drawing: '画得真好。猫是不是画大了？', village_photo: '哎，我在这儿！眼睛闭上了', snowman: '屋里这么暖，它怎么不化？',
    curio: '哪件最贵？我离它远点', orchid: '花开了，也不喊我来看', mill: '磨豆子叫我，我力气大', teatable: '有茶？那我不客气了',
  };
  const PLAIN = ['你这屋子，越来越像个家了', '路过，看见灯亮着就进来了', '鞋上有泥，我就站这儿', '屋里真暖和，我都不想走了'];

  /** 看见这件说什么；没话是空串。 */
  D.remark = (id) => REMARK[id] || '';
  /** 来的是谁、长什么样（seed 是长相的编号，job 是手上的差事）、说什么、带了什么。同一天怎么读档都是同一位。 */
  D.caller = (s) => {
    const k = s.daily.decor.call;
    if (!k) return null;
    const one = k[0] === 'r' ? s.residents.find((r) => 'r' + r.id === k) : null, f = FOLK.find((q) => q.id === k);
    const bed = G.Home.layout(s)[0], home = G.Home.rooms(s).find((q) => bed.x >= q.x && bed.x < q.x + q.w), seen = s.home.put.filter((q) => REMARK[q.id] && home && q.x >= home.x && q.x < home.x + home.w).map((q) => q.id), pick = Math.floor(G.hash2(s.day, 91) * 997);
    const near = seen.length ? seen[pick % seen.length] : '';
    const two = at(s, 5) ? 2 : 1, some = ([it, n]) => [it, n * two];      // 带双份
    if (one) return { id: k, name: one.name, seed: one.look, job: one.job || '', gift: some(['wood', 8]), near, lines: [near ? REMARK[near] : PLAIN[pick % PLAIN.length], '劈柴多出来的，放门口了'] };
    if (!f) return null;
    const gave = s.daily.decor.gave, swap = f.other && (gave ? gave === f.other[0] : G.fishCount(s) + f.gift[1] * two > G.fishCap(s));
    return { id: k, name: f.name(), seed: f.seed, gift: some(swap ? f.other : f.gift), near, lines: [near ? REMARK[near] : PLAIN[pick % PLAIN.length], swap ? f.swap : f.bye] };
  };
  /** 翻到第二天早上：只改数据，记下今早谁来。东西等醒来那一刻再给。 */
  D.morning = (s) => {
    if (!at(s, 1) || s.day % (at(s, 3) ? 2 : 3) !== 1 || s.daily.decor.call) return;
    const pool = FOLK.filter((q) => (s.regulars[q.name()] || 0) >= (q.need || 0)).map((q) => q.id).concat(s.residents.slice(0, 4).map((r) => 'r' + r.id));
    s.daily.decor.call = pool[Math.floor(G.hash2(s.day, 37) * pool.length) % pool.length];
  };
  /** 醒来那一刻：串门的把东西放下，隔几天早上多一支签。一天只给一回，读档再醒也不重来。 */
  D.wake = (s) => {
    const d = s.daily.decor, c = D.caller(s);
    if (c && !d.gave) {
      const [it, n] = c.gift;
      d.gave = it;
      if (it === 'wood') s.wood += n; else s.inv[it] = (s.inv[it] || 0) + n;
      G.bus.emit('decor:call', { id: c.id, name: c.name, item: it, n, text: c.lines[0] });
    }
    if (at(s, 2) && s.day % (at(s, 6) ? 3 : 5) === 0 && !d.lot) { d.lot = true; G.Cards.add(s, 1, '屋里住得舒坦'); }
  };

  // ---------- 碰一下 ----------

  /** 第 n 回碰它（从 0 数）说哪句；没话是空串。 */
  D.line = (s, id, n) => {
    const say = F[id] && F[id].say;
    if (!say) return '';
    const v = say[n % say.length];
    return typeof v === 'function' ? v(s) : v;
  };
  /** 每天头一回碰它，拿得着点什么：{ item, n }；没有、今天拿过了是 null。 */
  D.daily = (s, id) => {
    const [item, n] = F[id].daily || [], got = s.daily.decor.got;
    if (!item || got[id]) return null;
    got[id] = 1;
    s.inv[item] = (s.inv[item] || 0) + n;
    return { item, n };
  };
  /** 点着、熄掉。返回现在亮不亮。 */
  D.flip = (s, i) => {
    const q = s.home.put[i];
    if (!q) return false;
    if (q.off) delete q.off; else q.off = 1;
    return !q.off;
  };
  /** 亮着没有：能点能熄的看开关，别的一直亮。 */
  D.lit = (q) => !q.off;

  // 地里后添的三样大个头送的，见 village/farmcrops.js
  floor('home', 'carrot_stand', '胡萝卜伞筒', 1, 1, 14, 0, 4, '掏空了，正好插把伞', { use: 'move', label: '抽把伞', say: ['抽出来又插回去。晴天，先不带', '伞上一股胡萝卜味'] });
  floor('glow', 'yam_stove', '烤红薯炉', 1, 1, 12, 0, 5, '一掀盖，半条街都闻得见', { use: 'flip', label: '捅捅火', lamp: 40, say: ['皮裂了，糖汁滋滋地往外冒', '火熄了，炉膛里还捂着两个'] });
  // 菜王赛上得来的，见 village/farmfair.js
  wall('king_plaque', '「菜王」匾', 2, 1, 24, 0, 6, '老周写的。菜比字正', { use: 'look', label: '看看', say: ['歪的那一笔，他说是故意的', '擦过了。每天都擦，没别的意思'] });
  wall('king_string', '一挂蒜和辣椒', 1, 1, 29, 0, 4, '挂着，辟馋', { use: 'look', label: '看看', say: ['少了一头。……谁做菜来过', '一碰，掉下来一瓣蒜皮'] });
  floor('home', 'king_stool', '评菜的板凳', 1, 1, 5, 0, 5, '老周站累了，坐过一回，就留这儿了', { use: 'sit', label: '坐坐', say: ['坐上去，看什么都想挑两句', '四条腿一般长。鲁木匠说是他修的'] });
  floor('home', 'peanut_bench', '花生长凳', 2, 1, 5, 0, 4, '一个壳，正好坐两粒', { turn: 2, use: 'sit', label: '坐坐', say: ['坐了这头，那头空着一粒的地方', '壳里垫了棉花，软的'] });
})(globalThis.G = globalThis.G || {});
