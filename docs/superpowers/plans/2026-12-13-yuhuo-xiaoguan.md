# 《渔火小馆》 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 做出一个手机和 iPad 上可玩的触屏像素风餐厅经营网页游戏：抓鱼叉鱼、做菜、营业、建造升级、雇人。

**Architecture:** 全局命名空间 `G` 下的经典脚本。规则与模拟层不碰 DOM，可在 Node 里无界面运行；渲染、输入、界面、音频、存档是薄薄一层浏览器代码。单一可变状态 `G.state` 加运行时实体，模块间用事件总线通知。

**Tech Stack:** HTML5 Canvas、原生 JavaScript（无依赖、无构建）、`node --test` 单元测试、Claude artifact 发布（`ui`、`db`、`user` 能力）。

**设计依据:** `docs/superpowers/specs/2026-12-13-yuhuo-xiaoguan-design.md`。所有数值以该文档为准。

**执行方式:** 本会话内联执行（executing-plans）。各系统耦合紧、美术要统一，不拆给子代理。

**与模板的两处偏离:**

1. 本目录不是 git 仓库，不做提交。检查点是“测试全绿 + 浏览器实测通过”，最终交付物是发布的 artifact。
2. 计划与执行在同一会话，代码不在计划里重复一遍。本文写全文件分工、接口签名、测试用例和验收标准；逻辑模块按“先写失败的测试 → 看它失败 → 实现 → 看它通过”执行，视觉模块用浏览器截图验收。

---

## 约定

- 模块外壳：`(function (G) { 'use strict'; ... })(globalThis.G = globalThis.G || {});`
- 坐标：格坐标 `tx, ty`；像素坐标 `x, y` 指角色脚底中心，格中心为 `tx*16+8, ty*16+8`。
- 随机数一律走 `G.random()`，测试里用 `G.setSeed(n)` 固定。
- 跑测试：`node --test "tests/*.test.js"`，期望全部通过、无未捕获异常。
- 本地预览：`.claude/launch.json` 里配静态服务器（`python3 -m http.server`），用内置浏览器的手机/平板尺寸查看。

## 文件与接口

### 逻辑层（不依赖 DOM）

`js/core.js`

```js
G.TILE = 16; G.MAP_W = 48; G.MAP_H = 42;
G.SEC_PER_HOUR = 33; G.DAY_START = 6; G.DAY_END = 24;
G.clamp(v, a, b); G.lerp(a, b, t); G.dist(ax, ay, bx, by);
G.setSeed(n); G.random(); G.randInt(a, b); G.pick(arr); G.chance(p);
G.weightedPick(items, weightFn);
G.bus = { on(evt, fn), off(evt, fn), emit(evt, payload) };
G.fmtTime(clock);            // 9.5 -> "上午 9:30"
```

`js/data.js`：`G.ITEMS`、`G.FISH`、`G.TOOLS`、`G.SPEAR_SPEED`、`G.STOVE`、`G.RECIPES`、`G.RECIPE_ORDER`、`G.SHOP`、`G.BUILDINGS`、`G.BUILDING_IDS`、`G.buildingDef(id)`、`G.JOBS`、`G.QUESTS`、`G.NAMES`、`G.CUSTOMER`、`G.REP`。

`js/state.js`

```js
G.SAVE_VERSION = 1;
G.newState();                       // 开局状态
G.fishCount(s); G.fishCap(s);       // 生鲜数量与上限
G.tableCount(s); G.priceBonus(s); G.fame(s);
G.tool(s); G.stoveDef(s); G.stars(s);
G.addItem(s, id, n);                // 返回实际加入数量（受生鲜上限约束）
G.hasItems(s, needs, times); G.takeItems(s, needs, times);
G.addCoins(s, n, reason);           // 同时记入当日收入
G.addRep(s, delta);                 // 夹在 0–100
G.serialize(s); G.deserialize(json);  // 含版本迁移，坏数据返回 null
```

`js/map.js`

