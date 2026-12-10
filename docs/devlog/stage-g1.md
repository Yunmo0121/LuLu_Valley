# 阶段 G1：Godot 实验 Demo

## 目标

想让山谷的光影、水面、天气和场景切换更自然，决定把山谷从 Phaser 3 慢慢搬到 Godot 4，还是做 2D 像素游戏。这一步先做一个独立的小 Demo，验证几件事：

- 能不能原样读 Kristie 的 Tiled 地图和噜家原画；
- 走路的手感能不能和原来一样；
- 场景能不能顺畅切换；
- 像素能不能保持清晰；
- 光影能不能做出来；
- 网页版能不能放到 GitHub Pages。

原来的 Phaser 版一行没删，网站上照常能玩。

![湖边](images/stage-g1-lake.png)

## 文件清单

| 文件 | 作用 |
|---|---|
| `docs/GODOT_MIGRATION.md` | 评估：哪些地图、数据、素材和规则能直接用，以后怎么一步步搬 |
| `godot/project.godot`、`export_presets.cfg` | 项目设置：Compatibility 渲染、像素不平滑；网页导出不开多线程 |
| `godot/tools/sync.py` | 把 `maps/`、小图、数据、文字和字体复制进来；原件仍是唯一来源 |
| `godot/src/game.gd` | 两个人共享的状态（谁在领路、住哪个家、预览时间和天气）、圆形转场 |
| `godot/src/sound.gd` | 和网页版同一首合成音乐，加上脚步和雨声 |
| `godot/src/map/xml.gd`、`tmx_map.gd` | 读 Tiled 的 `.tmx` / `.tsx`，和 `valley/src/map/tmx.ts` 一样 |
| `godot/src/map/walk.gd` | 走路、碰撞（同一套规则），找路用 Godot 自带的 AStarGrid2D 再拉直 |
| `godot/src/map/map_view.gd` | 把图块烤成几张图（水和瀑布单独一张，好加效果），物件按脚底排前后，配影子和帧动画 |
| `godot/src/actors/motion.gd`、`capy.gd`、`party.gd` | 转身和走路帧、一只噜、两只噜一起（领路 + 跟随） |
| `godot/src/world/daylight.gd` | 天色和天气，算法和网页版完全一样 |
| `godot/src/world/atmosphere.gd` | 天色层、窗口灯光、萤火虫、雨、雾、调色 |
| `godot/src/world/*.gdshader` | 水面波光、瀑布、树梢摆动、倒影、晨雾、调色、圆形转场 |
| `godot/src/world/lake_paint.gd` | 湖边画法，从 `valley/src/look/lake.ts` 移植 |
| `godot/src/scenes/` | 三个场景：`lake`（横向）、`valley`（斜俯视）、`tent`（室内剖面）和它们共用的 `world_scene.gd` |
| `godot/tests/` | 不开窗口跑的检查：地图、走路、转身、跟随、天色、天气 |
| `godot/tools/shot.tscn` | 不开窗口也能打开场景、走几步、截图 |
| `maps/valley/valley.tmx` | 在池塘南岸加了一个去湖边的入口（`to_lake`）和回来的位置（`from_lake`），Phaser 版不受影响 |
| `.github/workflows/pages.yml` | 装 Godot（缓存）、跑测试、导出网页版，放到 `/LuLu_Valley/godot/` |
| `index.html` | 入口页加一块"新引擎实验版" |

## 数据怎么流动

```mermaid
flowchart LR
  tiled["maps/*.tmx（Kristie）"] -- sync.py --> art["godot/art"]
  sprites["valley 小图"] -- sync.py --> art
  json["valley 数据和文字"] -- sync.py --> data["godot/data"]
  art --> tmx["TmxMap"]
  tmx --> view["MapView：烤好的地面、水、物件"]
  tmx --> walk["Walk：能不能走、找路"]
  walk --> party["Party：领路和跟随"]
  party --> capy["Capy：转身、走路帧"]
  clock["现实时间 / ?hour="] --> daylight["Daylight"]
  daylight --> atmos["天色、灯光、萤火虫、雨、雾"]
  party -- "走进门口" --> game["Game.go_to：圆形转场"]
  game --> scenes["湖边 / 山谷 / 帐篷"]
```

