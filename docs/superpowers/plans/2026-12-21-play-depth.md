# 《渔火小馆》玩法加深 实现计划

> 规格：`docs/superpowers/specs/2026-12-21-play-depth-design.md`。计划与执行在同一会话内进行，内联执行；代码以仓库为准，这里锁定接口、顺序和验收点。已全部完成；实测后调整过的数值写在规格里。

**目标：** 让前 15 分钟大半时间有事做，之后每天都不一样。

**做法：** 新玩法各自成一个不碰 DOM 的模块（`globalThis.G` 命名空间，经典脚本顺序加载），由 `sim.js`、`restaurant.js`、`fishing.js`、`cooking.js` 调用；小游戏的画面单独放在 `arcade.js`。

**技术：** HTML5 Canvas、原生 JS、`node --test "tests/*.test.js"`，无依赖。

---

## 约定

- 每个逻辑模块先写测试、看它失败，再写实现。
- 规则里的随机一律走 `G.random()`；画面粒子才用 `Math.random()`。
- 时间自己走会改动的状态只许是 `clock`、`flags`、`daily.fired`，否则空白档判定会坏。
- 加载顺序：core, data, state, **perks, cards, glow**, map, pathfind, actor, **fight**, fishing, **wok**, cooking, **lab, evening**, restaurant, building, residents, quests, **events**, sim, art/*, render, input, ui, panels, **arcade**, cloudsync, save, audio, main。`tests/helpers.js` 的 `ORDER` 同步。

## 接口

```js
// state.js
G.newDaily(day)                      // 当天的经营数据
G.has(s, perkId) -> bool             // 有没有这张锦囊
G.card(s) -> cardId | ''             // 今天抽到的签
G.addItem(s, id, n, over)            // over 为真时不受鱼篓上限约束

// perks.js      G.PERKS[id] = { name, desc, icon }
G.Perks.pending(s) -> n              // 还能抽几次
G.Perks.offer(s) -> [id, id, id]     // 正摆着的三张，没有就抽出来；没得抽返回 []
G.Perks.choose(s, id) -> bool        // 发 'perk:chosen' { id }

// cards.js      G.CARDS[id] = { name, desc, icon, when? }
G.Cards.offer(s) -> ids ; G.Cards.choose(s, id) -> bool      // 发 'card:chosen' { id }

// glow.js（连击和渔火时刻是运行时的，不存档）
G.Glow.combo, G.Glow.comboT, G.Glow.left, G.Glow.result
G.Glow.reset() ; G.Glow.active() -> bool
G.Glow.add(s, n)                     // 攒满时发一次 'glow:full'
G.Glow.serve(s, c) -> 小费加成        // 记连击、加渔火，发 'combo' { n, x, y }
G.Glow.light(s) -> bool              // 发 'glow:on' { dur }
G.Glow.update(dt, s)                 // 结束时发 'glow:off' { served, earned }

// fight.js
G.Fight.cur -> null | { fish, sp, hand, pull, tension, phase: 'calm'|'warn'|'surge', t }
G.Fight.hold = bool
G.Fight.begin(fish, { hand, strong }) ; G.Fight.update(dt)   // 发 'fight:start' / 'fight:end' { win, fish, hand }

// fishing.js
G.Fishing.add(sp, x, y, { k, big, run })                     // k 大小系数
G.Fishing.sizeOf(fish) -> 厘米
G.Fishing.landBig(state, fish, hand) ; G.Fishing.spook(fish)
// 'fish:caught' { sp, x, y, hand, cm, big, n, record, streak }

// wok.js
G.Wok.start(style, { easy, wide }) -> g ; G.Wok.update(g, dt) ; G.Wok.press(g) ; G.Wok.release(g)
// g.done, g.grade 0|1|2, g.marks（每一下的得分）

// cooking.js
G.Cooking.batch(s) ; G.Cooking.wokMax(s, id)
G.Cooking.wok(s, id, n, grade) -> null | { n, extra, grade }  // 发 'wok:done' { id, n, grade }

// lab.js
G.Lab.ids ; G.Lab.left(s) ; G.Lab.key(items) ; G.Lab.tried(s, items)
G.Lab.test(s, items) -> { ok, id, text, fresh }              // 发 'recipe:found' { id }

// events.js
G.Events.runTimes(day, card) -> [时刻…] ; G.Events.startRun(kind)
G.Events.run -> null | { kind, t, dur, caught, streak, best }
G.Events.cat -> null | { actor, state, t } ; G.Events.pickCat(x, y) ; G.Events.shoo(s) ; G.Events.feed(s)

// evening.js    G.REGULARS = [{ name, seed, wish, likes(recipe), chapters: [{ need, lines, gift }] }]
G.Evening.review(s) -> { score, grade, bonus } ; G.Evening.story(s) -> null | { name, title, lines, gift }

// restaurant.js 客人新增：wish（点名的菜 id）、special、fine、mood ''|'rush'|'big'|'critic'、more
```

## 任务

### 1. 数据与状态
- 改 `js/data.js`：鱼的 `cm`、菜的 `style`、12 道隐藏菜、大杂烩、`WOK_BATCH`、客流与桌数。改 `js/state.js`：新字段、`newDaily`、旧 `perk` 迁移、空白档忽略 `daily.fired`。
- 测试：`data.test.js` 改菜谱数、桌数；`state.test.js` 加「旧存档的首单礼物变成锦囊」「放到下午什么都不做还是空白档」。

### 2. 锦囊、抽签、渔火
- 建 `js/perks.js`、`js/cards.js`、`js/glow.js`；测 `perks.test.js`、`cards.test.js`、`glow.test.js`。
- 要点：三张不重复且没拥有过；刷新不变；第一次只出六张里的；连击加成封顶四成；渔火时刻里不掉耐心、收入翻倍、到时自动结束。

### 3. 掌勺
- 建 `js/wok.js`，改 `js/cooking.js`；测 `wok.test.js`，`cooking.test.js` 加立刻出锅、完美库存、材料不够。
- 要点：三种手法各测「踩准得完美」「乱点得普通」「不点也会结束」。

### 4. 大鱼
- 建 `js/fight.js`，改 `js/fishing.js`；测 `fight.test.js`，`fishing.test.js` 加尺寸、纪录、大个头进入拉锯、跑掉不扣东西。
- 要点：一直按住会输；会松手就赢；一直不按会输。

### 5. 客人
- 改 `js/restaurant.js`：点名、三种客人、端两份、完美菜、密客流；`restaurant.test.js` 按新桌数改，并给每种客人补用例。

### 6. 鱼汛、馋猫、旅行团
- 建 `js/events.js`；测 `events.test.js`：到点必来、最后一条是大个头、鱼篓满了照样装、连抓送鱼、猫会叼菜、喂三次住下。

### 7. 试菜、晚上
- 建 `js/lab.js`、`js/evening.js`；测 `lab.test.js`、`evening.test.js`。

### 8. 串进 `js/sim.js`
- 拉锯时世界停住；点猫、点「点名」客人；睡觉时评级和讲心事；第二天重置；快照退回完美菜。
- `tests/bot.js` 学会新玩法，`smoke.test.js` 通过。

### 9. 画面
- 建 `js/art/extras.js`（猫、孔明灯、新菜、新图标）；改 `render.js`（大鱼、鱼汛、猫、点名气泡、拉绳、渔火暖光）。
- 建 `js/arcade.js`（掌勺小窗、拉锯）；改 `ui.js`（灯笼、横幅、自动弹牌）、`panels.js`（菜谱、试菜、锦囊、抽签、馋猫、日结、鱼册）、`css/ui.css`、`audio.js`、`index.html`。

### 10. 平衡与实测
- 量第 1 天空闲率、每天收入、升级节奏，照规格第 7、11 节调。
- 浏览器：竖屏 375×812、横屏 812×375、平板 1024×768，走一遍节奏表；线上存档副本读档。
- 改 `tests/touch.cjs`、`README.md`。

### 11. 上线
- 全部测试通过 → 提交 → 推到 `origin main` → patch 更新 artifact → 逐个比对哈希。
