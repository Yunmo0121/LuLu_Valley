# 阶段 1：在山谷里走起来，种下第一颗种子

## 目标

对应 ROADMAP 阶段 1，做一个「能玩的雏形」，不追求好看：

- 在 `valley/` 搭好 Vite + TypeScript + Phaser 3 + Vitest，GitHub Actions 自动部署。
- 读入 Tiled 画的噜噜家地图，显示成 2.5D 等距画面，物件按前后遮挡。
- 两只噜能走路、不能下水，按 1 / 2 换人。
- 在自己的田里给对方种 TA 最爱吃的（叶炜噜给李耘噜种西瓜，李耘噜给叶炜噜种芒果），按真实时间长，熟了收获送进对方的背包。
- 顶上显示两个人的钱包；存档放在 `localStorage`。
- 纯逻辑写单元测试。

## 文件清单

| 文件 | 作用 |
|---|---|
| `valley/package.json`、`tsconfig.json`、`vite.config.ts` | 项目配置。`base` 设成 `/LuLu_Valley/valley/` |
| `valley/index.html`、`src/style.css` | 页面骨架和顶栏样式 |
| `valley/src/main.ts` | 创建 Phaser 游戏，把场景和顶栏接起来 |
| `valley/src/scenes/ValleyScene.ts` | 唯一的场景：画地图、角色、作物，处理键盘和点击 |
| `valley/src/hud.ts` | 顶栏（钱包、当前角色、背包）和提示气泡，用普通 HTML 写 |
| `valley/src/map/tmx.ts` | 把 Tiled 的 `.tmx` / `.tsx` 解析成普通对象 |
| `valley/src/map/home.ts` | 读入噜噜家的地图文件和图片 |
| `valley/src/map/iso.ts` | 等距坐标换算：格子 ⇄ 屏幕像素 |
| `valley/src/map/walk.ts` | 哪里能走、撞墙时沿边滑动、点地面时找路 |
| `valley/src/logic/types.ts` | 玩家、作物、田块、存档的类型 |
| `valley/src/logic/crops.ts` | 作物现在长到第几阶段、什么时候成熟 |
| `valley/src/logic/farm.ts` | 田在哪里、点一下田会发生什么（种 / 收 / 还在长 / 不是你的田） |
| `valley/src/logic/clock.ts` | `?speed=N` 加速时间 |
| `valley/src/logic/storage.ts` | 存档读写、读钱包 |
| `valley/src/data/crops.json`、`players.json` | 作物生长时间；每个噜种什么、收获送给谁（`crop`、`partner`） |
| `valley/src/i18n/text.json`、`t.ts` | 所有给玩家看的中文 |
| `valley/src/sprites.ts`、`src/assets/sprites/` | 角色和作物的小图 |
| `valley/scripts/make_sprites.py` | 从 `assets/` 的原画生成小图 |
| `valley/src/**/*.test.ts` | 单元测试（7 个文件，35 个测试） |
| `.github/workflows/pages.yml` | 测试、构建、发布到 GitHub Pages |
| `maps/lulu_home/lulu_home.tmx` | Logic 图层加了一个 `bridge`（`type=walkable`）区域 |
| `index.html` | 「进入山谷」卡片改成链接 |

## 数据怎么流动

```mermaid
flowchart TB
  subgraph files["文件"]
    tmx["maps/lulu_home/*.tmx / *.tsx"]
    json["data/*.json · i18n/text.json"]
    art["assets/ 原画"] -- make_sprites.py --> spr["src/assets/sprites/*.png"]
  end
  subgraph logic["纯逻辑（有单元测试，不依赖 Phaser）"]
    parse["map/tmx.ts parseMap"]
    iso["map/iso.ts 坐标换算"]
    walk["map/walk.ts 能不能走 / 找路"]
    farm["logic/farm.ts tapPlot"]
    crops["logic/crops.ts cropStage"]
    store["logic/storage.ts 存档 / 钱包"]
  end
  scene["scenes/ValleyScene.ts（Phaser）"]
  hud["hud.ts（HTML 顶栏）"]
  ls[("localStorage<br/>luluValley:save<br/>luluValley:wallet:*")]

  tmx --> parse --> scene
  json --> scene
  spr --> scene
  scene -- 点击 / 方向键 --> walk
  scene -- 点到田 --> farm --> crops
  farm -- 新存档 --> scene
  scene <--> store <--> ls
  scene -- 每秒刷新 --> hud
```