1. 每个场景打开时读自己的 `.tmx`，`MapView` 把图块画成几张大图，把物件挂到一个按 y 排序的节点下。两只噜也挂在这个节点下，所以能自然地走到树后面、桌子前面。
2. `Party` 每帧读键盘或点击路线，速度慢慢加减，用 `Walk.move` 沿墙滑。跟随的那只沿领路者的轨迹走。
3. 走进门口、出口或池塘南岸的入口时，交给 `Game.go_to` 换场景；`Game.entry` 告诉下一个场景让两只噜站在哪。
4. 山谷里，`Daylight` 算出这个钟点的颜色和今天的天气；天色层、帐篷的灯、萤火虫、雨或雾都按它来。

## 为什么这样设计

- **新开 `godot/`，不改 Phaser 版**。网站上一直有能玩的版本，Godot 版慢慢追。两边读同一份地图和数据，规则一样，所以同一天两个版本的天气也一样（测试里对过）。
- **地图在运行时读 `.tmx`，不转成 Godot 场景**。也考虑过：用插件把 Tiled 地图导入成 Godot 的 TileMap。为什么：Kristie 用 Tiled 画，改完同步一下就能看；读法和 Phaser 版一样，行为一致。代价：在 Godot 编辑器里看不到地图，要运行才看得到。
- **素材复制进来，不用链接**。Godot 项目只认自己文件夹里的文件；复制一份能让项目单独打开，网页导出也简单。代价：原件改了要跑 `sync.py`。
- **走路规则照搬，不用物理引擎**。也考虑过：Godot 的 CharacterBody2D 加碰撞形状。为什么：现在的规则（像素级的挡路矩形、帐篷里的多边形边界、沿墙滑）已经调好了，照搬手感最一致。
- **倒影用翻过来的贴图，只在有水的地方显示**。也考虑过：屏幕空间反射。为什么：俯视地图里水的形状不规则，用"把水那一层当遮罩、把物件翻过来贴在下面"最准，而且两只噜走到岸边时倒影会跟着动。
- **天色用 CanvasModulate，灯用 PointLight2D**。这是 Godot 2D 自带的：整个画面乘一个颜色，灯在上面加亮，所以夜里帐篷门口真的被照亮。
- **一个游戏像素 = 4 个屏幕像素**（高分屏再乘 2），和 Phaser 版一样；噜家原画按 1/4 显示再放大 4 倍，一个美术像素正好是一个屏幕像素。
- **网页导出不开多线程**。开多线程需要网站加特殊的响应头，GitHub Pages 加不了。

![夜里](images/stage-g1-night.png)
![下雨](images/stage-g1-rain.png)
![晨雾](images/stage-g1-mist.png)
![倒影](images/stage-g1-reflection.png)
![噜家](images/stage-g1-tent.png)

## 怎么验证的

- Godot 测试 29 个全部通过（地图、帐篷比例、碰撞、找路、转身、跟随、天色、天气和网页版一致）。
- Phaser 版：`npm test` 77 个通过，`npm run build` 通过。
- 用截图工具在没有屏幕的环境里看了：湖边、山谷白天 / 夜里 / 下雨 / 起雾、帐篷里、池塘倒影；走进帐篷、走出帐篷、从池塘南岸去湖边，场景都换对了。
- 导出了网页版，在浏览器里打开：开始画面 → 点一下进山谷 → 走路都正常。
- 声音只确认了不报错，没有亲耳听。网页版第一次打开要下载约 10MB。

![网页版](images/stage-g1-web.png)

## 还欠着的事

- 种田、存档、钱包、界面、小屋还没搬（计划见 `docs/GODOT_MIGRATION.md`）。
- 秋千、钓鱼还没做。
- 地图只能在运行时看，Godot 编辑器里是空的。
