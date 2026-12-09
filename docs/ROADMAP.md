# 噜噜山谷 ROADMAP

一次只做一个阶段。每个阶段结束时，GitHub Pages 上都要有一个能玩的版本。

## 阶段 0：整理仓库，三个小游戏上线 ← 现在

1. 把 `minigames/kitchen/index.html`（噜闹厨房）加进仓库。
2. 入口页 `index.html` 加一张 "Lulu Kitchen 噜闹厨房" 卡片，和另外两张同样风格；再加一张 "Lulu Valley 进入山谷" 卡片，先标"建设中"。
3. README 和 `docs/MINIGAMES_WALLET.md` 补上厨房（source 为 `lulu-kitchen`）。
4. 确认三个游戏在 GitHub Pages 上都能打开，金币都存进同一个钱包。

## 阶段 1：在山谷里走起来，种下第一颗种子

1. 在 `valley/` 搭 Vite + TypeScript + Phaser 3 + Vitest 骨架，配好 GitHub Pages 的 base 路径和 Actions 部署。
2. 读 `maps/lulu_home/lulu_home.tmx`（导出成 JSON 或直接读 tmx），用 Phaser 显示 2.5D 地图：Ground 图层 + Decor/Objects 两个物件图层，物件按底部的 y 排序遮挡。
3. 从 `assets/characters/` 做出李耘噜和叶炜噜的游戏精灵：统一高度（建议 64×96 画布内），透明底，清晰不糊；李耘噜侧面已有 4 帧走路，叶炜噜先用单帧。
4. 角色出现在 Logic 图层的 `spawn_li`，键盘 / 点击移动，不能走进水里（水地块有 `collides`）。`1` / `2` 键切换玩家。
5. 种地：只能在自己那块田（Logic 图层 `farm_li` / `farm_ye`）。先做西瓜和芒果：把 `assets/crops/` 里两张图切成 4 个阶段（去掉相框、透明底、同样大小），按真实时间换阶段，成熟后能收。
6. 顶部显示钱包金币（读 `luluValley:wallet:<玩家名>`）。存档存在 localStorage。
7. 纯逻辑写单元测试：生长阶段计算、只能种自己的田、钱包读写。

## 阶段 2：为对方种菜 + 全部作物

- 十样作物全部切图入库；魔法种子的星星特效。
- 去对方田里种 TA 最爱吃的东西，收获时弹"最爱！"。
- 小麦的杂货店：买水果种子，花钱从山谷钱包扣。
- 主界面 HUD 按设计稿：两人卡片、时钟、工具栏、"想你"按钮。

## 阶段 3：小屋和时间

- 天色跟现实时间变化，夜里小屋窗户亮灯。
- 走进小屋（`door_home`）切换到室内场景，摆家具。
- 从山谷里打开小游戏（iframe），回来时钱包实时刷新。

## 以后

- 字体统一：入口页和小游戏现在用系统楷体（KaiTi），换成 CLAUDE.md 定的站酷快乐体（中文标题）和霞鹜文楷（对话）。

- 小镇广场地图和居民（按章节搬回来）。
- V2 双人在线：Supabase 登录，两个人看到同一个山谷，寄信、送礼、照片墙。
