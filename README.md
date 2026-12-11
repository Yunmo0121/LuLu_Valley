# Lulu Valley 噜噜山谷

李耘噜和叶炜噜的小山谷：种田、盖房子，还有一些可以两个人一起玩的小游戏。

在线玩：`https://yunmo0121.github.io/LuLu_Valley/`

## 山谷 Valley

山谷本体在 `valley/`，现在是能玩的雏形，只支持电脑浏览器：

- 方向键或点地面走路，会自己绕开水和树、从桥上过河。
- 三块大田：左上是李耘噜的，左下是叶炜噜的，右上两个噜都能种。在田里给对方种 TA 最爱吃的：叶炜噜给李耘噜种西瓜，李耘噜给叶炜噜种芒果。作物按真实时间长，熟了点一下，就送进对方的背包；芒果收完 12 小时后还会再结。
- 开局住在挂着「噜家」旗子的帐篷里，走到门口就钻进去：里面有床、小炉子、圆桌、书桌和宝箱，走到桌子后面会被挡住。以后会盖成一层小屋、再盖成两层小屋；想先看看，网址加 `?home=cottage` 或 `?home=house`（只是看看，不改存档）。
- 按 `1` / `2` 或点左上角的卡片换人领路，另一只会跟在后面。卡片上是两个噜的钱包，就是小游戏存钱的那个钱包；底部是领路那只的背包。
- 打开先是湖边：两只噜坐在码头上看风景，颜色跟着现实时间变，点一下进山谷。
- 天色跟着现实时间变：清晨、白天、黄昏、夜晚，夜里帐篷亮灯、有萤火虫。有些日子下雨，有些早上起雾，两个人看到的是同一种天气。网址加 `?hour=21` 或 `?weather=rain`（`mist`、`clear`）可以直接看。
- 有轻轻的背景音乐和脚步、种田的声音，右上角可以关掉。
- 网址加 `?speed=60` 时间快 60 倍，用单独的测试存档，不影响正式的田。
- 小麦杂货铺：东边小路的尽头，走到门口进店，点柜台后的小麦买种子、卖农产品。
- 噜噜农场：走到右上角那块田的东边，进一个点着玩的独立农场，12 块地、种子商店、背包、任务，卖菜的钱进钱包。手机也能玩，网址加 `?farm` 直接进。详见 `docs/FARM.md`。

本地运行：

```bash
cd valley
npm install
npm run dev      # 打开终端里给出的地址，路径是 /LuLu_Valley/valley/
npm test
npm run build
```

山谷地图是 Kristie 画的 `maps/valley/valley.tmx`，帐篷里面在 `maps/luhome/`，小屋里面在 `maps/lulu_home/`。都直接读 Tiled 文件，在 Tiled 里改完保存，刷新就能看到。

两个素材脚本（需要 Python、Pillow 和 NumPy）：

- `npm run sprites`：从 `assets/` 的原画生成角色和作物的小图。
- `python3 scripts/grass_banks.py`：把山谷四周的坡面画成有明暗的草坡。
- `python3 scripts/make_farm_crops.py`：从农场原画里抠出作物的生长帧（还需要 SciPy）。
- `npm run objects`：画两层小屋、稻草人和小屋的室内家具，并同步 Tiled 图块集里的图片尺寸。

推到 `main` 后，GitHub Actions 会跑测试、构建山谷，把入口页（`index.html` 和 `arcade/` 里的图）、小游戏和山谷一起发布到 GitHub Pages。字体跟着山谷一起打包（`valley/fonts.css`），入口页也用这一份，国内打得开。

## 小游戏 Mini-games

| 游戏 | 文件 | 模式 |
|---|---|---|
| **Lulu Gold Rush 捞金子** | [`minigames/gold-rush/index.html`](minigames/gold-rush/index.html) | 单人闯关 · 双人同屏比赛 |
| **Lulu Adventure 橘子炮大冒险** | [`minigames/adventure/index.html`](minigames/adventure/index.html) | 单人（手机也能玩）· 双人合作（电脑键盘） |
| **Lulu Kitchen 噜闹厨房** | [`minigames/kitchen/index.html`](minigames/kitchen/index.html) | 单人营业（手机也能玩）· 双人一起开店（电脑键盘） |

每个游戏都是**一个独立的 HTML 文件**，代码、像素画、关卡和音效都在里面，不需要安装任何东西：

- **直接玩**：下载文件，双击用浏览器打开。
- **在线玩**：访问 `https://yunmo0121.github.io/LuLu_Valley/`。
- **看代码**：游戏逻辑在每个文件底部的 `<script>` 里；角色图片以 base64 PNG 嵌在代码中。

### 捞金子 Gold Rush

- 钩子来回摆，点画面 / 空格 / ↓ 放下去抓宝贝；拉到石头可以用 TNT（↑）炸掉。
- 单人：每关 60 秒，攒够累计目标进下一关，过关后可以在小松鼠的杂货铺买道具。
- 双人：李耘噜 `S` 放钩子 `W` 炸药（或点左半屏），叶炜噜 `↓` 放钩子 `↑` 炸药（或点右半屏），60 秒比谁捞得多。

### 橘子炮大冒险 Adventure

- 两关：晴天草地、樱花森林（有 Boss：戴王冠的大臭脸果冻）。
- 单人：`← →` / `A D` 移动，`↑` / `W` 跳，`空格` / `J` 发射橘子炮；手机用屏幕按钮。
- 双人：李耘噜 `A D W` + `空格`，叶炜噜 `← → ↑` + `Enter`。爱心用完会被装进泡泡，另一个噜碰一下就能救回来。

### 噜闹厨房 Kitchen

- 两只噜开了一家小厨房：拿食材 → 切菜 → 下锅 → 装盘 → 送到出菜口，赶在客人等不及之前上菜。菜单都是两只噜最爱吃的东西。
- 每天营业 3 分钟，打烊时把赚到的金币存进山谷钱包；双人模式两个噜平分。
- 单人：`WASD` / 方向键走路，`Space` 拿起或放下，按住 `F` 切菜；手机用画面下方的方向键和「拿 / 放」「切 / 用」按钮。
- 双人：李耘噜 `WASD` + `Space` 拿放 + 按住 `F` 切菜，叶炜噜 方向键 + `Enter` 拿放 + 按住 `/` 切菜。

## 山谷钱包

三个小游戏的金币都存进同一个浏览器本地钱包 `luluValley:wallet:<玩家名>`，以后山谷本体放在同一个 GitHub Pages 网站下就能直接读取。接入方式见 [`docs/MINIGAMES_WALLET.md`](docs/MINIGAMES_WALLET.md)。

## 角色

李耘噜和叶炜噜的形象由 Kristie 绘制，仅用于本项目，请勿另作他用。
