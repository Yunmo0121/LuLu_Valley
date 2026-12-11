# 结构整理计划

## 审查结果（2026-12）

- 一个仓库：网页版山谷 `valley/`（主线）、小游戏 `minigames/`、`arcade/`、共用素材 `maps/`、`assets/`、Godot 试验 `godot/`。
- `valley/src/` 已经按用途分了 `logic/`、`map/`、`scenes/`、`farm/`、`windmill/`，测试和代码放在一起，117 个测试。
- `godot/`：27 个脚本、6 个场景，主场景 `src/scenes/lake.tscn`，两个自动加载 `Game`、`Sound`。`res://` 引用主要指向 `src/world`、`src/hd2d`、`src/scenes`、`art/`。
- Git：之前根目录没有 `.gitignore`，只有 `godot/` 和 `valley/` 各一个；有一个 `.pyc` 被提交了。`.import`、`.uid` 已提交，这对 Godot 4 是对的，要保留。
- 采矿、NPC、独立的背包系统都还没有，不建空目录。

## 阶段

1. **文档和 Git**（已完成）：根目录 `.gitignore`，去掉提交的 `.pyc`；`AGENTS.md`、`CLAUDE.md`、`ARCHITECTURE.md`、`MODULES.md`、本计划。没有移动任何文件。
2. **Godot 按模块分目录**（已完成，Godot 4.7 跑过 40 个测试和 4 个场景）：`src/game.gd` → `src/core/`；`src/actors/` → `src/player/`；`src/map/`、`src/world/`、`src/hd2d/` → `src/world/` 下面；`sound.gd` → `src/audio/`。每移一个文件，改 `project.godot` 自动加载、`.tscn` 的 `ext_resource`、`.gd` 里的 `preload` 路径，然后用 Godot 跑 `tests/run.gd` 和打开每个场景。这个环境里没有 Godot，要在装了 Godot 的电脑上做或验证。
3. **网页版小调整**（可选）：把 `scenes/fishing.ts` 放到 `fishing/`、`kitchen.ts` 放到 `minigames/`，同样一步一测。现在的结构已经够用，不急。
4. **GitHub**：加 Actions 在每次推送时跑测试和构建；Issue 模板按模块打标签（对应 `MODULES.md`）。
