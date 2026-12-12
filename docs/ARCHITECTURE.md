# 项目架构

一个仓库，几个独立的部分：

| 目录 | 是什么 | 状态 |
|---|---|---|
| `valley/` | 网页版山谷：Vite + TypeScript + Phaser 3，现在的试玩链接 | 保留，玩法逐步搬到 Godot |
| `minigames/`、`arcade/` | 独立的小游戏网页（噜闹厨房等），金币存进同一个钱包 | 在用 |
| `index.html` | GitHub Pages 入口页 | 在用 |
| `maps/` | Tiled 地图和美术素材包，`valley/` 和 `godot/` 共用 | 素材源 |
| `assets/` | 共用图片、声音，`assets/ASSETS.md` 记来源和授权 | 素材源 |
| `godot/` | Godot 4：HD-2D 草地（主线）、帐篷、风车房、杂货铺室内，还有湖边、早期 2D 山谷和春天山谷试验 | 主线 |
| `docs/` | 文档和开发日志 | — |

## 依赖方向

- `valley/` 和 `godot/` 都只读 `maps/`、`assets/`，代码互不引用；`godot/tools/sync.py` 把要用的图复制进 `godot/art/`。
- 两边共用存档：网页里 Godot 读写同一个 localStorage（`godot/src/inventory/saves.gd`），电脑上存在 `user://saves.json`。
- 文字放在 `valley/src/data/text.json`，用 `godot/tools/sync.py` 同步到 `godot/data/`。
- 小游戏通过 `localStorage` 钱包和 `postMessage` 跟山谷通信（见 `MINIGAMES_WALLET.md`）。
- `maps/valley/v2/` 等生成的图由 `valley/scripts/*.py` 生成，不要手改。

## 模块

按模块找代码见 [MODULES.md](MODULES.md)。