```js
G.T = { GRASS, DIRT, SAND, SHALLOW, DEEP, FLOOR };   // 地形
G.Z = { NONE, RIVER_SHALLOW, RIVER_DEEP, SEA_SHALLOW, SEA_DEEP, SEA_FAR, BEACH };
G.Map.build(state);        // -> map：terrain、zone、deck（桥与码头）、blocked、objects、trees、rocks、plots、restaurant、spots、zoneTiles
G.Map.refresh(map, state); // 建筑等级或采集状态变化后重算动态部分，并触发 'map:changed'
G.Map.walkable(map, tx, ty); G.Map.cost(map, tx, ty); G.Map.isWater(map, tx, ty);
G.Map.zoneAt(map, x, y); G.Map.nearWater(map, x, y, tiles);
G.Map.nearestWalkable(map, tx, ty, maxR);
G.Map.standTile(map, obj, fromX, fromY);   // 互动对象旁最近的可走格
```

`js/pathfind.js`：`G.Path.find(map, sx, sy, tx, ty, opts)` → 不含起点的格路径或 `null`。八方向、不切角、浅水代价 2.5；`opts.avoidWater` 时浅水代价 12。

`js/actor.js`

```js
G.Actor.create(kind, x, y, look);     // { x, y, dir, path, speed, moving, anim, ... }
G.Actor.goTo(a, map, tx, ty, opts);   // 寻路并出发，失败返回 false
G.Actor.update(a, map, dt);           // 沿路径走；到达时返回 'arrived'
G.Actor.stop(a); G.Actor.tileOf(a);
```

`js/fishing.js`

```js
G.Fishing.init(map, state);           // 建立 G.fish、G.spears、G.splashes
G.Fishing.update(dt, ctx);            // 鱼的行为、补充、鱼叉飞行与落点结算
G.Fishing.inRange(player, x, y, tool);
G.Fishing.strike(ctx, x, y);          // 徒手或投叉；返回 'grab' | 'throw' | 'cooldown' | 'full'
G.Fishing.resolveHit(state, tool, fishList, x, y, isHand);  // -> { caught: [], escaped: [], tooBig: [] }
G.Fishing.targetCounts(clock, state); // 各鱼种当前应有数量
```

`js/cooking.js`

```js
G.Cooking.maxCookable(state, recipeId);
G.Cooking.enqueue(state, recipeId, n);   // 立即扣材料，返回实际入队份数
G.Cooking.update(state, dt);             // 推进灶眼，完成时发 'dish:cooked'
```

`js/restaurant.js`

```js
G.Restaurant.init(map, state);           // 建立 G.customers
G.Restaurant.setOpen(state, open);
G.Restaurant.arrivalRate(state, clock);  // 每游戏小时旅客数
G.Restaurant.chooseDish(state);          // 只从有现货的菜里按权重选
G.Restaurant.payment(state, recipeId, patienceFrac);  // -> { price, tip }
G.Restaurant.update(dt, ctx);            // 到客、状态机、耐心、口碑
G.Restaurant.startServe(actor, customer);     // 认领并开始“取菜 → 上桌”
G.Restaurant.updateServe(actor, map, dt);     // -> 'running' | 'done' | 'failed'
G.Restaurant.reservedCounts();           // 存档时把预留的菜退回库存
```

`js/building.js`

```js
G.Building.level(state, id); G.Building.nextCost(state, id);
G.Building.canUpgrade(state, id);        // -> { ok, reasons: [] }
G.Building.start(state, id);             // 扣资源并开工
G.Building.update(state, dtHours);       // 完工时发 'build:done'
G.Building.hitNode(state, map, kind, idx);  // 砍树或采石一下，第三下给资源
G.Building.harvestGarden(state);
G.Building.shopBuy(state, item, n);
G.Building.dailyReset(state, map);
```

`js/residents.js`

