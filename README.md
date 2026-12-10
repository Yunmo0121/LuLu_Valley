# Lulu Valley · 噜噜山谷

[Play online / 在线玩](https://yunmo0121.github.io/LuLu_Valley/) · [Enter the valley / 进入山谷](https://yunmo0121.github.io/LuLu_Valley/valley/) · [中文](#中文) · [English](#english)

## 中文

李耘噜和叶炜噜的小山谷。白天种西瓜和芒果，晚上回帐篷，还可以去街机厅玩三款小游戏。

山谷目前是可玩的桌面浏览器原型。用方向键或点击地面移动，按 `1` / `2` 切换领路的角色。作物和天色随现实时间变化。小游戏可以单人玩，也可以同屏双人玩，赚到的金币会存进浏览器里的山谷钱包。

## English

A small pixel-art valley for the two Lulus. Grow watermelons and mangoes, head back to the tent after dark, or drop by the arcade for three mini-games.

The valley is a playable desktop-browser prototype. Use the arrow keys or click the ground to move. Press `1` or `2` to switch who leads. Crops and daylight follow the real-world clock. The mini-games support solo and local two-player modes, with coins saved to the browser’s valley wallet.

## Arcade / 小游戏

| Game / 游戏 | Two-player mode / 双人模式 |
| --- | --- |
| [Lulu Gold Rush · 捞金子](minigames/gold-rush/index.html) | Race for treasure / 同屏比谁捞得多 |
| [Lulu Adventure · 橘子炮大冒险](minigames/adventure/index.html) | Explore and fight together / 合作闯关 |
| [Lulu Kitchen · 噜闹厨房](minigames/kitchen/index.html) | Run the kitchen as a team / 一起经营小厨房 |

Each mini-game is a standalone HTML file. 每款小游戏都是独立的 HTML 文件，可直接在浏览器中打开。

## Run locally / 本地运行

The valley uses Phaser, TypeScript and Vite. 山谷使用 Phaser、TypeScript 和 Vite。

```sh
cd valley
npm install
npm run dev
npm test
npm run build
```

Open the Vite URL at `/LuLu_Valley/valley/`. To preview the homes use `?home=cottage` or `?home=house`. Use `?hour=21` for night or `?speed=60` for a separate sped-up test save.

在终端给出的 Vite 地址中打开 `/LuLu_Valley/valley/`。追加 `?home=cottage` 或 `?home=house` 预览房子，`?hour=21` 查看夜景，`?speed=60` 使用独立的加速测试存档。

Edit maps in Tiled. Asset scripts run from `valley/` and use Python, Pillow and NumPy. Run `npm run sprites`, `npm run objects` or `python3 scripts/grass_banks.py`. The characters were drawn by Kristie for this project only.

地图可在 Tiled 中编辑。素材脚本在 `valley/` 中运行，需要 Python、Pillow 和 NumPy，命令见上方。角色由 Kristie 绘制，仅供本项目使用。

[Valley map / 山谷地图](maps/valley/valley.tmx) · [Wallet integration / 钱包接入](docs/MINIGAMES_WALLET.md)
