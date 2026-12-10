# 噜家（帐篷里面）

开局的帐篷里面。用 Tiled 打开 `LuHome.tmx`。`Preview.png` 是室内预览，`Original_Concept.png` 是原设计图。

## 美术

- `assets/room_original.png`：整间屋子的原画（640 × 576），床、炉子、圆桌、书桌、宝箱、书架、绿植、门帘都画在这一张里，**不要重画、不要缩小**。
- `assets/occlusion_*.png`：从同一张原画原位裁下来的 11 块遮挡图，只用来盖在角色前面，**不能移动**。底图里本来就有这些家具。
- 以后要做「挪家具」，得另做干净的地板和单独的家具图。

## 比例

- 地图属性 `artPixelsPerLogicalPixel = 4`：美术 4 像素 = 游戏 1 像素。10 × 9 格，每格美术 64、游戏 16，游戏里整间屋子 160 × 144。
- 游戏读地图时把所有坐标、碰撞、区域都除以 4；原画按原分辨率显示（镜头放大 4 倍，正好一个美术像素对一个屏幕像素）。
- 角色和山谷里一样大（游戏像素约 36 高）。

## 图层

| 图层 | 做什么 |
|---|---|
| Original interior art | 整间屋子的原画 |
| Original art occlusion overlays | 遮挡图；属性 `sortY` 是遮挡线：角色脚底在这条线上方时，遮挡图画在角色前面 |
| Collision - Footprints | `type=block`：家具脚下不能走的地方 |
| Walkable boundary | 多边形：角色脚底只能在里面（围布挡住外面） |
| Gameplay - Portals and interactions | `EntranceSpawn`（`type=spawn`，`from=outside`）进门站的位置；`Exit`（`type=exit`）走到这里回山谷；`Interaction` 是床、圆桌、书桌、宝箱、书架的互动范围，还没有接玩法 |

## 外面

帐篷外观是 `maps/valley/assets/lu_home.png`（粉色「噜家」旗子），在山谷地图左上角。