```js
G.Residents.syncHouse(state, houseId);   // 民居升级后补居民
G.Residents.setJob(state, residentId, job);
G.Residents.wagesDue(state); G.Residents.payWages(state);  // -> { paid, quit: [名字] }
G.Residents.init(map, state);            // 建立 G.npcs
G.Residents.update(dt, ctx);             // 各岗位行为与闲逛
```

`js/quests.js`：`G.Quests.current(state)` → `{ def, cur, goal, done }`；`G.Quests.claim(state)`。任务条件全部是对状态的纯函数检查。

`js/sim.js`

```js
G.Sim.init(state);          // 建图、建玩家、初始化各子系统
G.Sim.update(dt);           // 一帧；G.Sim.paused 时不推进
G.Sim.tap(x, y);            // 世界坐标的一次点击：互动、出手或移动
G.Sim.hold(x, y);           // 按住拖动时的持续移动目标
G.Sim.sleep();              // 结束今天 -> 发 'day:end'（带日结数据）
G.Sim.nextDay();            // 进入第二天 -> 发 'day:start'
G.Sim.snapshot();           // 可存档的纯数据
```

事件：`fish:caught`、`fish:escaped`、`fish:toobig`、`splash`、`dish:cooked`、`customer:ordered`、`customer:served`、`customer:left`、`coins`、`build:start`、`build:done`、`node:hit`、`node:done`、`garden:harvest`、`quest:done`、`day:end`、`day:start`、`ui:open`、`toast`、`map:changed`。

### 浏览器层

| 文件 | 内容 |
|---|---|
| `index.html`、`css/ui.css` | 画布、HUD、面板容器；木框羊皮纸样式；安全区内边距 |
| `js/art/palette.js` | 调色板 |
| `js/art/pixel.js` | 像素绘制工具：点、矩形、自动描边、字符画转画布、翻转 |
| `js/art/sprites.js` | 角色（参数化二头身，三个朝向 × 行走帧）、鱼、物品与菜肴图标 |
| `js/art/tiles.js` | 地面预渲染（草、土、沙、地板及边缘过渡）、水面动画、桥与码头层 |
| `js/art/objects.js` | 树、石头、桌椅、灶台、出餐台、招牌、小屋、民居、渔具台、仓库、菜园、货郎摊、灯笼、脚手架 |
| `js/render.js` | 缩放与画布尺寸、镜头、分层绘制、夜晚光照、粒子、飘字 |
| `js/input.js` | 指针事件转点击与按住；键盘移动 |
| `js/ui.js` | HUD、提示条、任务条、底部按钮 |
| `js/panels.js` | 菜谱、建造、居民、背包、货郎、任务、日结、设置、确认框 |
| `js/audio.js` | WebAudio 合成音效，首次点击后启动 |
| `js/save.js` | 本机存档与云端存档 |
| `js/main.js` | 启动、主循环、错误兜底 |
| `gallery.html` | 开发用：把所有精灵放大排在一页上检查美术 |

### 测试

| 文件 | 覆盖 |
|---|---|
| `tests/helpers.js` | 按顺序加载逻辑层，导出 `G` 和 `fresh()` |
| `tests/data.test.js` | 数据引用完整、数值单调 |
| `tests/state.test.js` | 派生数值、物品增减、存档往返、坏数据 |
| `tests/map.test.js` | 分区非空、关键地点互相可达、桥与码头 |
| `tests/pathfind.test.js` | 最短路、绕障、不切角、不可达 |
| `tests/fishing.test.js` | 命中判定、等级限制、库存上限、目标数量 |
| `tests/cooking.test.js` | 扣料、队列上限、灶眼并行与速度 |
| `tests/restaurant.test.js` | 选菜、收入小费、客流系数、状态机、口碑 |
| `tests/building.test.js` | 升级条件、扣费、施工进度、采集、货郎 |
| `tests/residents.test.js` | 居民数量、指派岗位、工资与离岗 |
| `tests/quests.test.js` | 进度与领奖 |
| `tests/sim.test.js` | 点击分发、日夜循环、机器人整局冒烟 |

