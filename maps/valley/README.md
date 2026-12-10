# 山谷地图

Kristie 画的山谷，用 Tiled 打开 `valley.tmx` 编辑。48 × 32 格，每格 16 × 16 像素；游戏里放大 4 倍显示，两只噜和我们画的物件按一半大小放进来，所以角色大约一格半高。

## 图层

| 图层 | 做什么 |
|---|---|
| Grass、Cliffs、Paths、Water、Waterfall、Pond details、Bridge、Farm Soil | 地面图块，按顺序画成一张地面 |
| Crops | 空着；作物由游戏按存档画 |
| Scenery - Y sort by foot | 房子、树、风车、栅栏、路牌、稻草人；按脚底排前后 |
| FX - Animated smoke | 烟囱的烟（帧动画） |
| Collision - Terrain（隐藏） | 有图块的格子不能走 |
| Collision - Footprints（隐藏） | `type=block` 的矩形不能走：房子、树干、石头这些的脚底 |
| Gameplay - Farm plots and spawn（隐藏） | 田、出生点、门口 |

## 游戏用到的约定

- **田**：`type=farm`，属性 `owner=li`（李耘噜，左上）、`ye`（叶炜噜，左下）、`both`（右上，两人一起种）。田里每格 16 像素是一块地。
- **家**：帐篷、一层小屋、两层小屋放在同一个位置，各带属性 `home=tent / cottage / house`。门口（`type=door`）、出门站的位置（`door_out`）、脚底碰撞也按 `home` 分开。帐篷是 `assets/lu_home.png`（「噜家」旗子，`assets/lu_home.tsx`），两层小屋用的是 `../lulu_home/lulu_objects.tsx` 里我们画的图。
- **出生点**：`spawn_li`、`spawn_ye`。
- **鸭子**：`ducks` 点，鸭子一家绕着它游。
- **动画**：风车和烟用 Tiled 的图块动画（`assets/objects.tsx`），游戏按帧时长播放。
- 移动或删掉一个物件时，记得一起改它的碰撞矩形。

## 改过的地方

- 四周的石墙重新上了色，变成绿色的草坡（`assets/cliffs.png`，形状没变）。
- 去掉了右边那栋小屋；原来的位置附近放了稻草人。
