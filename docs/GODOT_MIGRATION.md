# 搬到 Godot 4

山谷本体从 Phaser 3 慢慢搬到 Godot 4，还是 2D 像素游戏，不做 3D。原来的 Phaser 版（`valley/`）不删，网站上照常能玩；Godot 版在 `godot/`，网站上的地址是 `/LuLu_Valley/godot/`。两边都做完、Godot 版追上以后，再决定什么时候换掉入口。

## 为什么换

想要的光影、水面倒影、天气、环境动画和场景切换，在 Phaser 里每一样都要自己从头写。Godot 自带 2D 灯光、着色器、粒子、动画和场景树，做起来更自然。Godot 还有可视化的编辑器，以后你们自己也能打开项目，拖一拖、看一看。

代价：
- 网页版第一次打开要下载约 10MB（Godot 引擎本身）。
- 测试从 Vitest 换成 Godot 自己跑的脚本。

## 四种视角

| 地方 | 视角 | 现在 |
|---|---|---|
| 山谷主地图 | 2.5D 斜俯视 | Demo 已有：Kristie 的地图、按脚底排前后、光影、倒影、天气 |
| 农场 | 俯视 | 还没做；先在山谷地图上种，之后再单独做农场画面 |
| 建筑内部 | 室内剖面 | Demo 已有：噜家帐篷（整张原画，4:1 原分辨率） |
| 钓鱼、荡秋千 | 横向电影感 | Demo 已有：湖边码头（开始画面，也能从池塘南岸走过去）；钓鱼、秋千还没做 |

## 哪些能直接用

| 东西 | 在哪 | Godot 里怎么用 |
|---|---|---|
| 山谷地图 | `maps/valley/valley.tmx` + 图块 | 原样读 `.tmx`（`godot/src/world/map/tmx_map.gd`），Tiled 里改完同步一下就行 |
| 噜家帐篷 | `maps/luhome/` | 原样读，整张原画按 4:1 显示，遮挡图照旧排前后 |
| 一层、两层小屋 | `maps/lulu_home/` | 地图已同步进来；房间地板是 Phaser 里用代码画的（`valley/src/look/room.ts`），还没移植 |
| 角色和作物小图 | `valley/src/assets/sprites/` | 原样用 |
| 原画 | `assets/` | 不动；需要新的小图时，还是用 `valley/scripts/` 里的脚本生成 |
| 数据 | `valley/src/data/*.json`、`valley/src/i18n/text.json` | 同步到 `godot/data/`，读同一份 |
| 走路、碰撞、找路 | `valley/src/map/walk.ts` | 规则一样，移植成 `godot/src/world/map/walk.gd`；找路换成 Godot 自带的 AStarGrid2D |
| 转身、走路帧、跟随 | `valley/src/logic/motion.ts` | 移植成 `godot/src/player/motion.gd` |
| 天色、天气 | `valley/src/logic/daylight.ts`、`weather.ts` | 移植成 `godot/src/world/daylight.gd`，算法完全一样，同一天两个版本天气相同 |
| 湖边画法 | `valley/src/look/lake.ts` | 移植成 `godot/src/world/lake_paint.gd` |
| 调色 | `valley/src/look/grade.ts` | 同一段着色器 |
| 音乐和音效 | `valley/src/sound.ts` | 同一首曲子，用 Godot 的音频生成器实时合成 |
| 种田、存档、钱包 | `valley/src/logic/farm.ts`、`crops.ts`、`storage.ts` | 还没移植；规则是纯函数，照搬就行。网页版用 `JavaScriptBridge` 读写同一个 `localStorage`，钱包和小游戏继续共用 |
| 三个小游戏 | `minigames/` | 不动，还是单文件 HTML |
| 界面 | `valley/src/hud.ts`、`style.css` | 还没移植；Godot 里用 Control 节点重做，字体已经带进来 |

## 怎么一步步搬

1. **Demo**（这次）：走路、进出帐篷、去湖边、光影、倒影、天气、音乐、网页导出。
2. **种田和存档**：三块大田、给对方种、收获进背包；存档和钱包读写同一个 `localStorage`，两个版本的田是同一块。
3. **界面**：头像卡片、时钟、背包、音乐开关。
4. **小屋**：一层、两层小屋的室内，上下楼。
5. **湖边的事**：秋千、钓鱼（等老汤那一章）。
6. Godot 版追上 Phaser 版以后，入口换成 Godot，Phaser 版留着当备份。
