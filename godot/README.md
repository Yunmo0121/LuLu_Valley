# Lulu Valley · Godot

山谷的 Godot 4 版本，正在从 `valley/`（Phaser）慢慢搬过来。为什么搬、搬到哪一步了，见 `docs/GODOT_MIGRATION.md`。

## 怎么玩

- 打开先是湖边，点一下进山谷。
- 方向键或 WASD 走路，也可以点地面；按 `1` / `2` 换人领路，另一只跟在后面。
- 走到帐篷门口进噜家，走到门口的地毯出来。
- 走到池塘南岸，去湖边码头坐坐；点一下回山谷。
- 网址加 `?scene=spring` 看 HD-2D 春天山谷原型（见 `docs/HD2D.md`）。
- 网址加 `?hour=21` 看夜里，`?weather=rain` 或 `?weather=mist` 看下雨、起雾。

## 怎么跑

用 Godot 4.7 打开这个文件夹（选 `project.godot`），按 F5。

地图、小图和数据是从别处复制进来的，原件改了以后同步一下（需要先在 `valley/` 里 `npm install`，字体从那里来）：

```bash
python3 godot/tools/sync.py
```

测试：

```bash
godot --headless --path godot -s tests/run.gd
```

导出网页版（要先装 Godot 的导出模板）：

```bash
godot --headless --path godot --export-release Web build/web/index.html
```

推到 `main` 后，GitHub Actions 会跑测试、导出网页版，放在网站的 `/LuLu_Valley/godot/`。

## 文件

- `src/core/game.gd`：两只噜的共享状态和场景切换（圆形转场）。
- `src/world/map/`：读 Tiled 地图、画地图、走路和找路。
- `src/player/`：两只噜：转身、走路帧、跟随。
- `src/world/`：天色、天气、灯光、水面、倒影、调色、湖边画法。
- `src/scenes/`：湖边（横向）、山谷（斜俯视）、帐篷（室内剖面）、春天山谷（`spring.tscn`）。
- `src/world/hd2d/`：HD-2D 春天山谷：地形、着色器、两只噜、搭场景。`tools/hd2d/` 生成它的地形和贴图。
- `tools/sync.py`：同步地图和素材；`tools/shot.tscn`：不开窗口也能截图检查画面；`tools/tour.tscn`：春天山谷各处截图。
