# 整理项目结构

这次没改游戏，只整理了仓库。审查了一遍目录、场景、脚本和它们之间的引用：能玩的山谷是网页版 `valley/`，代码已经按用途分好了目录；`godot/` 是试验，脚本和场景不多，引用路径集中在几个目录里。

加了根目录的 `.gitignore`（Godot 缓存、构建、Python 缓存、编辑器文件），去掉了一个误提交的 `.pyc`。Godot 的 `.import` 和 `.uid` 文件要提交，留着没动。

新写了 `docs/ARCHITECTURE.md`（各部分是什么、谁依赖谁）、`docs/MODULES.md`（按种田、钓鱼、建筑等模块找代码和测试）、`docs/MIGRATION.md`（分阶段的整理计划），以及给维护用的 `AGENTS.md` 和 `CLAUDE.md`。Godot 的文件还没有移动：这个环境里没有 Godot，移动后没法跑它的测试和场景，所以放在第二阶段，等能验证时再做。

第二阶段把 Godot 的脚本按模块分了目录：`src/core/`（共享状态）、`src/audio/`（声音）、`src/player/`（两只噜）、`src/world/`（地图、光照，`map/` 和 `hd2d/` 也放进来），`src/scenes/` 不变。所有 `res://` 路径和自动加载一起改了，用 Godot 4.7 跑过 40 个测试，四个场景都能正常打开。
