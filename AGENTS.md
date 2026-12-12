# 维护说明

噜噜山谷：李耘噜和叶炜噜的像素小山谷。先读 `docs/PROJECT.md`（规矩）、`docs/ARCHITECTURE.md`（结构）、`docs/MODULES.md`（模块在哪）。

## 主线

- 主线是 Godot 的 HD-2D 草地（`godot/src/scenes/meadow.tscn`），网页版 `valley/` 的玩法正一样样搬过来；搬完前网页版保留，当试玩版。两边共用同一份存档（浏览器 localStorage 的 `luluValley:*`），改存档格式要两边一起改。
- 跑测试和构建：`cd valley && npx vitest run && npx tsc --noEmit -p . && npm run build`
- Godot 测试：`godot --headless --path godot -s tests/run.gd`
- 本地运行：`cd valley && npm install && npm run dev`

## 规矩

- 不删已有素材、玩法、场景；不改画风、地图布局和玩法设计，除非明确要求。
- 别人给的美术：保留原像素和颜色，只裁切、遮罩、翻转、缩放。第三方素材只用 CC0 / CC-BY，记到 `assets/ASSETS.md`。
- 生成的图（`maps/valley/v2/` 等）改 `valley/scripts/` 里的脚本再生成，不要手改。
- 一次一个功能，一个提交；提交信息一行英文祈使句。
- 在 `stage-lake` 分支上做，不新开分支。
- 完成后写 `docs/devlog/` 一篇短日志（几段文字加 1–2 张截图）。
- 移动 Godot 文件前先查 `res://` 引用（`grep -rn "res://旧路径" godot`），一起改。
- 只读和任务有关的文件，不要整仓扫描或打开大图、生成文件。