---

## 阶段一：地图、走路、抓鱼叉鱼

### Task 1: 基础与数据

**Files:** Create `js/core.js`、`js/data.js`、`js/state.js`、`tests/helpers.js`、`tests/data.test.js`、`tests/state.test.js`

- [x] 写 `tests/data.test.js`：每道菜谱的材料都在 `G.ITEMS` 里；每种鱼的水域名合法；建筑各级花费随等级不减；任务奖励为正；`G.buildingDef('house3')` 返回民居定义。
- [x] 写 `tests/state.test.js`：开局金币 30、小馆 1 级、灶台 1 级；`fishCap` 随仓库等级为 20/40/80/150；`addItem` 对鱼受上限约束而对配菜不受；`takeItems` 材料不够时不扣并返回 false；`stars` 在口碑 0/19/20/59/100 时为 1/1/2/3/5；`serialize` 后 `deserialize` 深度相等；`deserialize('坏的')` 返回 null；缺字段的旧存档补齐默认值。
- [x] 运行 `node --test "tests/*.test.js"`，确认因模块不存在而失败。
- [x] 实现三个模块，数值逐项对照设计文档第 7–12 节。
- [x] 运行测试，全部通过。

### Task 2: 地图与寻路

**Files:** Create `js/map.js`、`js/pathfind.js`、`tests/map.test.js`、`tests/pathfind.test.js`

- [x] 写 `tests/pathfind.test.js`（用手工小地图）：直线最短；绕过障碍；对角不穿墙角；目标被围住返回 null；浅水可走但有陆路时优先走陆路。
- [x] 写 `tests/map.test.js`：七种分区的格子列表都非空；小馆门口到河边浅水、木桥对岸、沙滩、每块地的互动格、玩家小屋、货郎摊、至少 20 棵树和 12 块石头都可达；码头 0 级时远海旁无可走格，2 级时码头末端在 y=38；开局 2 张桌，6 级 10 张桌，每张桌的椅子格和上菜格可走且互不重合；`refresh` 后已建建筑占格不可走。
- [x] 确认失败 → 实现 → 确认通过。

### Task 3: 角色、抓鱼、点击分发

**Files:** Create `js/actor.js`、`js/fishing.js`、`js/sim.js`（先只含玩家、时间、点击分发）、`tests/fishing.test.js`、`tests/sim.test.js`

- [x] 写 `tests/fishing.test.js`：徒手命中半径内的 0 级鱼按概率抓到（固定种子）；徒手碰到 1 级鱼进 `tooBig`；竹叉可叉 1 级、不可叉 2 级；精钢鱼叉一次最多 2 条；库存满时 `strike` 返回 'full'；`targetCounts` 在 7 点不含鲶鱼和鱿鱼、在 19 点包含；鱼始终留在自己的水域格内（模拟 60 秒）；受惊的鱼远离玩家。
- [x] 写 `tests/sim.test.js` 第一部分：点陆地 → 玩家走到该格；点不可走格 → 走到最近可走格；玩家在水边时点圈内水面 → 出手而不移动；点圈外水面 → 走近到够得着后停下；走到河边后 `flags.reachedRiver` 为真；模拟 33 秒时钟前进 1 小时。
- [x] 确认失败 → 实现 → 确认通过。

### Task 4: 美术与渲染

**Files:** Create `index.html`、`css/ui.css`、`js/art/*.js`、`js/render.js`、`js/input.js`、`js/main.js`、`gallery.html`、`.claude/launch.json`

- [x] 读 artifact 的 design 指南。
- [x] 实现像素工具、调色板、角色、鱼、地面与水面、树石。
- [x] 浏览器打开 `gallery.html` 截图检查每个精灵：轮廓清楚、配色协调、不同鱼一眼能分清。
- [x] 实现渲染与输入，浏览器按 375 × 812 打开 `index.html`：能点地面走路，走进浅水下半身被水遮住，鱼在游、靠近会逃，范围圈显示，徒手能抓到小鱼并飘出名字，控制台无报错。
- [x] 平板尺寸和横屏各看一遍：画面铺满、像素不糊、镜头不出界。