**一次「叶炜噜点田种西瓜」的过程：**

1. 玩家点屏幕。Phaser 给出点到的世界坐标，`toTile` 换算成格子坐标。
2. `plotAt` 看这一格是不是田、是谁的田。
   - 是别人的田：直接调用 `tapPlot`，它返回 `notYours`，弹出「这是 TA 的田」，角色不走。
   - 是自己的田，或者普通地面：`findPath` 在格子上做广度优先搜索，绕开水，算出一串要经过的格子中心。
3. 每一帧 `update` 让角色朝下一个格子中心走一小步，`move` 保证这一步不会踩进水里。
4. 走到最后一格，调用 `tapPlot(旧存档, 田, 作物表, 玩家, x, y, 现在)`。它是纯函数，返回**新的存档**和**结果**（种下了 / 还在长 / 收获了）。
5. 场景把新存档写进 `localStorage`，按结果弹出提示，再刷新画面：每块田用 `cropStage` 算出现在是第几阶段，换成对应的图。
6. 顶栏每秒刷新一次，从钱包 key 读两个人的金币。从别的页面（比如小游戏）切回来时也会立刻刷新。

## 为什么这样设计

**1. 用 Phaser，不用 Unity / Godot**
- 山谷要和三个小游戏放在同一个网站下，直接共用 `localStorage` 钱包；以后还要用 iframe 打开小游戏。Phaser 本身就是网页，这两件事都不用额外搭桥。
- 包小（压缩后约 350 KB），手机点开链接很快能玩；代码全是文本，改动在 GitHub 上看得清楚。
- 代价：没有可视化场景编辑器。这一块由 Tiled 补上：地图、田、出生点都在 Tiled 里摆。

**2. 游戏逻辑写成纯函数，Phaser 只管显示和输入**
- `tapPlot`、`cropStage`、`findPath` 这些函数只吃数据、吐数据，不碰画面和浏览器，所以可以用 Vitest 在命令行里秒测，不用开浏览器。
- 以后换成 Supabase 存档、做双人在线时，这些规则可以原样搬到服务器上用。
- 代价：场景里要多写一点「把结果画出来」的代码。

**3. 在自己田里给对方种，收获送进对方背包**
- 设定是「没有偷菜，互动是为对方种 TA 最爱吃的东西」。还考虑过走到对方田里去种，最后定成：田还是各管各的，但种的是对方最爱吃的，收获自动送进对方的背包。
- 规则只多了一个字段：`players.json` 里每个噜的 `partner`。`tapPlot` 收获时把作物加到 `partner` 的背包里，不用为「谁能在哪块田做什么」写额外的规则。

**4. 作物按时间戳算，不按帧累加**
- 存档里只记「什么时候种下」（芒果再加「什么时候收过」）。现在是第几阶段，每次都用「现在 − 种下时间」现算。
- 所以关掉游戏几天再打开也是对的，而且作物不会枯死。
- 4 个阶段平分生长时间：西瓜 24 小时，就是 0 / 8 / 16 / 24 小时。芒果收完回到「长大」阶段，12 小时后再熟。

**5. `?speed=N` 放大的是「从固定日子算起的时间」**
- 还考虑过：从打开页面那一刻开始加速。但那样一刷新，之前存的时间戳就对不上了。
- 现在的做法是 `游戏时间 = 2026-01-01 + (真实时间 − 2026-01-01) × N`，刷新前后一致。起点选得近，是为了乘出来的数字不超过 JavaScript 数字的精度范围。
- 加速时用单独的存档 key `luluValley:save:speed`，不会弄乱正式的田。

