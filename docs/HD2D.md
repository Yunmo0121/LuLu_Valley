# HD-2D 春天山谷：做法和注意事项

春天山谷是 HD-2D 方向的第一个实验场景，和原来的 2D 山谷分开，互不影响。

## 怎么看

- 网页版：网址加 `?scene=spring`。
- Godot 里：直接运行 `src/scenes/spring.tscn`。
- 方向键或点地面走路，滚轮缩放（两档），`1` / `2` 换人，`E` 进帐篷或去农场。从帐篷出来会回到春天山谷。

## 做法

- **地形是真的 3D**：`godot/tools/hd2d/paint_spring.py` 生成高度、地面画、溪水流向、哪里能走、东西放在哪（`godot/art/hd2d/`）。Godot 读进来拼成网格，平地贴俯视角度画好的像素地面，陡的地方换成石墙，岛的边缘露出一层层泥土。
- **比例**：1 个单位 = 地面画 16 像素；角色按 32 像素一单位放。镜头正交、俯角 50°，竖着的图按 1/cos(50°) 拉长，看上去和原画比例一样。
- **像素清晰**：整个 3D 画面先画在缩小 2 或 3 倍的 SubViewport 里，再按最近邻放大；镜头位置对齐到整像素，走动时不闪。
- **光影**：一盏太阳带柔和阴影，加偏蓝的环境光；明暗分三档（卡通光照，`toon.gdshaderinc`），不用景深、泛光和整体滤镜。花瓣路灯是小点光。
- **会动的**：溪水顺着流向流、樱花瓣飘、花草随风摆（按整像素摆）、两只噜走路动画和跟随、镜头平滑跟随。
- **碰撞和遮挡**：能不能走看 `blocked.png` 加上东西各自占的地方，点地面用 A* 找路。被树挡住时，树冠在两只噜附近变成网点半透明。
- **地面和石墙的分界**按地面画的像素算好存在 `slope.png` 里，边缘是一格一格的像素，不跟着网格三角形走。

## 踩过的坑

- **太阳要调得很暗**（0.12）。在 Compatibility 渲染器里开了阴影，向阳的地面会被照亮好几倍，桌面和网页一样。现在调到向阳草地和画的颜色基本一致。
- **`height.bin` 要写进导出设置**。它不是 Godot 资源，`export_presets.cfg` 的 `include_filter` 里要有 `*.bin`，不然网页版读不到高度，溪水和石墙都没了。读不到时会报错。
- 数据图（深度、流向、陡度）的值存在透明通道里，`paint_spring.py` 重新生成即可。

## 重新生成

```bash
python3 -I godot/tools/hd2d/paint_spring.py
python3 -I godot/tools/hd2d/draw_textures.py
python3 -I godot/tools/draw_props.py
```

截图检查（每个地点一张，存到给的文件夹）：

```bash
godot --path godot res://tools/tour.tscn -- <文件夹>
```

## 素材

- 3D 地形、石墙、泥土、木板、帐篷布、树皮、石阶的贴图和帐篷正面：我们自己用脚本画的（`godot/tools/hd2d/draw_textures.py`）。
- 草丛、灌木、野餐布、长椅、花瓣路灯、橡果信箱、路牌、农场木牌、花拱门、樱花等小物件：我们自己画的（`godot/tools/draw_props.py`，在 `godot/assets/props/`）。
- 两只噜、山谷的树：Kristie 的原画。帐篷旁的 Home 招牌是在她的噜家招牌上改了字。
- 野花：Idylwild 的 CC0 花丛（见 `godot/assets/CREDITS.md`）。
- 这次没有用 Quaternius、Poly Haven 的模型：这里的网络打不开这两个站，Kenney 官网也拦了脚本下载。为了风格统一，3D 部分都用脚本生成。以后要加第三方模型，同样只收 CC0 / CC-BY，记进 `CREDITS.md`。