## 阶段二：做菜、营业、一天循环、存档

### Task 5: 灶台与营业逻辑

**Files:** Create `js/cooking.js`、`js/restaurant.js`、`tests/cooking.test.js`、`tests/restaurant.test.js`；Modify `js/sim.js`

- [x] 写 `tests/cooking.test.js`：入队立即扣材料；材料只够 3 份时请求 5 份只入 3 份；队列上限 8；1 个灶眼顺序做，2 个灶眼并行；速度 ×1.25 时 12 秒的菜 9.6 秒完成；完成后成品 +1 并发事件。
- [x] 写 `tests/restaurant.test.js`：没现货时 `chooseDish` 返回 null；有现货时只返回有货的菜；下单后现货 −1，客人离开未吃则退回；`payment` 的售价含小馆加成、小费随耐心比例；`arrivalRate` 在 12 点高于 9 点、随口碑和等级上升；一位客人走完“到达 → 入座 → 下单 → 被服务 → 用餐 → 付钱 → 离开”，金币、接待数、口碑都按规则变化；没人上菜时耐心耗尽离开、口碑 −3；桌满时排队，超过 3 人不再进。
- [x] 确认失败 → 实现 → 确认通过。
- [x] `tests/sim.test.js` 增加：点灶台 → 走过去并发 `ui:open` 'cook'；点有订单的客人 → 玩家取菜上桌，客人进入用餐；24:00 自动 `day:end`；`nextDay` 后天数 +1、时钟 6:00、树石刷新。

### Task 6: 界面、存档

**Files:** Create `js/ui.js`、`js/panels.js`、`js/save.js`、`js/art/objects.js`（桌椅、灶台、出餐台、招牌、小屋）；Modify `js/render.js`、`js/main.js`

- [x] 实现 HUD、提示条、菜谱面板、背包面板、日结面板、睡觉确认框、设置面板。
- [x] 实现本机存档：每 30 秒与关键事件后保存，启动时读取；读写异常不影响游戏。
- [x] 浏览器实测一整天：抓鱼 → 做菜 → 营业 → 客人点菜、上菜、付钱 → 睡觉 → 日结 → 第二天；刷新页面后进度还在。手机和平板尺寸下面板都不溢出、按钮都点得到。

## 阶段三：建造升级、采集、货郎、任务

### Task 7: 建造与任务逻辑

**Files:** Create `js/building.js`、`js/quests.js`、`tests/building.test.js`、`tests/quests.test.js`；Modify `js/sim.js`、`js/map.js`

- [x] 写 `tests/building.test.js`：资源不足不可升级且给出原因；渔具台等级不能超过小馆等级；小馆 2 级需累计接待 15 人；民居数量不超过小馆等级；码头需小馆 2 级；已有施工时不能再开工；开工扣资源；按工时推进，完工后等级 +1 并发事件；睡觉的 6 小时计入施工；树砍 3 下得 3 木头并变树桩，再砍无效，次日恢复；货郎限量用完后买不到；菜园成熟后收获得到对应数量。
- [x] 写 `tests/quests.test.js`：22 个任务按顺序推进；条件满足前不可领奖；领奖加金币并进入下一个；最后一个领完后 `current` 返回 null。
- [x] 确认失败 → 实现 → 确认通过。

### Task 8: 建造相关画面

**Files:** Modify `js/art/objects.js`、`js/panels.js`、`js/ui.js`、`js/render.js`

- [x] 画空地牌、脚手架、渔具台、仓库、菜园、民居三档、货郎摊、小馆三档外观。
- [x] 实现建造列表面板、建筑详情、货郎面板、任务面板与任务条。
- [x] 浏览器实测：砍树采石 → 建渔具台 → 竹叉投掷叉到鲤鱼 → 升级小馆后多一张桌子 → 任务逐个完成并领奖。

