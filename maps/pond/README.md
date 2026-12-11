# Lulu Valley · 池塘钓鱼素材包 V1.0

本包从原始透明 PNG 切分，保留原图 RGB 色彩和原始像素尺寸，仅裁切透明边缘并清除低透明度背景残留。完整池塘 758×447 px。共 75 张独立 PNG（含完整场景和水面）。

## Tiled 打开方式
解压整个目录，不要单独移动地图。打开 `maps/pond_original.tmj` 查看最接近原画的完整池塘；打开 `maps/pond_modular.tmj` 查看独立组件摆放的可编辑示例；打开 `maps/pond_asset_palette.tmj` 浏览素材。`tilesets/pond.tsj` 是 image collection tileset（每个 tile 是独立 PNG），地图为 64×32 等距格子，素材仍保留各自原始大小。调色板地图使用正交坐标，仅供浏览。

- `sprites/scenes/pond_complete.png`：静态原画场景，树、岸边、鱼竿、浮标、码头都已画入，不可独立移动。
- `sprites/water/`：独立完整水面、九个岸边水面片、四种水面效果、鱼影。水面片为原图裁切，并非无缝 64×32 自动地形瓦片。
- `sprites/props/`：码头、台阶、木桩、绳索、桶、凳子、灯、篮子等。
- `sprites/fishing/`、`sprites/fish/`：鱼竿、浮标、咬钩、水花及六种鱼。
- `sprites/plants/`、`sprites/terrain/`：荷叶、莲花、水草、石块、花草、草地。
- `animations/`：112×96 固定帧的四格浮标反馈图及时间建议。
- `previews/`：用 PNG 合成的预览，不是 Tiled 或游戏实机截图。

优先使用完整池塘原画作为视觉基准。如果需要真正的独立鱼竿、动态浮标和码头交互，使用模块化示例作为起点，再补足原画中没有单独提供的岸边及树木素材。不要在原画上重复叠加静态鱼竿和浮标。详见 INTEGRATION_GUIDE.md。

已检查所有 JSON、PNG、GID、相对路径及 ZIP 完整性。当前环境没有 Tiled/Godot/Phaser 实机，未验证渲染、碰撞或运行交互。