**6. 直接读 `.tmx`，不导出 JSON**
- Phaser 只能读 Tiled 的 JSON，而且对「等距地图 + 图片集合物件」支持有限。我们自己写了一个 100 行左右的解析器，读出地面、物件、Logic 区域。
- 好处：在 Tiled 里改完保存就生效，不会出现「忘了重新导出」。
- 地面和物件都用普通图片画出来，深度（谁挡住谁）等于它在屏幕上的底边 y 值。角色也一样，所以走到房子后面会被挡住。

**7. 桥用 Logic 图层的 `walkable` 区域标出来**
- 地图上桥只是一张图片，下面的格子还是水，角色过不了河，田就够不着。
- 在 Logic 图层加一个矩形 `bridge`（`type=walkable`），区域里的格子当作能走。以后再加桥或踏脚石，在 Tiled 里画个矩形就行。

**8. 点地面用广度优先找路**
- 地图只有 30×30 = 900 格，广度优先搜索一次不到一毫秒，够用，也最好懂。不走斜角穿墙角，保证路线不会擦到水。
- 代价：只避开水，还会穿过房子和树（物件还没有碰撞范围）。

**9. 顶栏用 HTML，不用 Phaser 画字**
- 中文在 Phaser 画布里放大会糊，而且要自己处理换行。HTML 文字天然清晰，能用 CSS 排版，手机上也能直接点名字换人。

**10. 画面只按整数倍放大**
- 电脑上放大 2 倍，手机屏幕窄就 1 倍，配合 `pixelArt: true` 和 `roundPixels`，像素保持方正不糊。

**11. 小图由脚本从原画生成**
- 原画是一两千像素的大图，像素边缘有点软。脚本先按比例缩小，再把半透明的边缘一刀切成全透明或不透明，像素轮廓就清楚了。作物图还要去掉箭头、相框和奶油色底。
- 原画改了，重跑 `npm run sprites` 就能更新，不用手工修图。

**12. 部署：一个 Actions 工作流拼出整个网站**
- 构建山谷 → 把入口页、`minigames/` 和山谷的 `dist/` 拼进同一个目录 → 发布。三者在同一个 origin 下，钱包自然共用。测试不过就不发布。

## 怎么验证的

- `npm test`：7 个测试文件、35 个测试全部通过。覆盖：
  - 生长阶段的边界（7:59 还是种子，8:00 发芽）；
  - 芒果重新结果；
  - 只能用自己的田，收获送进对方背包；
  - 背包计数；
  - 钱包读写，包括读不到、乱码、`localStorage` 被禁用；
  - 存档损坏时从空田开始；
  - 用真实的 `lulu_home.tmx` 测解析结果；
  - 坐标换算来回一致；
  - 水和桥、沿边滑动、找路绕桥。
- `npm run build`：类型检查和构建通过。
- 用 Playwright 在本地拼出和线上一样的目录结构，打开 `?speed=3600` 实际操作：
  - 李耘噜从小屋出发，点田会自己过桥走过去，种下芒果；
  - 再点一下提示「还要 1 分钟」，等 26 秒后成熟，收获后进了叶炜噜的背包；
  - 存档写在测试 key 里，正式 key 没动；
  - 切换成叶炜噜，点李耘噜的田提示「这是李耘噜的田」，点自己的田种下西瓜；
  - 方向键走路正常，角色会被前面的灌木挡住；
  - iPhone 尺寸下画面缩放合适，点顶上的名字能换人。
- **没验证的**：GitHub Actions 还没真正跑过，要合并到 main 后才会触发。

## 还欠着的事

- 角色是静态正面图，没有走路动画和朝向。
- 物件没有碰撞，角色能穿过房子和树。
- 两只噜的出生点挨得很近，开局叠在一起。
- 收获只进对方背包，还不能卖钱；种子免费。阶段 2 做小麦的杂货店时再定价格。
- 小游戏在 iframe 里存钱时，山谷还不会实时刷新（只在切回页面时刷新）。阶段 3 再做。
- Phaser 让首次加载约 1.2 MB（压缩后约 350 KB）。