## 阶段四：居民与岗位、大海与码头、夜晚、音效、发布

### Task 9: 居民逻辑与整局冒烟

**Files:** Create `js/residents.js`、`tests/residents.test.js`；Modify `js/sim.js`、`tests/sim.test.js`

- [x] 写 `tests/residents.test.js`：民居每升一级居民 +1；指派与取消岗位；上班的居民不当客人；日结发工资，钱不够时未领到工资的人离岗；渔夫一天带回的鱼在 8–20 条之间；厨师在有材料时把成品补到目标数量；服务员自动上菜且不与玩家重复认领；杂工一天带回的木头在 15–35 之间。
- [x] 机器人整局冒烟（实际放在 `tests/smoke.test.js`，机器人在 `tests/bot.js`）：脚本机器人按“抓鱼 → 做菜 → 营业 → 采集 → 升级 → 雇人 → 领任务”玩 12 个游戏日，全程不抛异常；第 1 天收入大于 100；第 12 天小馆至少 3 级；金币从不为负。
- [x] 确认失败 → 实现 → 确认通过。根据机器人结果微调数值，并同步改设计文档。

### Task 10: 收尾画面与音效

**Files:** Create `js/audio.js`；Modify `js/render.js`、`js/art/*.js`、`js/panels.js`

- [x] 居民面板、码头与海鱼、夜晚光照、音效与静音开关、标题页。
- [x] 浏览器实测：雇服务员后自动上菜；建码头后走上去叉到深海鱼；入夜后灯笼发光、鱿鱼出现；音效在首次点击后响，静音有效。

### Task 11: 全面实测与发布

**Files:** Modify `js/save.js`、`index.html`

- [x] `node --test "tests/*.test.js"` 全绿。
- [x] 手机竖屏、手机横屏、平板竖屏、平板横屏四种尺寸各完整玩一遍前 8 个任务，检查截图与控制台。
- [x] 读 `db`、`user` 能力的类型说明，实现云存档（规则在 `js/cloudsync.js`，测试在 `tests/cloudsync.test.js`）：首读返回前不写云端；云端有本机没见过的进度时弹窗询问；写入节流 20 秒。
- [x] 用 publish_files 发布，声明 `ui`、`db`、`user`；打开发布后的页面确认能玩、能存档。（已在发布页上点着开局、存档，并从后台读到了云端那份文档；之后补了“空白档不写云端、也不为它询问”的规则并重新发布。）
- [x] 对照设计文档第 1 节的成功标准逐条核对，如实报告未验证项（真机 Safari）。
  - 标准 1（手机、iPad 打开即玩，横竖屏）：四种模拟尺寸点着玩过；发布页在桌面浏览器里能开局。真机 Safari 的触摸、声音解锁、刘海安全区没有实测。
  - 标准 2（核心循环）：单元测试、机器人整局通关、浏览器里逐项点过。
  - 标准 3（数小时内容）：机器人 12–14 天到小馆 6 级，估计真人 3–4 小时；没有真人完整玩过。
  - 标准 4（自动存档、设备互通）：发布页上本机存档和云端写入都实测过；另一台设备存档后，已打开的页面实时弹出了询问框（实测）；点“接着玩”读取云端只在模拟云端下测过；没有在真的手机和 iPad 之间来回试。
  - 标准 5（原创）：所有像素画都是代码画的，没有用任何现成素材。

---

## 自查

- 设计文档第 3–17 节都有对应任务：渲染与美术（Task 4、8、10）、世界（Task 2）、时间与操作（Task 3、5）、抓鱼（Task 3）、做菜与营业（Task 5、6）、建造与采集（Task 7、8）、居民（Task 9、10）、任务（Task 7）、界面（Task 6、8、10）、存档（Task 6、11）、容错（Task 4、6、11）、测试（各任务）。
- 接口名称在各任务间一致，以上面的签名为准。
